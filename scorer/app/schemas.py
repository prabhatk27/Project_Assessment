"""Pydantic request and response schemas for the HireLens scorer service."""

from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class JobRequirements(BaseModel):
    """Job requirements sent by the Node API for scoring a resume."""

    required_skills: List[str] = Field(default_factory=list)
    nice_to_have: List[str] = Field(default_factory=list)
    min_experience_years: float = Field(default=0.0, ge=0.0)


class ScoreRequest(BaseModel):
    """Payload for POST /score."""

    job: JobRequirements
    resume_text: str = Field(..., min_length=1)

    @field_validator("resume_text")
    @classmethod
    def validate_resume_text_not_blank(cls, value: str) -> str:
        if not value or not value.strip():
            raise ValueError("resume_text must not be empty or whitespace only.")
        return value


class ScoreResponse(BaseModel):
    """Structured extraction and deterministic match score."""

    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    skills_found: List[str]
    years_experience: float
    matched_required: List[str]
    missing_required: List[str]
    matched_nice_to_have: List[str]
    score: float


class ExtractPdfResponse(BaseModel):
    """Response for PDF text extraction."""

    text: str
    pages: int
