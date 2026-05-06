from agno.agent import Agent
from agno.models.ollama import Ollama
from schemas.clauses import ExtractedClauses

INSTRUCTIONS = """
You are a legal document parser. Your only job is to extract clauses from contracts.

Given raw contract text, identify and extract every clause, organized by category:
payment, termination, intellectual_property, liability, exclusivity,
confidentiality, governing_law, dispute_resolution, auto_renewal,
indemnification, non_compete, force_majeure, and anything else as "other".

For each clause:
- Capture the exact text verbatim
- Identify the category using the enum values exactly
- Note the page number if provided in [Page N] markers
- Note the section heading if present

Also extract: contract type, party names, effective date, and duration.

Rules:
- Extract ALL clauses, not just the risky ones
- Prefer verbatim text over paraphrasing
- Missing a clause is worse than over-extracting
- party_a is typically the company/client, party_b is the individual/vendor
- If party names are unclear, use "Party A" and "Party B"
"""


def create_extractor() -> Agent:
    return Agent(
        name="Extractor",
        model=Ollama(id="qwen2.5:7b"),
        instructions=[INSTRUCTIONS],
        output_schema=ExtractedClauses,
        structured_outputs=True,
    )
