"""Unit and API tests for the HireLens Python resume scorer."""

import fitz
from fastapi.testclient import TestClient

from app.main import app
from app.schemas import JobRequirements
from app.scorer import score_resume

client = TestClient(app)

SAMPLE_JOB = JobRequirements(
    required_skills=["React", "JavaScript", "HTML", "CSS"],
    nice_to_have=["Node.js", "Git"],
    min_experience_years=1,
)

PRIYA_RESUME = """Priya Sharma
priya.sharma@example.com | +91 98765 43210
Summary: Frontend developer with 1.5 years of experience building web apps.
Skills: ReactJS, JavaScript, HTML5, Git, Figma
"""

ARJUN_RESUME = """Arjun Mehta
arjun.m@example.com
Experience: 6 months as a backend intern.
Skills: Python, Django, HTML, CSS, SQL
"""


def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_pdf_sample_priya_sharma_exact_score():
    result = score_resume(PRIYA_RESUME, SAMPLE_JOB)
    assert result.name == "Priya Sharma"
    assert result.email == "priya.sharma@example.com"
    assert result.phone == "+91 98765 43210"
    assert result.years_experience == 1.5
    assert result.matched_required == ["React", "JavaScript", "HTML"]
    assert result.missing_required == ["CSS"]
    assert result.matched_nice_to_have == ["Git"]
    assert result.score == 77.5


def test_pdf_sample_arjun_mehta_exact_score():
    result = score_resume(ARJUN_RESUME, SAMPLE_JOB)
    assert result.name == "Arjun Mehta"
    assert result.email == "arjun.m@example.com"
    assert result.phone is None
    assert result.years_experience == 0.5
    assert result.matched_required == ["HTML", "CSS"]
    assert result.missing_required == ["React", "JavaScript"]
    assert result.matched_nice_to_have == []
    assert result.score == 42.5


def test_resume_with_no_email_and_no_phone():
    resume = """Neha Verma
Summary: Frontend engineer with 2 years of experience.
Skills: React, JS, HTML5, CSS3, NodeJS
"""
    result = score_resume(resume, SAMPLE_JOB)
    assert result.name == "Neha Verma"
    assert result.email is None
    assert result.phone is None
    assert result.years_experience == 2.0
    assert result.matched_required == ["React", "JavaScript", "HTML", "CSS"]
    assert result.matched_nice_to_have == ["Node.js"]
    assert result.score == 92.5


def test_resume_with_no_experience_and_education_dates_ignored():
    resume = """Rohan Kulkarni
rohan.k@example.com | +91 91234 56789
Education:
B.Tech Computer Science, 4-year degree (2020 - 2024)
Graduated in 2024 with CGPA 8.9
Skills: React, JavaScript, HTML, CSS
"""
    result = score_resume(resume, SAMPLE_JOB)
    assert result.years_experience == 0.0
    assert result.matched_required == ["React", "JavaScript", "HTML", "CSS"]
    # 60 * (4/4) + 15 * (0/2) + 25 * 0 = 60.0
    assert result.score == 60.0


def test_alias_case_insensitive_and_no_false_substring_matches():
    job = JobRequirements(
        required_skills=["React", "Node.js", "Express.js", "Spring Boot", "PostgreSQL", "Git", "Java"],
        nice_to_have=["CSS"],
        min_experience_years=1,
    )
    resume = """Sneha Iyer
sneha@example.com
Experience: 18 months
Skills: react.js, NODEJS, expressjs, springboot, postgres, github, javascript, css3
Notes: Built digital tools with reactive patterns.
"""
    result = score_resume(resume, job)
    assert result.years_experience == 1.5
    assert "React" in result.matched_required
    assert "Node.js" in result.matched_required
    assert "Express.js" in result.matched_required
    assert "Spring Boot" in result.matched_required
    assert "PostgreSQL" in result.matched_required
    # GitHub must NOT falsely match Git; JavaScript must NOT falsely match Java
    assert "Git" in result.missing_required
    assert "Java" in result.missing_required
    assert result.matched_nice_to_have == ["CSS"]


def test_empty_job_skill_lists_and_zero_min_experience():
    job = JobRequirements(
        required_skills=[],
        nice_to_have=[],
        min_experience_years=0,
    )
    resume = """Karan Patel
karan@example.com
Skills: Python
"""
    result = score_resume(resume, job)
    assert result.score == 100.0


def test_month_conversion_and_score_endpoint():
    payload = {
        "job": {
            "required_skills": ["React", "JavaScript", "HTML", "CSS"],
            "nice_to_have": ["Node.js", "Git"],
            "min_experience_years": 2,
        },
        "resume_text": "Ananya Rao\nananya@example.com\nExperience: 18 months\nSkills: ReactJS, JS, HTML5, CSS3, Node, Git",
    }
    response = client.post("/score", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["years_experience"] == 1.5
    # 60 * 1 + 15 * 1 + 25 * (1.5 / 2) = 75 + 18.75 = 93.75 -> 93.8
    assert data["score"] == 93.8


def test_malformed_input_returns_422():
    response = client.post(
        "/score",
        json={"job": {"required_skills": ["React"], "min_experience_years": -1}, "resume_text": "   "},
    )
    assert response.status_code == 422


def test_pdf_extraction_endpoint_valid_and_invalid():
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), "Priya Sharma\npriya.sharma@example.com\nSkills: ReactJS, HTML5")
    pdf_bytes = doc.tobytes()
    doc.close()

    ok_res = client.post(
        "/extract-pdf",
        files={"file": ("priya.pdf", pdf_bytes, "application/pdf")},
    )
    assert ok_res.status_code == 200
    assert "Priya Sharma" in ok_res.json()["text"]

    bad_res = client.post(
        "/extract-pdf",
        files={"file": ("broken.pdf", b"not-a-real-pdf", "application/pdf")},
    )
    assert bad_res.status_code == 400
