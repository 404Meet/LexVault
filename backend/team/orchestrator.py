import asyncio
import json
import os
from pathlib import Path
from typing import Callable, Awaitable

from agno.tools.mcp import MCPTools

from agents.extractor import create_extractor
from agents.risk_scorer import create_risk_scorer
from agents.benchmarker import create_benchmarker
from agents.translator import create_translator
from agents.reporter import create_reporter
from schemas.report import FinalReport

ProgressCallback = Callable[[int, str, str], Awaitable[None]]


async def run_pipeline(
    contract_text: str,
    output_dir: Path,
    on_progress: ProgressCallback | None = None,
) -> FinalReport:
    output_dir.mkdir(parents=True, exist_ok=True)

    async def progress(step: int, agent: str, message: str) -> None:
        if on_progress:
            await on_progress(step, agent, message)

    # --- Step 1: Extract clauses ---
    await progress(1, "Extractor", "Parsing contract structure and extracting clauses...")
    extractor = create_extractor()
    extraction_response = await extractor.arun(
        f"Extract all clauses from this contract:\n\n{contract_text}"
    )
    extracted = extraction_response.content
    await progress(1, "Extractor", f"Extracted {len(extracted.clauses)} clauses from {extracted.contract_type}")

    extracted_json = extracted.model_dump_json()

    # --- Step 2: Risk scoring + benchmarking in parallel ---
    await progress(2, "RiskScorer", "Analysing clauses for legal risk and red flags...")

    brave_key = os.getenv("BRAVE_API_KEY", "").strip()
    risk_scorer = create_risk_scorer()

    if brave_key:
        await progress(3, "Benchmarker", "Searching live market data via Brave Search...")
        async with MCPTools(
            command=f"npx -y @modelcontextprotocol/server-brave-search",
            env={**os.environ, "BRAVE_API_KEY": brave_key},
        ) as brave_mcp:
            benchmarker = create_benchmarker(brave_mcp)
            risk_response, benchmark_response = await asyncio.gather(
                risk_scorer.arun(f"Score these clauses for risk:\n{extracted_json}"),
                benchmarker.arun(f"Benchmark these clauses against market standards:\n{extracted_json}"),
            )
    else:
        await progress(3, "Benchmarker", "Comparing contract terms against market standards (no BRAVE_API_KEY — using training knowledge)...")
        benchmarker = create_benchmarker()
        risk_response, benchmark_response = await asyncio.gather(
            risk_scorer.arun(f"Score these clauses for risk:\n{extracted_json}"),
            benchmarker.arun(f"Benchmark these clauses against market standards:\n{extracted_json}"),
        )

    risk_analysis = risk_response.content
    benchmark_results = benchmark_response.content.items  # unwrap BenchmarkResultList

    high_count = sum(1 for c in risk_analysis.scored_clauses if c.risk_score >= 7)
    await progress(2, "RiskScorer", f"Overall risk score: {risk_analysis.overall_risk_score:.1f}/10 · {high_count} high-risk clause(s) found")
    search_note = " (live web data)" if brave_key else " (training knowledge)"
    await progress(3, "Benchmarker", f"Benchmarked {len(benchmark_results)} clause(s) against market standards{search_note}")

    # --- Step 3: Translate high-risk clauses ---
    await progress(4, "Translator", "Translating high-risk clauses into plain English...")
    high_risk = [c for c in risk_analysis.scored_clauses if c.risk_score >= 5]
    translator = create_translator()
    translation_response = await translator.arun(
        f"Translate these clauses to plain English:\n"
        f"{json.dumps([c.model_dump() for c in high_risk], indent=2)}"
    )
    translations = translation_response.content.items  # unwrap TranslatedClauseList
    await progress(4, "Translator", f"Translated {len(translations)} clause(s) into plain English")

    # --- Step 4: Synthesize final report ---
    await progress(5, "Reporter", "Synthesising final risk report and recommendations...")
    reporter = create_reporter()
    report_response = await reporter.arun(
        f"""Generate the final LexVault risk report from this analysis.

EXTRACTED CLAUSES:
{extracted_json}

RISK ANALYSIS:
{risk_analysis.model_dump_json()}

BENCHMARK RESULTS:
{json.dumps([b.model_dump() for b in benchmark_results], indent=2)}

PLAIN ENGLISH TRANSLATIONS:
{json.dumps([t.model_dump() for t in translations], indent=2)}
"""
    )

    raw = report_response.content
    if isinstance(raw, str):
        report = FinalReport.model_validate_json(raw)
    else:
        report = raw

    report_path = output_dir / "report.json"
    report_path.write_text(report.model_dump_json(indent=2), encoding="utf-8")

    await progress(5, "Reporter", f"Report complete — recommendation: {report.sign_recommendation.upper()}")

    return report
