"""Deterministic scoring logic for HireLens resumes."""

from .extractor import extract_email, extract_name, extract_phone, extract_years_experience
from .normalizer import extract_skills, match_job_skills
from .schemas import JobRequirements, ScoreResponse


def compute_score(
    matched_required_count: int,
    required_total: int,
    matched_nice_count: int,
    nice_total: int,
    years_experience: float,
    min_experience_years: float,
) -> float:
    """
    Compute candidate match score (0-100) rounded to one decimal place.

    Edge cases:
    - Empty required_skills -> full 60 points.
    - Empty nice_to_have -> full 15 points.
    - min_experience_years == 0 -> full 25 points.
    """
    req_component = (
        60.0 * (matched_required_count / required_total)
        if required_total > 0
        else 60.0
    )
    nice_component = (
        15.0 * (matched_nice_count / nice_total)
        if nice_total > 0
        else 15.0
    )
    exp_component = (
        25.0 * min(max(years_experience, 0.0) / min_experience_years, 1.0)
        if min_experience_years > 0
        else 25.0
    )

    total = req_component + nice_component + exp_component
    clamped = max(0.0, min(100.0, total))
    return round(clamped, 1)


def score_resume(resume_text: str, job: JobRequirements) -> ScoreResponse:
    """Extract candidate fields and score resume deterministically against job requirements."""
    name = extract_name(resume_text)
    email = extract_email(resume_text)
    phone = extract_phone(resume_text)
    years_experience = extract_years_experience(resume_text)

    extra_job_skills = [*job.required_skills, *job.nice_to_have]
    skills_found = extract_skills(resume_text, extra_skills=extra_job_skills)

    matched_required, missing_required, matched_nice_to_have = match_job_skills(
        resume_text,
        job.required_skills,
        job.nice_to_have,
    )

    score = compute_score(
        matched_required_count=len(matched_required),
        required_total=len(matched_required) + len(missing_required),
        matched_nice_count=len(matched_nice_to_have),
        nice_total=len({s.strip().lower() for s in job.nice_to_have if s.strip()}),
        years_experience=years_experience,
        min_experience_years=job.min_experience_years,
    )

    return ScoreResponse(
        name=name,
        email=email,
        phone=phone,
        skills_found=skills_found,
        years_experience=years_experience,
        matched_required=matched_required,
        missing_required=missing_required,
        matched_nice_to_have=matched_nice_to_have,
        score=score,
    )
