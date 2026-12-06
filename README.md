# HireLens — Recruiter Portal

A full-stack recruiter portal and deterministic resume-scoring system built for the **SDE Intern Assessment – HireLens Recruiter Portal**.

HireLens lets recruiters create job postings, upload multiple candidate resumes (`.txt` and `.pdf`), score and rank candidates deterministically without any AI/LLM calls, filter and review candidates with notes and decisions, and generate a standalone printable HTML shortlist report per job.

---

## Features Implemented

### Must-Have Features
- **Jobs Dashboard (React)**: View open jobs sorted newest first with applicant counts, shortlisted counts, and average score; create new jobs with comma-separated skill inputs and client/server validation.
- **Job Detail & Candidate Ranking (React)**: Upload single or multiple `.txt` resumes (up to 2 MB each), view per-file upload results, rank candidates by score descending, filter by status (`new`, `shortlisted`, `rejected`) and minimum score, add recruiter notes, and shortlist/reject candidates.
- **Node.js + Express REST API**: Only API consumed by React; manages jobs, candidates, file uploads (Multer), JSON-file atomic persistence, Python scorer integration with timeouts/error handling, and HTML report generation.
- **Python + FastAPI Deterministic Scorer**: Extracts name, email, phone, normalized skills (with case-insensitive alias mapping and boundary-safe matching), and work experience (converting months to decimal years while ignoring education dates), and computes the exact weighted 0–100 score.
- **Self-Contained Printable HTML Shortlist Report**: Generated server-side from an HTML template with inline CSS only (no JS or external assets), HTML-escaped fields, print media rules, and empty-state messaging.

### Bonus Features Implemented
- **PDF Resume Extraction (PyMuPDF)**: Accepts `.pdf` uploads in addition to `.txt`, extracts text via Python `POST /extract-pdf`, and returns clear errors for empty, encrypted, or corrupted PDFs.
- **Duplicate Candidate Detection**: Flags likely duplicate applicants per job when normalized email or normalized phone (last 10 digits) matches an existing candidate in the same job.
- **Automated Test Suites**: `pytest` unit/endpoint tests for the Python scorer and `Jest + Supertest` API tests for the Node backend.
- **Responsive SaaS UI**: Clean layout across desktop, tablet, and mobile viewports with accessible labels, focus states, and service health indicator.

---

## Architecture & Request Flow

```text
React UI (Vite :5173)
   │  HTTP / JSON / multipart (via Axios)
   ▼
Node.js + Express REST API (:5000)
   ├──► Python FastAPI Scorer (:8000)
   │       ├── POST /extract-pdf  (PyMuPDF text extraction for .pdf)
   │       └── POST /score        (deterministic extraction & 0–100 scoring)
   ├──► JSON File Store (server/data/db.json, serialized atomic writes)
   └──► HTML Report Generator (server/templates/shortlist-report.html -> text/html)
```

1. **React** communicates **only** with the Node.js REST API.
2. When resumes are uploaded, **Node** validates file types/sizes, extracts `.txt` text directly (or forwards `.pdf` files to Python `/extract-pdf`), and sends `resume_text` + `job` requirements to Python `POST /score`.
3. **Node** checks for duplicate email/phone within the same job, stores the candidate profile and score in `server/data/db.json`, cleans up temporary uploaded files, and returns per-file results.
4. When the recruiter clicks **Open Shortlist Report**, the browser opens `GET /api/jobs/:id/report`, which renders a printable HTML page from stored job and shortlisted candidate data.

---

## Folder Structure

```text
.
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/api.js          # Centralized Axios API client
│   │   ├── components/         # Navbar, JobForm, CandidateTable, CandidateFilters, Badges/States
│   │   ├── pages/              # JobsPage, JobDetailPage, NotFoundPage
│   │   └── styles/             # global.css, components.css
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── server/                     # Node.js + Express REST API
│   ├── src/
│   │   ├── config/env.js
│   │   ├── controllers/        # jobsController, candidatesController, reportsController
│   │   ├── middleware/         # uploadMiddleware, errorHandler
│   │   ├── routes/             # jobsRoutes, candidatesRoutes
│   │   ├── services/           # storageService, scorerService, reportService
│   │   ├── utils/validation.js
│   │   ├── app.js
│   │   └── server.js
│   ├── data/.gitkeep           # Runtime db.json is created automatically on first run
│   ├── templates/shortlist-report.html
│   ├── tests/api.test.js
│   ├── .env.example
│   └── package.json
├── scorer/                     # Python + FastAPI resume scorer
│   ├── app/
│   │   ├── main.py             # /health, /score, /extract-pdf
│   │   ├── schemas.py
│   │   ├── extractor.py        # Name, email, phone, experience parsing
│   │   ├── normalizer.py       # Skill aliases & boundary-safe matching
│   │   └── scorer.py           # Exact weighted scoring formula
│   ├── tests/test_scorer.py
│   ├── .env.example
│   └── requirements.txt
├── sample-resumes/             # 20 fictional sample .txt resumes + guide
│   └── README.md
├── .gitignore
├── package.json
└── README.md
```

---

## Prerequisites

- **Node.js**: v18+ (tested on v22.21.0) and **npm** (tested on 10.9.4)
- **Python**: 3.11+ (tested on Python 3.13.14) with `pip` and `venv`

---

## Environment Variables

Each service has a `.env.example` with safe local defaults. All services also fall back to these defaults if `.env` is omitted:

- `scorer/.env.example`:
  - `PORT=8000`
  - `HOST=127.0.0.1`
- `server/.env.example`:
  - `PORT=5000`
  - `SCORER_URL=http://127.0.0.1:8000`
  - `SCORER_TIMEOUT_MS=10000`
  - `CORS_ORIGIN=http://localhost:5173`
  - `DATA_FILE=./data/db.json`
  - `UPLOAD_DIR=./tmp/uploads`
- `client/.env.example`:
  - `VITE_API_BASE_URL=http://localhost:5000`

To create `.env` files in Windows PowerShell:

```powershell
Copy-Item scorer\.env.example scorer\.env
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

---

## Setup & Run Instructions (Windows PowerShell)

### 1. Install Dependencies

```powershell
# 1) Python scorer virtual environment
python -m venv scorer\.venv
scorer\.venv\Scripts\python.exe -m pip install -r scorer\requirements.txt

# 2) Node API dependencies
npm --prefix server install

# 3) React frontend dependencies
npm --prefix client install
```

*(If `python` points to a Microsoft Store alias on Windows, invoke your installed Python executable path, e.g. `C:\Users\<user>\AppData\Local\Programs\Python\Python313\python.exe`.)*

### 2. Run Each Service in Separate Terminals

**Terminal 1 — Python Scorer (`http://127.0.0.1:8000`)**
```powershell
cd scorer
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Node.js API (`http://localhost:5000`)**
```powershell
npm --prefix server start
```

**Terminal 3 — React Frontend (`http://localhost:5173`)**
```powershell
npm --prefix client run dev
```

Open **http://localhost:5173** in your browser. API health can be checked at **http://localhost:5000/health**.

### macOS / Linux Setup & Run

```bash
# Install
python3 -m venv scorer/.venv
scorer/.venv/bin/pip install -r scorer/requirements.txt
npm --prefix server install
npm --prefix client install

# Terminal 1 (Scorer)
cd scorer && .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 (Node API)
npm --prefix server start

# Terminal 3 (React UI)
npm --prefix client run dev
```

---

## API Endpoints

| Method | Path | Purpose | Sample Request / Query |
| --- | --- | --- | --- |
| `GET` | `/health` | Node API + Python scorer availability | — |
| `POST` | `/api/jobs` | Create a job posting | `{ "title": "Frontend Developer Intern", "required_skills": ["React", "JavaScript", "HTML", "CSS"], "nice_to_have": ["Node.js", "Git"], "min_experience_years": 1 }` |
| `GET` | `/api/jobs` | List jobs newest first with counts | — |
| `GET` | `/api/jobs/:id` | Get single job + summary metrics | — |
| `POST` | `/api/jobs/:id/candidates` | Upload 1+ `.txt`/`.pdf` resumes (max 2 MB each) | `multipart/form-data` field `resumes` |
| `GET` | `/api/jobs/:id/candidates` | List ranked candidates for a job | `?status=shortlisted&minScore=50&sort=score` |
| `PATCH` | `/api/candidates/:id` | Update candidate status and/or note | `{ "status": "shortlisted", "recruiter_note": "Strong React skills" }` |
| `GET` | `/api/jobs/:id/report` | Self-contained printable HTML shortlist report | Returns `text/html` |

Python Scorer internal endpoints:
- `GET /health` -> `{ "status": "ok", "service": "hirelens-scorer" }`
- `POST /score` -> accepts `{ job, resume_text }` and returns extracted profile + deterministic score
- `POST /extract-pdf` -> accepts `multipart/form-data` `file` (`.pdf`) and returns extracted text via PyMuPDF

---

## Scoring Formula & Worked Examples

```text
score = 60 * (required_matched / required_total)
      + 15 * (nice_to_have_matched / nice_to_have_total)
      + 25 * min(years_experience / min_experience_years, 1)
```

Rounded to **1 decimal place** and clamped to **0–100**.

### Job Example: `Frontend Developer Intern`
- Required: `["React", "JavaScript", "HTML", "CSS"]` (4 skills)
- Nice-to-have: `["Node.js", "Git"]` (2 skills)
- Minimum experience: `1` year

1. **Priya Sharma (`sample-resumes/01_priya_sharma.txt`)**:
   - Matched required: `["React", "JavaScript", "HTML"]` -> `3 / 4` -> `60 * 0.75 = 45.0`
   - Matched nice-to-have: `["Git"]` -> `1 / 2` -> `15 * 0.5 = 7.5`
   - Experience: `1.5` years (`min(1.5 / 1, 1) = 1.0`) -> `25 * 1.0 = 25.0`
   - **Total Score = `45.0 + 7.5 + 25.0 = 77.5`**

2. **Arjun Mehta (`sample-resumes/02_arjun_mehta.txt`)**:
   - Matched required: `["HTML", "CSS"]` -> `2 / 4` -> `60 * 0.5 = 30.0`
   - Matched nice-to-have: `[]` -> `0 / 2` -> `15 * 0 = 0.0`
   - Experience: `6 months` = `0.5` years (`min(0.5 / 1, 1) = 0.5`) -> `25 * 0.5 = 12.5`
   - **Total Score = `30.0 + 0.0 + 12.5 = 42.5`**

---

## Assumptions & Edge-Case Behavior

- **Empty requirement components**:
  - Empty `required_skills` -> full `60` points.
  - Empty `nice_to_have` -> full `15` points.
  - `min_experience_years == 0` -> full `25` points.
- **Missing contact/experience fields**: Missing email or phone returns `null`; missing experience returns `0.0` years.
- **Education date exclusion**: Years/date ranges inside `Education` sections or degree descriptions (e.g., `B.Tech 2020 - 2024`, `4-year degree`) are excluded from work experience calculation.
- **Skill alias normalization**: Normalizes variants such as `ReactJS`/`React.js` -> `React`, `NodeJS`/`Node` -> `Node.js`, `JS`/`ES6` -> `JavaScript`, `HTML5` -> `HTML`, `CSS3` -> `CSS`, `ExpressJS` -> `Express.js`, `SpringBoot` -> `Spring Boot`, `Postgres` -> `PostgreSQL` using boundary-safe regex so `GitHub` does not match `Git` and `JavaScript` does not match `Java`.
- **Persistence**: Uses atomic temp-file-and-rename writes on `server/data/db.json` serialized through an in-process write queue; automatically initializes missing or empty data files on first run.
- **Partial batch uploads**: Uploading a mix of valid and invalid files processes valid resumes and returns per-file success/error details so one bad file does not hide valid results.

---

## Running Tests

**Python Scorer (`pytest`)**
```powershell
cd scorer
.\.venv\Scripts\python.exe -m pytest -v
```

**Node.js API (`Jest + Supertest`)**
```powershell
npm --prefix server test
```

**Frontend Production Build Check**
```powershell
npm --prefix client run build
```

---

## Demo Workflow

1. Open `http://localhost:5173`.
2. Create a job titled **`Frontend Developer Intern`** with:
   - Required skills: `React, JavaScript, HTML, CSS`
   - Nice-to-have skills: `Node.js, Git`
   - Minimum experience: `1`
3. Open the job detail page and upload files from `sample-resumes/` (start with `01_priya_sharma.txt` and `02_arjun_mehta.txt`, or select multiple files to test aliases, missing fields, and duplicate detection).
4. Verify Priya Sharma scores **77.5** and Arjun Mehta scores **42.5**.
5. Test filtering by **Status** and **Min Score**, and sorting by score.
6. Add recruiter notes and **Shortlist** at least two candidates (and **Reject** another).
7. Click **Open Shortlist Report** to view the standalone printable HTML report in a new tab (`Ctrl+P` / Save as PDF).

---

## Known Limitations & Future Improvements

- **JSON file storage**: Ideal for single-instance local assessment runs; moving to SQLite or PostgreSQL would support multi-process concurrency and richer queries.
- **Scanned PDFs**: PyMuPDF extracts embedded PDF text; image-only/scanned PDFs return a clear error rather than running OCR.
- **Authentication**: Recruiter login was omitted so the assessment demo workflow works immediately without login friction; adding session/JWT auth would be straightforward for multi-user deployment.
