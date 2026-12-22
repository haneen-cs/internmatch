import sqlite3
import json

def get_db_connection():
    conn = sqlite3.connect('internmatch.db')
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT NOT NULL, 
            name TEXT NOT NULL,
            profile_data TEXT,
            approval_status TEXT DEFAULT 'Approved'
        )
    ''')

    try:
        cursor.execute("ALTER TABLE users ADD COLUMN approval_status TEXT DEFAULT 'Approved'")
    except sqlite3.OperationalError:
        pass
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS internships (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            company_id INTEGER NOT NULL,
            company_name TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            required_skills TEXT NOT NULL,
            deadline TEXT,
            work_type TEXT,
            custom_questions TEXT, 
            status TEXT DEFAULT 'Active'
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            internship_id INTEGER NOT NULL,
            cv_link TEXT NOT NULL,
            cover_letter TEXT NOT NULL,
            match_score REAL NOT NULL,
            custom_answers TEXT,
            status TEXT DEFAULT 'Pending'
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS saved_internships (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_id INTEGER NOT NULL,
            internship_id INTEGER NOT NULL,
            UNIQUE(student_id, internship_id)
        )
    ''')

    cursor.execute('SELECT COUNT(*) FROM users')
    if cursor.fetchone()[0] == 0:
        cursor.execute("INSERT INTO users (email, password, role, name, profile_data) VALUES (?, ?, ?, ?, ?)",
            ('admin@internmatch.org', 'admin.123', 'ADMIN', 'System Admin', '{}'))
        
        student_data = json.dumps({"skills": ["Python", "Data Analysis"], "links": {}, "cv": None})
        cursor.execute("INSERT INTO users (email, password, role, name, profile_data) VALUES (?, ?, ?, ?, ?)",
            ('student@test.com', 'pass', 'STUDENT', 'Alex Student', student_data))
        
        cursor.execute("INSERT INTO users (email, password, role, name, profile_data) VALUES (?, ?, ?, ?, ?)",
            ('hr@techcorp.com', 'pass', 'COMPANY', 'TechCorp', '{}'))
        company_id = cursor.lastrowid
        
        cursor.execute("INSERT INTO users (email, password, role, name, profile_data) VALUES (?, ?, ?, ?, ?)",
            ('career@uni.edu', 'pass', 'UNIVERSITY', 'Alexandria University', '{}'))
            
        internships = [
            (company_id, 'TechCorp', 'Data Science Intern', 'Analyze data sets.', json.dumps(['Python', 'Data Analysis', 'SQL']), '2024-12-31', 'Remote', '[]'),
        ]
        for i in internships:
            cursor.execute('''INSERT INTO internships 
                (company_id, company_name, title, description, required_skills, deadline, work_type, custom_questions) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)''', i)

        
    cursor.execute("DELETE FROM users WHERE role = 'ADMIN' OR email = ?", ('admin@internmatch.org',))
    cursor.execute(
        "INSERT INTO users (email, password, role, name, profile_data, approval_status) VALUES (?, ?, ?, ?, ?, ?)",
        ('admin@internmatch.org', 'admin.123', 'ADMIN', 'System Admin', '{}', 'Approved')
    )

    conn.commit()
    conn.close()

init_db()