"""Deterministic regex/rule-based field extraction from resume text."""

import re
from datetime import date
from typing import Optional

EMAIL_REGEX = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")

# Match common phone formats while avoiding years/date ranges
PHONE_CANDIDATE_REGEX = re.compile(
    r"(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,5}\)|\d{2,5})[\s.-]?\d{3,5}[\s.-]?\d{3,5}(?!\d)"
)

URL_OR_HANDLE_REGEX = re.compile(r"(https?://|www\.|linkedin\.com|github\.com)", re.IGNORECASE)

NON_NAME_HEADERS = {
    "resume",
    "curriculum vitae",
    "cv",
    "summary",
    "profile",
    "professional summary",
    "objective",
    "contact",
    "contact information",
    "skills",
    "technical skills",
    "experience",
    "work experience",
    "education",
    "projects",
    "certifications",
}

EDUCATION_SECTION_HEADERS = {
    "education",
    "academic background",
    "academic qualifications",
    "academics",
    "qualifications",
    "certifications",
    "courses",
    "coursework",
}

EXPERIENCE_SECTION_HEADERS = {
    "experience",
    "work experience",
    "professional experience",
    "employment",
    "employment history",
    "career history",
    "internships",
}

OTHER_SECTION_HEADERS = {
    "skills",
    "technical skills",
    "projects",
    "academic projects",
    "personal projects",
    "awards",
    "achievements",
    "languages",
    "interests",
    "references",
}

DEGREE_CONTEXT_REGEX = re.compile(
    r"\b(?:b\.?\s?tech|b\.?\s?e\.?|m\.?\s?tech|b\.?\s?sc|m\.?\s?sc|bca|mca|mba|bachelor|master|phd|degree|university|college|school|diploma|high school|cgpa|gpa|graduat\w*)\b",
    re.IGNORECASE,
)

# Explicit years + optional months: e.g. "1.5 years", "2 years of experience", "1 year 6 months", "2+ yrs"
YEARS_MONTHS_REGEX = re.compile(
    r"(?P<years>\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)"
    r"(?:\s*(?:and|,)?\s*(?P<months>\d+(?:\.\d+)?)\s*(?:months?|mos?))?",
    re.IGNORECASE,
)

# Explicit months: e.g. "6 months", "18 months of experience"
MONTHS_ONLY_REGEX = re.compile(
    r"(?P<months>\d+(?:\.\d+)?)\s*\+?\s*(?:months?|mos?)\b",
    re.IGNORECASE,
)

EXPERIENCE_CUE_REGEX = re.compile(
    r"\b(?:experience|exp|intern|internship|developer|engineer|programmer|designer|analyst|working|worked|industry|professional)\b",
    re.IGNORECASE,
)

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

DATE_RANGE_REGEX = re.compile(
    r"(?P<start_month>[A-Za-z]{3,9})\s+(?P<start_year>19\d{2}|20\d{2})\s*(?:-|–|—|to)\s*"
    r"(?:(?P<end_month>[A-Za-z]{3,9})\s+(?P<end_year>19\d{2}|20\d{2})|(?P<present>present|current|now))",
    re.IGNORECASE,
)


def extract_email(text: str) -> Optional[str]:
    """Return the first email address found in resume text, or None."""
    if not text:
        return None
    match = EMAIL_REGEX.search(text)
    return match.group(0) if match else None


def extract_phone(text: str) -> Optional[str]:
    """Return the first plausible phone number found in resume text, or None."""
    if not text:
        return None
    for match in PHONE_CANDIDATE_REGEX.finditer(text):
        candidate = match.group(0).strip()
        # Reject date ranges such as 2020-2024 or 06/2023-12/2023
        if re.fullmatch(r"(?:19|20)\d{2}\s*[-–]\s*(?:19|20)\d{2}", candidate):
            continue
        digits = re.sub(r"\D", "", candidate)
        if 10 <= len(digits) <= 15:
            return candidate
        # Allow shorter international/formatted numbers only when explicitly prefixed with '+'
        if candidate.startswith("+") and 8 <= len(digits) <= 15:
            return candidate
    return None


def extract_name(text: str) -> str:
    """Extract candidate name from the top lines of a resume."""
    if not text:
        return "Unknown Candidate"

    lines = [line.strip() for line in text.splitlines() if line.strip()]
    for raw_line in lines[:8]:
        line = re.sub(r"^name\s*:\s*", "", raw_line, flags=re.IGNORECASE).strip()

        # If contact details share the first line via '|', keep the left-most segment
        if "|" in line:
            first_part = line.split("|", 1)[0].strip()
            if first_part and not EMAIL_REGEX.search(first_part):
                line = first_part

        if not line:
            continue
        if EMAIL_REGEX.search(line) or URL_OR_HANDLE_REGEX.search(line):
            continue
        if extract_phone(line) and len(re.sub(r"[\d\s+\-().]", "", line)) < 3:
            continue

        normalized_header = line.rstrip(":").strip().lower()
        if normalized_header in NON_NAME_HEADERS:
            continue
        if ":" in line and not raw_line.lower().startswith("name:"):
            continue

        # Skip lines that look like skill lists or long sentences
        if len(line) > 60 or len(line.split()) > 6 or "," in line:
            continue

        # Must contain alphabetic characters and mostly name-like characters
        if re.search(r"[A-Za-z]", line) and not re.search(r"\d{3,}", line):
            return line

    return "Unknown Candidate"


def _detect_section(line: str) -> Optional[str]:
    """Identify if a line is a section header and return 'education', 'experience', or 'other'."""
    cleaned = line.strip().rstrip(":").strip().lower()
    if len(cleaned) > 40 or not cleaned:
        return None
    if cleaned in EDUCATION_SECTION_HEADERS:
        return "education"
    if cleaned in EXPERIENCE_SECTION_HEADERS:
        return "experience"
    if cleaned in OTHER_SECTION_HEADERS:
        return "other"
    return None


def extract_years_experience(text: str) -> float:
    """
    Extract total work experience in decimal years from resume text.

    Avoids counting education durations, graduation years, or unrelated numbers.
    """
    if not text:
        return 0.0

    explicit_totals: list[float] = []
    role_durations: list[float] = []
    date_range_months = 0

    current_section = "summary"

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue

        section = _detect_section(line)
        if section is not None:
            current_section = section
            continue

        # Handle inline section prefixes such as "Experience: 6 months as a backend intern."
        lower_line = line.lower()
        if lower_line.startswith(("education:", "academic:", "academics:")):
            current_section = "education"
            continue

        is_exp_prefixed = lower_line.startswith(
            ("experience:", "work experience:", "total experience:", "professional experience:")
        )
        is_summary_prefixed = lower_line.startswith(("summary:", "profile:", "objective:"))

        if is_exp_prefixed:
            current_section = "experience"
        elif is_summary_prefixed:
            current_section = "summary"

        # Never treat Education or Projects lines as work experience
        if current_section == "education" and not is_exp_prefixed:
            continue
        if DEGREE_CONTEXT_REGEX.search(line) and not EXPERIENCE_CUE_REGEX.search(line):
            continue

        # Check explicit years (+ optional months) phrases
        matched_year_span = False
        for match in YEARS_MONTHS_REGEX.finditer(line):
            if current_section == "other" and not EXPERIENCE_CUE_REGEX.search(line):
                continue
            # Require experience context unless inside explicit experience/summary section
            if current_section not in ("experience", "summary") and not EXPERIENCE_CUE_REGEX.search(line):
                continue
            years = float(match.group("years"))
            months = float(match.group("months")) if match.group("months") else 0.0
            total = years + (months / 12.0)
            if 0.0 <= total <= 50.0:
                matched_year_span = True
                if is_exp_prefixed or is_summary_prefixed or "of experience" in lower_line or "total experience" in lower_line:
                    explicit_totals.append(total)
                else:
                    role_durations.append(total)

        # Check months-only phrases when years wasn't already matched in the same token
        if not matched_year_span:
            for match in MONTHS_ONLY_REGEX.finditer(line):
                if current_section == "other" and not EXPERIENCE_CUE_REGEX.search(line):
                    continue
                if current_section not in ("experience", "summary") and not EXPERIENCE_CUE_REGEX.search(line):
                    continue
                months = float(match.group("months"))
                total = months / 12.0
                if 0.0 <= total <= 60.0:
                    if is_exp_prefixed or is_summary_prefixed or "of experience" in lower_line or "total experience" in lower_line:
                        explicit_totals.append(total)
                    else:
                        role_durations.append(total)

        # Fallback: date ranges strictly inside an explicit Experience section
        if current_section == "experience":
            for match in DATE_RANGE_REGEX.finditer(line):
                s_month = MONTH_MAP.get(match.group("start_month").lower())
                s_year = int(match.group("start_year"))
                if not s_month:
                    continue
                if match.group("present"):
                    today = date.today()
                    e_month, e_year = today.month, today.year
                else:
                    e_month = MONTH_MAP.get((match.group("end_month") or "").lower())
                    e_year = int(match.group("end_year")) if match.group("end_year") else 0
                if not e_month or not e_year:
                    continue
                diff = (e_year - s_year) * 12 + (e_month - s_month)
                if 0 < diff <= 600:
                    date_range_months += diff

    if explicit_totals:
        return round(max(explicit_totals), 2)
    if role_durations:
        return round(sum(role_durations), 2)
    if date_range_months > 0:
        return round(date_range_months / 12.0, 2)
    return 0.0
