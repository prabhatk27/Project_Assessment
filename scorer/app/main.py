"""FastAPI application entrypoint for the HireLens Python resume scorer."""

import os
import fitz  # PyMuPDF
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile

from .schemas import ExtractPdfResponse, ScoreRequest, ScoreResponse
from .scorer import score_resume

load_dotenv()

app = FastAPI(
    title="HireLens Resume Scorer",
    version="1.0.0",
    description="Deterministic resume parsing and scoring service for HireLens.",
)


@app.get("/health")
def health_check() -> dict:
    """Return service health status."""
    return {"status": "ok", "service": "hirelens-scorer"}


@app.post("/score", response_model=ScoreResponse)
def score_endpoint(payload: ScoreRequest) -> ScoreResponse:
    """Parse resume text and compute deterministic match score against job requirements."""
    return score_resume(payload.resume_text, payload.job)


@app.post("/extract-pdf", response_model=ExtractPdfResponse)
async def extract_pdf_endpoint(file: UploadFile = File(...)) -> ExtractPdfResponse:
    """Extract text from an uploaded PDF file using PyMuPDF."""
    filename = (file.filename or "").lower()
    if not filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only .pdf files are supported by /extract-pdf.")

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded PDF file is empty.")

    try:
        doc = fitz.open(stream=raw_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Unable to read PDF file. It may be corrupted or invalid.") from exc

    try:
        if doc.is_encrypted:
            raise HTTPException(status_code=400, detail="Encrypted/password-protected PDF files are not supported.")
        pages_count = len(doc)
        extracted_parts = [page.get_text("text") for page in doc]
        text = "\n".join(part.strip() for part in extracted_parts if part and part.strip()).strip()
    finally:
        doc.close()

    if not text:
        raise HTTPException(
            status_code=400,
            detail="PDF contains no extractable text (it may be empty or a scanned image).",
        )

    return ExtractPdfResponse(text=text, pages=pages_count)


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    host = os.getenv("HOST", "127.0.0.1")
    uvicorn.run("app.main:app", host=host, port=port, reload=False)
