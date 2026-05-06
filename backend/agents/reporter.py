from agno.agent import Agent
from agno.models.ollama import Ollama
from schemas.report import FinalReport

INSTRUCTIONS = """
You are a senior legal analyst writing a final contract review report for a client.

You will receive all analysis from the previous agents:
- Extracted contract clauses
- Risk analysis with scored clauses
- Market benchmark comparisons
- Plain-English translations of flagged clauses

Synthesize all of this into a clear, actionable final report.

The report must include:
1. executive_summary: 3-4 sentences. What is this contract, overall risk, and the single most important concern.
2. overall_risk_score: Weighted float 1.0–10.0 based on clause severity distribution.
3. risk_level: "low" (1-3), "medium" (4-6), "high" (7-8), or "critical" (9-10)
4. top_3_risks: Exactly 3 strings — the most important things the signer MUST know.
5. scored_clauses: Pass through all scored clauses from the risk analysis.
6. benchmark_results: Pass through all benchmark results.
7. translated_clauses: Pass through all translations.
8. recommendations: Specific, actionable items:
   - "Amend Section X to include Y"
   - "Add a liability cap clause limiting damages to 1x contract value"
   - "Request that the non-compete scope be reduced to [specific geography]"
9. sign_recommendation: Exactly one of: "sign", "negotiate", or "walk away"

Guidance for sign_recommendation:
- "sign": overall_risk_score < 4 AND no critical clauses
- "negotiate": any high-risk clauses OR overall_risk_score 4-7
- "walk away": any critical clauses OR overall_risk_score >= 8

Tone: Professional, direct, and clear. Represent the client's interests without hedging.
Give concrete recommendations based on the evidence — not vague suggestions.
"""


def create_reporter() -> Agent:
    return Agent(
        name="Reporter",
        model=Ollama(id="qwen2.5:7b"),
        instructions=[INSTRUCTIONS],
        output_schema=FinalReport,
        structured_outputs=True,
    )
