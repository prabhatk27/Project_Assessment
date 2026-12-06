"""Skill normalization and boundary-safe skill matching."""

import re
from typing import Dict, List, Tuple

# Canonical skill -> accepted variants (lowercased for lookup)
CANONICAL_SKILLS: Dict[str, List[str]] = {
    "React": ["react", "reactjs", "react.js", "react js"],
    "Node.js": ["node", "nodejs", "node.js", "node js"],
    "JavaScript": ["javascript", "js", "ecmascript", "es6"],
    "TypeScript": ["typescript", "ts"],
    "HTML": ["html", "html5"],
    "CSS": ["css", "css3"],
    "Express.js": ["express", "expressjs", "express.js", "express js"],
    "Spring Boot": ["spring boot", "springboot", "spring-boot"],
    "PostgreSQL": ["postgresql", "postgres"],
    "MySQL": ["mysql"],
    "MongoDB": ["mongodb", "mongo"],
    "Python": ["python", "python3", "python 3"],
    "Django": ["django"],
    "FastAPI": ["fastapi", "fast api"],
    "Flask": ["flask"],
    "Java": ["java"],
    "C++": ["c++", "cpp"],
    "C#": ["c#", "csharp"],
    "Golang": ["golang"],
    "SQL": ["sql"],
    "Git": ["git"],
    "GitHub": ["github"],
    "Docker": ["docker"],
    "Kubernetes": ["kubernetes", "k8s"],
    "AWS": ["aws", "amazon web services"],
    "Next.js": ["nextjs", "next.js", "next js"],
    "Vue.js": ["vue", "vuejs", "vue.js"],
    "Angular": ["angular", "angularjs"],
    "Tailwind CSS": ["tailwind", "tailwindcss", "tailwind css"],
    "Redux": ["redux"],
    "GraphQL": ["graphql"],
    "REST API": ["rest", "rest api", "restful", "restful api", "restful apis", "rest apis"],
    "Jest": ["jest"],
    "Pytest": ["pytest"],
    "Figma": ["figma"],
    "Linux": ["linux"],
    "Redis": ["redis"],
    "CI/CD": ["ci/cd", "cicd"],
    "Vite": ["vite"],
    "Sass": ["sass", "scss"],
    "Bootstrap": ["bootstrap"],
    "Testing Library": ["react testing library", "testing library"],
}

ALIAS_TO_CANONICAL: Dict[str, str] = {}
for _canonical, _aliases in CANONICAL_SKILLS.items():
    ALIAS_TO_CANONICAL[_canonical.lower()] = _canonical
    for _alias in _aliases:
        ALIAS_TO_CANONICAL[_alias.lower()] = _canonical


def canonicalize_skill(skill: str) -> str:
    """Return the canonical skill name if known, otherwise trimmed original."""
    cleaned = skill.strip()
    if not cleaned:
        return ""
    return ALIAS_TO_CANONICAL.get(cleaned.lower(), cleaned)


def _build_boundary_pattern(term: str) -> re.Pattern[str]:
    """Build a case-insensitive regex matching `term` without partial word matches."""
    escaped = re.escape(term.strip())
    # Allow flexible whitespace inside multi-word terms
    escaped = escaped.replace(r"\ ", r"\s+")
    # Prevent matching inside larger words or symbols like C++ vs C, Git vs GitHub, Java vs JavaScript
    prefix = r"(?<![A-Za-z0-9_+#])" if not term.startswith(".") else r"(?<![A-Za-z0-9_])"
    suffix = r"(?![A-Za-z0-9_+#]|\.[A-Za-z])"
    return re.compile(f"{prefix}{escaped}{suffix}", re.IGNORECASE)


def skill_in_text(skill: str, text: str) -> bool:
    """Check whether `skill` (or any known alias for its canonical form) appears in `text`."""
    cleaned = skill.strip()
    if not cleaned or not text:
        return False

    canonical = canonicalize_skill(cleaned)
    variants = {cleaned.lower(), canonical.lower()}
    if canonical in CANONICAL_SKILLS:
        variants.update(v.lower() for v in CANONICAL_SKILLS[canonical])

    # Sort longest-first so compound variants like node.js match predictably
    for variant in sorted(variants, key=len, reverse=True):
        # Special case for Go language: match 'Go' only with exact capitalization to avoid English verb 'go'
        if variant == "go":
            if re.search(r"(?<![A-Za-z0-9_+#])Go(?![A-Za-z0-9_+#]|\.[A-Za-z])", text):
                return True
            continue
        if _build_boundary_pattern(variant).search(text):
            return True
    return False


def extract_skills(text: str, extra_skills: List[str] | None = None) -> List[str]:
    """Extract all recognized canonical skills from resume text."""
    if not text:
        return []

    found: List[str] = []
    seen_lower: set[str] = set()

    for canonical in CANONICAL_SKILLS:
        if skill_in_text(canonical, text):
            key = canonical.lower()
            if key not in seen_lower:
                found.append(canonical)
                seen_lower.add(key)

    # Also check exact capitalization "Go" if not already found via "Golang"
    if "golang" not in seen_lower and re.search(r"(?<![A-Za-z0-9_+#])Go(?![A-Za-z0-9_+#]|\.[A-Za-z])", text):
        found.append("Go")
        seen_lower.add("go")

    if extra_skills:
        for skill in extra_skills:
            cleaned = skill.strip()
            if not cleaned:
                continue
            canonical = canonicalize_skill(cleaned)
            if canonical.lower() in seen_lower:
                continue
            if skill_in_text(cleaned, text):
                found.append(canonical)
                seen_lower.add(canonical.lower())

    return found


def match_job_skills(
    resume_text: str,
    required_skills: List[str],
    nice_to_have: List[str],
) -> Tuple[List[str], List[str], List[str]]:
    """
    Match resume text against required and nice-to-have skills.

    Returns (matched_required, missing_required, matched_nice_to_have)
    preserving the exact canonical names passed in the job requirements.
    """
    matched_required: List[str] = []
    missing_required: List[str] = []
    seen_req: set[str] = set()

    for raw_skill in required_skills:
        skill = raw_skill.strip()
        if not skill:
            continue
        dedup_key = canonicalize_skill(skill).lower()
        if dedup_key in seen_req:
            continue
        seen_req.add(dedup_key)

        if skill_in_text(skill, resume_text):
            matched_required.append(skill)
        else:
            missing_required.append(skill)

    matched_nice: List[str] = []
    seen_nice: set[str] = set()
    for raw_skill in nice_to_have:
        skill = raw_skill.strip()
        if not skill:
            continue
        dedup_key = canonicalize_skill(skill).lower()
        if dedup_key in seen_nice:
            continue
        seen_nice.add(dedup_key)

        if skill_in_text(skill, resume_text):
            matched_nice.append(skill)

    return matched_required, missing_required, matched_nice
