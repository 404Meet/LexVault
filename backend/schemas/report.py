from pydantic import BaseModel
from schemas.clauses import RiskLevel, ScoredClause, BenchmarkResult, TranslatedClause


class FinalReport(BaseModel):
    contract_type: str
    parties: dict[str, str]
    executive_summary: str
    overall_risk_score: float
    risk_level: RiskLevel
    top_3_risks: list[str]
    scored_clauses: list[ScoredClause]
    benchmark_results: list[BenchmarkResult]
    translated_clauses: list[TranslatedClause]
    recommendations: list[str]
    sign_recommendation: str  # "sign" | "negotiate" | "walk away"
