export type ClauseCategory =
  | 'payment' | 'termination' | 'intellectual_property' | 'liability'
  | 'exclusivity' | 'confidentiality' | 'governing_law' | 'dispute_resolution'
  | 'auto_renewal' | 'indemnification' | 'non_compete' | 'force_majeure' | 'other';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type BenchmarkAssessment = 'above_market' | 'at_market' | 'below_market' | 'unusual';
export type SignRecommendation = 'sign' | 'negotiate' | 'walk away';

export interface ExtractedClause {
  category: ClauseCategory;
  text: string;
  page_reference?: number;
  section_heading?: string;
}

export interface ScoredClause {
  clause: ExtractedClause;
  risk_level: RiskLevel;
  risk_score: number;
  risk_reason: string;
  red_flags: string[];
  negotiation_leverage: string;
}

export interface BenchmarkResult {
  clause_category: ClauseCategory;
  contract_value: string;
  market_standard: string;
  assessment: BenchmarkAssessment;
  details: string;
  source?: string;
}

export interface TranslatedClause {
  original_category: ClauseCategory;
  original_text: string;
  plain_english: string;
  what_it_means_for_you: string;
  example_scenario?: string;
}

export interface FinalReport {
  contract_type: string;
  parties: Record<string, string>;
  executive_summary: string;
  overall_risk_score: number;
  risk_level: RiskLevel;
  top_3_risks: string[];
  scored_clauses: ScoredClause[];
  benchmark_results: BenchmarkResult[];
  translated_clauses: TranslatedClause[];
  recommendations: string[];
  sign_recommendation: SignRecommendation;
}

export interface ProgressMessage {
  type: 'progress' | 'complete' | 'error' | 'ping';
  step?: number;
  agent?: string;
  message?: string;
  report?: FinalReport;
}

export const CATEGORY_LABELS: Record<ClauseCategory, string> = {
  payment: 'Payment',
  termination: 'Termination',
  intellectual_property: 'Intellectual Property',
  liability: 'Liability',
  exclusivity: 'Exclusivity',
  confidentiality: 'Confidentiality',
  governing_law: 'Governing Law',
  dispute_resolution: 'Dispute Resolution',
  auto_renewal: 'Auto-Renewal',
  indemnification: 'Indemnification',
  non_compete: 'Non-Compete',
  force_majeure: 'Force Majeure',
  other: 'Other',
};

export const BENCHMARK_LABELS: Record<BenchmarkAssessment, string> = {
  above_market: 'Above Market',
  at_market: 'At Market',
  below_market: 'Below Market',
  unusual: 'Unusual',
};
