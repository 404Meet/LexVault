from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class ClauseCategory(str, Enum):
    PAYMENT = "payment"
    TERMINATION = "termination"
    INTELLECTUAL_PROPERTY = "intellectual_property"
    LIABILITY = "liability"
    EXCLUSIVITY = "exclusivity"
    CONFIDENTIALITY = "confidentiality"
    GOVERNING_LAW = "governing_law"
    DISPUTE_RESOLUTION = "dispute_resolution"
    AUTO_RENEWAL = "auto_renewal"
    INDEMNIFICATION = "indemnification"
    NON_COMPETE = "non_compete"
    FORCE_MAJEURE = "force_majeure"
    OTHER = "other"


class RiskLevel(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ExtractedClause(BaseModel):
    category: ClauseCategory
    text: str = Field(description="Exact clause text from the contract")
    page_reference: Optional[int] = None
    section_heading: Optional[str] = None


class ExtractedClauses(BaseModel):
    contract_type: str = Field(description="e.g. NDA, service agreement, employment")
    party_a: str
    party_b: str
    effective_date: Optional[str] = None
    contract_duration: Optional[str] = None
    clauses: list[ExtractedClause]


class ScoredClause(BaseModel):
    clause: ExtractedClause
    risk_level: RiskLevel
    risk_score: int = Field(ge=1, le=10)
    risk_reason: str
    red_flags: list[str]
    negotiation_leverage: str = Field(description="What to push back on and how")


class RiskAnalysis(BaseModel):
    scored_clauses: list[ScoredClause]
    overall_risk_score: float
    top_concerns: list[str]


class BenchmarkAssessment(str, Enum):
    ABOVE_MARKET = "above_market"
    AT_MARKET = "at_market"
    BELOW_MARKET = "below_market"
    UNUSUAL = "unusual"


class BenchmarkResult(BaseModel):
    clause_category: ClauseCategory
    contract_value: str = Field(description="The term as stated in the contract")
    market_standard: str = Field(description="What is typical in the industry")
    assessment: BenchmarkAssessment
    details: str
    source: Optional[str] = None


class TranslatedClause(BaseModel):
    original_category: ClauseCategory
    original_text: str
    plain_english: str
    what_it_means_for_you: str
    example_scenario: Optional[str] = None


class BenchmarkResultList(BaseModel):
    items: list[BenchmarkResult]


class TranslatedClauseList(BaseModel):
    items: list[TranslatedClause]
