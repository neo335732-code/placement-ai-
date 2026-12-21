import io
import re
import zlib
from pathlib import Path
from typing import Any

import docx

try:
    import fitz  # PyMuPDF
except ImportError:
    fitz = None


KNOWN_LANGUAGES = [
    "Python",
    "Java",
    "JavaScript",
    "TypeScript",
    "C++",
    "C#",
    "C",
    "Go",
    "Rust",
    "SQL",
    "Kotlin",
    "Swift",
    "PHP",
    "Ruby",
    "Dart",
    "R",
    "MATLAB",
]

KNOWN_SKILLS = [
    "React",
    "Next.js",
    "Vue",
    "Angular",
    "Node.js",
    "Express",
    "FastAPI",
    "Django",
    "Flask",
    "Spring Boot",
    "Tailwind CSS",
    "PostgreSQL",
    "MySQL",
    "MongoDB",
    "Redis",
    "Docker",
    "Kubernetes",
    "AWS",
    "Azure",
    "GCP",
    "Git",
    "Linux",
    "REST API",
    "GraphQL",
    "TensorFlow",
    "PyTorch",
    "Scikit-Learn",
    "Pandas",
    "NumPy",
    "Machine Learning",
    "Deep Learning",
    "NLP",
    "Computer Vision",
    "Power BI",
    "Tableau",
    "Selenium",
    "Playwright",
    "Pytest",
    "JUnit",
    "ESP32",
    "Arduino",
    "MQTT",
    "IoT",
    "Three.js",
    "Data Structures",
    "Algorithms",
    "System Design",
    "DBMS",
    "Operating Systems",
    "Computer Networks",
    "CI/CD",
]


def _extract_pdf_text_fallback(pdf_bytes: bytes) -> str:
    """Pure-Python fallback PDF text extractor for FlateDecode / uncompressed text streams."""
    chunks: list[str] = []

    def _decode_pdf_stream(stream_bytes: bytes) -> str:
        text = stream_bytes.decode("latin-1", errors="ignore")
        extracted: list[str] = []
        # Extract literal strings inside (...) before Tj / TJ operators
        for match in re.finditer(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)", text):
            raw = match.group(1)
            raw = (
                raw.replace(r"\(", "(")
                .replace(r"\)", ")")
                .replace(r"\\", "\\")
                .replace(r"\n", "\n")
                .replace(r"\r", " ")
                .replace(r"\t", " ")
            )
            if any(ch.isalnum() for ch in raw):
                extracted.append(raw)
        return " ".join(extracted)

    # Try decompressing Flate streams first
    for stream_match in re.finditer(rb"stream[\r\n]+(.*?)[\r\n]+endstream", pdf_bytes, re.DOTALL):
        raw_stream = stream_match.group(1)
        decompressed = None
        for wbits in (zlib.MAX_WBITS, -zlib.MAX_WBITS):
            try:
                decompressed = zlib.decompress(raw_stream, wbits)
                break
            except Exception:
                continue
        target = decompressed if decompressed is not None else raw_stream
        decoded = _decode_pdf_stream(target)
        if decoded:
            chunks.append(decoded)

    if not chunks:
        # Fallback plain ASCII extraction
        ascii_runs = re.findall(rb"[A-Za-z0-9@.,:;/+\-()#\s]{6,}", pdf_bytes)
        chunks = [run.decode("ascii", errors="ignore") for run in ascii_runs[:200]]

    return "\n".join(chunks).strip()


def extract_text_from_file(file_bytes: bytes, filename: str) -> tuple[str, str]:
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        if fitz is not None:
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            text = "\n".join(page.get_text("text") for page in doc).strip()
            return text, "pdf"
        text = _extract_pdf_text_fallback(file_bytes)
        return text, "pdf"

    if ext == ".docx":
        document = docx.Document(io.BytesIO(file_bytes))
        lines = [p.text.strip() for p in document.paragraphs if p.text.strip()]
        for table in document.tables:
            for row in table.rows:
                row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    lines.append(row_text)
        return "\n".join(lines).strip(), "docx"

    raise ValueError("Unsupported file format. Please upload a PDF or DOCX resume.")


def _extract_section_lines(lines: list[str], headings: tuple[str, ...]) -> list[str]:
    stop_headings = (
        "education",
        "skills",
        "technical skills",
        "projects",
        "internship",
        "internships",
        "experience",
        "work experience",
        "certifications",
        "achievements",
        "awards",
        "summary",
        "objective",
        "declaration",
    )
    results: list[str] = []
    capturing = False
    for line in lines:
        low = line.lower().strip(" :|-")
        if any(low == h or low.startswith(h + " ") for h in headings):
            capturing = True
            continue
        if capturing:
            if len(low) < 40 and any(low == s or low.startswith(s + ":") for s in stop_headings):
                break
            if len(line) > 3:
                results.append(line)
            if len(results) >= 12:
                break
    return results


def extract_baseline_resume_fields(raw_text: str, fallback_name: str = "") -> dict[str, Any]:
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    email_match = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", raw_text)
    phone_match = re.search(r"(?:\+?\d{1,3}[\s-]?)?\d{10}", raw_text)

    candidate_name = fallback_name
    for line in lines[:5]:
        if "@" not in line and not any(ch.isdigit() for ch in line) and 2 <= len(line.split()) <= 5:
            candidate_name = line
            break

    text_lower = raw_text.lower()
    langs = [
        lang
        for lang in KNOWN_LANGUAGES
        if re.search(r"(?<![A-Za-z0-9+#])" + re.escape(lang.lower()) + r"(?![A-Za-z0-9+#])", text_lower)
    ]
    skills = [
        sk
        for sk in KNOWN_SKILLS
        if re.search(r"(?<![A-Za-z0-9])" + re.escape(sk.lower()) + r"(?![A-Za-z0-9])", text_lower)
    ]

    education = _extract_section_lines(lines, ("education", "academic", "qualification"))
    if not education:
        education = [
            ln for ln in lines if any(k in ln.lower() for k in ("b.e", "b.tech", "b.sc", "m.tech", "mca", "university", "college", "cgpa", "gpa"))
        ][:5]

    projects_raw = _extract_section_lines(lines, ("projects", "academic projects", "personal projects"))
    projects = [{"name": p[:120], "tech_stack": [], "summary": p} for p in projects_raw[:6]]

    internships = _extract_section_lines(lines, ("internship", "internships"))
    experience = _extract_section_lines(lines, ("experience", "work experience"))
    certifications = _extract_section_lines(lines, ("certifications", "certificates", "courses"))
    achievements = _extract_section_lines(lines, ("achievements", "awards", "honors", "hackathons"))

    return {
        "student_name": candidate_name,
        "email": email_match.group(0) if email_match else "",
        "phone": phone_match.group(0) if phone_match else "",
        "education": education,
        "skills": skills,
        "programming_languages": langs,
        "projects": projects,
        "internships": internships,
        "experience": experience,
        "certifications": certifications,
        "achievements": achievements,
    }
