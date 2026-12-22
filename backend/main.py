from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
import database
import json
import re

def parse_skills(raw):
    if isinstance(raw, list):
        items = raw
    elif isinstance(raw, str):
        raw_stripped = raw.strip()
        if not raw_stripped:
            return []
        try:
            parsed = json.loads(raw_stripped)
            items = parsed if isinstance(parsed, list) else raw_stripped.split(",")
        except (json.JSONDecodeError, TypeError):
            items = raw_stripped.split(",")
    else:
        return []

    seen = set()
    cleaned = []
    for item in items:
        text = str(item).strip()
        key = text.lower()
        if text and key not in seen:
            seen.add(key)
            cleaned.append(text)
    return cleaned


def calculate_match(student_skills, required_skills):
    student_list = parse_skills(student_skills)
    req_list = parse_skills(required_skills)

    if not req_list:
        return 100, []

    student_norm = {s.lower() for s in student_list}
    matched_count = sum(1 for s in req_list if s.lower() in student_norm)
    missing = [s for s in req_list if s.lower() not in student_norm]
    score = round((matched_count / len(req_list)) * 100)
    return score, missing

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

from chatbot import router as chatbot_router

app.include_router(chatbot_router)

class AuthRequest(BaseModel):
    email: str
    password: str
    role: str
    name: str = ""
    skills: str = ""

EMAIL_REGEX = re.compile(r'^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
PASSWORD_REGEX = re.compile(r'^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$')

@app.post("/api/signup")
def signup(req: AuthRequest):
    if req.role == "ADMIN":
        raise HTTPException(status_code=403, detail="Admin accounts cannot be created via signup.")
    if not EMAIL_REGEX.match(req.email.strip()):
        raise HTTPException(status_code=400, detail="Invalid email address format.")
    if not PASSWORD_REGEX.match(req.password):
        raise HTTPException(
            status_code=400,
            detail="Weak password: must include at least one letter, one number, and one special character."
        )

    conn = database.get_db_connection()
    try:
        profile_data = "{}"
        if req.role == "STUDENT":
            skills_list = parse_skills(req.skills)
            profile_data = json.dumps({"skills": skills_list, "links": {}, "cv": None})

        approval_status = "Pending" if req.role == "UNIVERSITY" else "Approved"

        conn.execute(
            "INSERT INTO users (email, password, role, name, profile_data, approval_status) VALUES (?, ?, ?, ?, ?, ?)",
            (req.email.strip(), req.password, req.role, req.name, profile_data, approval_status)
        )
        conn.commit()
        return {"success": True}
    except Exception:
        raise HTTPException(status_code=400, detail="Signup failed. Email might already exist.")
    finally:
        conn.close()

@app.post("/api/login")
def login(req: AuthRequest):
    if not EMAIL_REGEX.match(req.email.strip()):
        raise HTTPException(status_code=400, detail="Invalid email address format.")

    conn = database.get_db_connection()
    user = conn.execute(
        "SELECT * FROM users WHERE email = ? AND password = ? AND role = ?",
        (req.email.strip(), req.password, req.role)
    ).fetchone()
    conn.close()
    if user:
        return {
            "id": user['id'],
            "name": user['name'],
            "email": user['email'],
            "role": user['role'],
            "approval_status": user['approval_status'] if 'approval_status' in user.keys() else 'Approved',
            "profile": json.loads(user['profile_data'])
        }
    raise HTTPException(status_code=401, detail="Invalid credentials")

class ProfileUpdate(BaseModel):
    user_id: int
    profile_data: Dict[str, Any]

@app.post("/api/profile/update")
def update_profile(req: ProfileUpdate):
    conn = database.get_db_connection()

    profile_data = dict(req.profile_data)
    if "skills" in profile_data:
        profile_data["skills"] = parse_skills(profile_data["skills"])

    conn.execute(
        "UPDATE users SET profile_data = ? WHERE id = ?",
        (json.dumps(profile_data), req.user_id)
    )

    # Also recalculate match_score on internships this student already applied to
    existing_apps = conn.execute("""
        SELECT a.id, i.required_skills
        FROM applications a
        JOIN internships i ON a.internship_id = i.id
        WHERE a.student_id = ?
    """, (req.user_id,)).fetchall()

    student_skills = parse_skills(profile_data.get("skills", []))
    for app_row in existing_apps:
        new_score, _ = calculate_match(student_skills, app_row["required_skills"])
        conn.execute(
            "UPDATE applications SET match_score = ? WHERE id = ?",
            (new_score, app_row["id"])
        )

    conn.commit()
    conn.close()
    return {"success": True, "profile": profile_data}

@app.get("/api/internships/match/{student_id}")
def get_matches(student_id: int):
    conn = database.get_db_connection()
    student = conn.execute("SELECT profile_data FROM users WHERE id = ?", (student_id,)).fetchone()
    if not student:
        conn.close()
        raise HTTPException(status_code=404, detail="Student not found.")

    applied_rows = conn.execute("SELECT internship_id FROM applications WHERE student_id = ?", (student_id,)).fetchall()
    applied_ids = [row['internship_id'] for row in applied_rows]
    internships = conn.execute("SELECT * FROM internships WHERE status = 'Active'").fetchall()
    conn.close()

    student_profile = json.loads(student['profile_data'] or "{}")
    student_skills = parse_skills(student_profile.get('skills', []))
    results = []

    for item in internships:
        if item['id'] in applied_ids:
            continue

        match_score, missing_skills = calculate_match(student_skills, item['required_skills'])

        results.append({
            "id": item['id'],
            "company_name": item['company_name'],
            "title": item['title'],
            "description": item['description'],
            "match_score": match_score,
            "missing": missing_skills,
            "custom_questions": json.loads(item['custom_questions'] or "[]")
        })
    results.sort(key=lambda x: x['match_score'], reverse=True)
    return {"matches": results}

class SaveRequest(BaseModel):
    student_id: int
    internship_id: int

@app.post("/api/internships/save")
def save_internship(req: SaveRequest):
    conn = database.get_db_connection()
    try:
        conn.execute("INSERT INTO saved_internships (student_id, internship_id) VALUES (?, ?)", (req.student_id, req.internship_id))
        conn.commit()
    except: pass
    finally: conn.close()
    return {"success": True}

@app.get("/api/internships/saved/{student_id}")
def get_saved_internships(student_id: int):
    conn = database.get_db_connection()
    saved = conn.execute("SELECT i.* FROM internships i JOIN saved_internships s ON i.id = s.internship_id WHERE s.student_id = ?", (student_id,)).fetchall()
    conn.close()
    return {"saved": [dict(row) for row in saved]}

@app.get("/api/applications/{student_id}")
def get_applications(student_id: int):
    conn = database.get_db_connection()
    apps = conn.execute("SELECT a.status, a.match_score, i.title, i.company_name FROM applications a JOIN internships i ON a.internship_id = i.id WHERE a.student_id = ?", (student_id,)).fetchall()
    conn.close()
    return {"applications": [dict(row) for row in apps]}

class ApplyRequest(BaseModel):
    student_id: int
    internship_id: int
    cv_link: str
    cover_letter: str
    match_score: float
    custom_answers: str 

@app.post("/api/apply")
def apply_internship(req: ApplyRequest):
    conn = database.get_db_connection()
    student = conn.execute("SELECT profile_data FROM users WHERE id = ?", (req.student_id,)).fetchone()
    internship = conn.execute("SELECT required_skills FROM internships WHERE id = ?", (req.internship_id,)).fetchone()

    if not student or not internship:
        conn.close()
        raise HTTPException(status_code=404, detail="Student or internship not found.")

    profile = json.loads(student['profile_data'] or "{}")
    student_skills = parse_skills(profile.get('skills', []))
    match_score, _ = calculate_match(student_skills, internship['required_skills'])

    conn.execute('''INSERT INTO applications (student_id, internship_id, cv_link, cover_letter, match_score, custom_answers) VALUES (?, ?, ?, ?, ?, ?)''', 
        (req.student_id, req.internship_id, req.cv_link, req.cover_letter, match_score, req.custom_answers))
    conn.execute("DELETE FROM saved_internships WHERE student_id = ? AND internship_id = ?", (req.student_id, req.internship_id))
    conn.commit()
    conn.close()
    return {"success": True}

# --- COMPANY ROUTES ---

class PostInternshipRequest(BaseModel):
    company_id: int
    company_name: str
    title: str
    description: str
    required_skills: str
    deadline: str
    work_type: str
    custom_questions: str 

@app.post("/api/company/internships")
def post_internship(req: PostInternshipRequest):
    conn = database.get_db_connection()
    try:
        conn.execute(
            '''INSERT INTO internships (company_id, company_name, title, description, required_skills, deadline, work_type, custom_questions, status)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)''',
            (
                req.company_id,
                req.company_name,
                req.title.strip(),
                req.description,
                json.dumps(parse_skills(req.required_skills)),
                req.deadline,
                req.work_type,
                req.custom_questions,
                "Active"
            )
        )
        conn.commit()
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database insert failed: {str(e)}")
    finally:
        conn.close()

@app.get("/api/company/internships/{company_id}")
def get_company_internships(company_id: int):
    conn = database.get_db_connection()
    # Get internships with applicant counts
    query = """
        SELECT i.*, (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.id) as applicant_count 
        FROM internships i WHERE i.company_id = ? ORDER BY id DESC
    """
    internships = conn.execute(query, (company_id,)).fetchall()
    conn.close()
    return {"internships": [dict(row) for row in internships]}

@app.post("/api/company/internships/{internship_id}/close")
def close_internship(internship_id: int):
    conn = database.get_db_connection()
    conn.execute("UPDATE internships SET status = 'Completed' WHERE id = ?", (internship_id,))
    conn.commit()
    conn.close()
    return {"success": True}

@app.get("/api/company/internships/{internship_id}/applicants")
def get_applicants(internship_id: int):
    conn = database.get_db_connection()
    query = """
        SELECT a.id as app_id, a.match_score, a.custom_answers, a.status as app_status, 
               u.id as student_id, u.name as student_name, u.email, u.profile_data
        FROM applications a
        JOIN users u ON a.student_id = u.id
        WHERE a.internship_id = ?
        ORDER BY a.match_score DESC
    """
    applicants = conn.execute(query, (internship_id,)).fetchall()
    conn.close()
    
    results = []
    for row in applicants:
        r = dict(row)
        r['profile_data'] = json.loads(r['profile_data'])
        r['custom_answers'] = json.loads(r['custom_answers'] or "{}")
        results.append(r)
    return {"applicants": results}

class StatusUpdate(BaseModel):
    status: str

@app.post("/api/applications/{app_id}/status")
def update_app_status(app_id: int, req: StatusUpdate):
    conn = database.get_db_connection()
    conn.execute("UPDATE applications SET status = ? WHERE id = ?", (req.status, app_id))
    conn.commit()
    conn.close()
    return {"success": True}

# --- UNIVERSITY ROUTES ---

@app.get("/api/university/students/{uni_id}")
def get_university_students(uni_id: int):
    conn = database.get_db_connection()
    uni = conn.execute("SELECT * FROM users WHERE id = ? AND role = 'UNIVERSITY'", (uni_id,)).fetchone()
    if not uni:
        conn.close()
        raise HTTPException(status_code=404, detail="University not found")

    status = uni['approval_status'] if 'approval_status' in uni.keys() else 'Pending'
    if status != 'Approved':
        conn.close()
        return {"approved": False, "status": status, "domain": "", "students": []}

    # Extract domain suffix after @ using RegEx
    domain_match = re.search(r'@([A-Za-z0-9.-]+\.[A-Za-z]{2,})$', uni['email'].strip())
    if not domain_match:
        conn.close()
        return {"approved": True, "status": status, "domain": "", "students": []}

    uni_domain = domain_match.group(1).lower()
    domain_pattern = re.compile(rf'^[^@]+@{re.escape(uni_domain)}$', re.IGNORECASE)

    all_students = conn.execute("SELECT id, name, email, profile_data FROM users WHERE role = 'STUDENT'").fetchall()
    matched_students = []

    for s in all_students:
        if domain_pattern.match(s['email'].strip()):
            apps = conn.execute("""
                SELECT a.status, a.match_score, i.title, i.company_name
                FROM applications a
                JOIN internships i ON a.internship_id = i.id
                WHERE a.student_id = ?
            """, (s['id'],)).fetchall()

            matched_students.append({
                "id": s['id'],
                "name": s['name'],
                "email": s['email'],
                "profile_data": json.loads(s['profile_data'] or "{}"),
                "activities": [dict(a) for a in apps]
            })

    conn.close()
    return {"approved": True, "status": status, "domain": f"@{uni_domain}", "students": matched_students}


# --- ADMIN ROUTES ---

@app.get("/api/admin/universities")
def get_admin_universities():
    conn = database.get_db_connection()
    unis = conn.execute(
        "SELECT id, name, email, approval_status FROM users WHERE role = 'UNIVERSITY' ORDER BY id DESC"
    ).fetchall()
    conn.close()
    return {"universities": [dict(u) for u in unis]}

@app.post("/api/admin/universities/{uni_id}/status")
def update_university_status(uni_id: int, req: StatusUpdate):
    conn = database.get_db_connection()
    conn.execute("UPDATE users SET approval_status = ? WHERE id = ? AND role = 'UNIVERSITY'", (req.status, uni_id))
    conn.commit()
    conn.close()
    return {"success": True}

@app.get("/api/admin/internships")
def get_all_internships_admin():
    conn = database.get_db_connection()
    rows = conn.execute("""
        SELECT i.*, (SELECT COUNT(*) FROM applications a WHERE a.internship_id = i.id) as applicant_count
        FROM internships i ORDER BY i.id DESC
    """).fetchall()
    conn.close()
    return {"internships": [dict(r) for r in rows]}

@app.delete("/api/admin/internships/{internship_id}")
def delete_internship_admin(internship_id: int):
    conn = database.get_db_connection()
    conn.execute("DELETE FROM applications WHERE internship_id = ?", (internship_id,))
    conn.execute("DELETE FROM saved_internships WHERE internship_id = ?", (internship_id,))
    conn.execute("DELETE FROM internships WHERE id = ?", (internship_id,))
    conn.commit()
    conn.close()
    return {"success": True}
