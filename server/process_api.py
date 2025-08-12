# === main.py ===

from fastapi import FastAPI, File, UploadFile, Form, Query
from fastapi.middleware.cors import CORSMiddleware
import os
import openai
import PyPDF2
import shutil
from typing import List
import json
from reportlab.lib.pagesizes import LETTER
from reportlab.pdfgen import canvas
from fastapi.responses import FileResponse
from config import *
from reportlab.lib.utils import simpleSplit
app = FastAPI()

# === Configuration ===
BASE_PATHS = {
    "uploads": "uploads",
    "summaries": "summaries",
    "pending": "uploads/{section}/pending",
    "accepted": "uploads/{section}/accepted",
    "rejected": "uploads/{section}/rejected",
    "session": "uploads/session.json"
}

api_key = OPENAI_API_KEY

# === CORS ===
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# === Utility Functions ===
def extract_text_from_pdf(pdf_path, char_limit=None):
    text = ""
    with open(pdf_path, "rb") as file:
        reader = PyPDF2.PdfReader(file)
        for page in reader.pages:
            if page.extract_text():
                text += page.extract_text()
        if char_limit:
            text = text[:char_limit]
    return text

def get_summary_and_confidence(text):
    openai.api_key = api_key

    prompt = f"""
You are an expert document analyst. Read the following document and produce a summary.

Document:
{text}

Summary:
"""

    response = openai.chat.completions.create(
        model="o4-mini",
        messages=[
            {"role": "system", "content": "You are a summarization assistant."},
            {"role": "user", "content": prompt}
        ],
    )
    return response.choices[0].message.content

def convert_txt_to_pdf(txt_path, pdf_path):
    if not os.path.exists(txt_path):
        return

    with open(txt_path, "r", encoding="utf-8") as f:
        lines = f.readlines()

    c = canvas.Canvas(pdf_path, pagesize=LETTER)
    width, height = LETTER
    margin_x = 50
    margin_y = 50
    max_width = width - 2 * margin_x
    y = height - margin_y
    line_height = 15

    for line in lines:
        line = line.strip()
        if not line:
            y -= line_height  # Blank line
            continue

        wrapped_lines = simpleSplit(line, "Helvetica", 11, max_width)

        for wrapped_line in wrapped_lines:
            if y < margin_y:
                c.showPage()
                y = height - margin_y
            c.setFont("Helvetica", 11)
            c.drawString(margin_x, y, wrapped_line)
            y -= line_height

    c.save()
def load_session():
    if os.path.exists(BASE_PATHS["session"]):
        with open(BASE_PATHS["session"], "r") as f:
            return json.load(f)
    return {}

def save_session(data):
    with open(BASE_PATHS["session"], "w") as f:
        json.dump(data, f, indent=2)

def move_and_update_status(filename, section, new_status):
    session = load_session()
    if filename not in session:
        return {"status": "error", "message": "File not found in session"}
    current_status = session[filename]["status"]
    old_folder = BASE_PATHS[["pending", "accepted", "rejected"][current_status]].format(section=section)
    new_folder = BASE_PATHS[["pending", "accepted", "rejected"][new_status]].format(section=section)
    os.makedirs(new_folder, exist_ok=True)
    shutil.move(os.path.join(old_folder, filename), os.path.join(new_folder, filename))
    session[filename]["status"] = new_status
    save_session(session)
    return {"status": "success"}

# === Endpoints ===
@app.post("/upload")
async def upload_and_process(file: UploadFile = File(...), section: str = Form("general")):
    pending_folder = BASE_PATHS["pending"].format(section=section)
    summary_folder = os.path.join(BASE_PATHS["summaries"], section)
    os.makedirs(pending_folder, exist_ok=True)
    os.makedirs(summary_folder, exist_ok=True)
    filename = file.filename or "uploaded_file.pdf"
    file_path = os.path.join(pending_folder, filename)
    with open(file_path, "wb") as f:
        f.write(await file.read())
    text = extract_text_from_pdf(file_path)
    summary = get_summary_and_confidence(text)
    summary_path = os.path.join(summary_folder, f"{filename}.txt")
    with open(summary_path, "w", encoding="utf-8") as f:
        f.write(summary or "")
    convert_txt_to_pdf(summary_path, summary_path.replace(".txt", ".pdf"))
    session = load_session()
    session[filename] = {"section": section, "status": 0}
    save_session(session)
    return {"status": "success"}

@app.get("/files")
def list_uploaded_files(section: str = Query(...), view: str = Query("pending")):
    summary_folder = os.path.join(BASE_PATHS["summaries"], section)
    session = load_session()
    result = []
    status_map = {"pending": 0, "accepted": 1, "rejected": 2}
    for fname, data in session.items():
        if data["section"] == section and data["status"] == status_map[view]:
            summary_path = os.path.join(summary_folder, f"{fname}.txt")
            try:
                with open(summary_path, "r", encoding="utf-8") as f:
                    summary = f.read()
            except:
                summary = "No summary available"
            result.append({"filename": fname, "summary": summary})
    return {"files": result}

@app.post("/accept")
def accept_file(section: str = Form(...), filename: str = Form(...)):
    return move_and_update_status(filename, section, 1)

@app.post("/reject")
def reject_file(section: str = Form(...), filename: str = Form(...)):
    return move_and_update_status(filename, section, 2)

@app.post("/accept-back")
def accept_back_file(section: str = Form(...), filename: str = Form(...)):
    return move_and_update_status(filename, section, 1)

@app.get("/download-summary-pdf")
def download_summary_pdf(section: str = Query(...), filename: str = Query(...)):
    summary_pdf_path = os.path.join(BASE_PATHS["summaries"], section, f"{filename}.pdf")
    if not os.path.exists(summary_pdf_path):
        return {"error": "PDF not found"}
    return FileResponse(summary_pdf_path, media_type='application/pdf', filename=f"{filename}_summary.pdf")
