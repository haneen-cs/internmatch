# InternMatch

**InternMatch** is a full-stack internship matching platform designed to connect university students with companies through skill-based internship recommendations, role-specific dashboards, university placement tracking, and an AI-powered Career & Internship Mentor.

The platform simplifies the internship application process while helping students identify skill gaps, discover relevant opportunities, and prepare for their professional careers.

---

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-E92063?style=for-the-badge&logo=pydantic&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-8E75B2?style=for-the-badge&logo=googlegemini&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)

## Key Features

### Student Portal
- **Smart Internship Matching:** Ranks active internships using percentage-based match scores calculated from student profile skills and internship requirements. Highlights missing skills to help students identify areas for improvement.
- **One-Click Application & Custom Forms:** Apply using an external CV URL or uploaded profile CV, write a cover letter, and answer company-specific questions (text, radio buttons, or checkboxes).
- **Saved Internships & Application Tracking:** Bookmark opportunities and monitor application statuses (`Pending`, `Accepted`, `Rejected`).
- **Profile Management:** Manage skills, upload a profile picture and PDF resume (Base64 encoded), and add LinkedIn and GitHub links.
- **AI Career & Internship Mentor:** A student-only floating chat widget powered by Google Gemini and LangGraph memory. Provides personalized assistance with CV improvement, cover letters, skill gaps, internship preparation, and interview practice using the student's profile skills.

### Company Portal
- **Post Internships:** Create internship listings with required skills, work type (`On-site`, `Remote`, `Hybrid`), deadlines, and a dynamic custom application question builder.
- **Listing Management:** Monitor applicant counts for each internship and close active listings when positions are filled.
- **Applicant Review:** View applicants ranked by match score, inspect complete profiles, download CVs, review custom question answers, and accept or reject candidates.

### University Portal
- **Admin Verification:** Newly registered universities remain pending until approved by the System Admin.
- **Automatic Student Matching:** Uses regular expressions (Regex) to identify students whose email domains match the university's registered email suffix (e.g., `@guc.edu.eg`).
- **Student Activity & Profile Oversight:** View students' skills, resumes, professional links, and application activities, including accepted, pending, and rejected applications.

### System Admin Portal
- **Restricted Admin Access:** Public admin registration is disabled on both the frontend and backend. Only the configured administrator account can access the Admin Portal.
- **University Approvals:** Approve or reject registered university accounts before granting access to student information.
- **Internship Moderation:** View and permanently remove internship listings across the platform, including their associated applications and saved records.

### Platform & UX Highlights
- **Client- and Server-Side Validation:** Validates email formats and enforces password requirements (at least one letter, one number, and one special character) using regular expressions on both the frontend and backend.
- **Light / Dark Mode:** Persistent theme switcher available in the dashboard sidebar using `localStorage`.
- **Responsive Design:** Adapts to desktop and mobile screens.
- **Public Landing Website:** Includes Authentication, About Us, How It Works, Contact Us, and FAQs sections.

---

## Tech Stack

| Component | Technologies |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Styling | CSS Variables, Flexbox, CSS Grid, Responsive Media Queries |
| Client-Server Communication | JavaScript Fetch API, JSON-based AJAX |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Database | SQLite |
| AI Integration | LangChain, LangGraph, Google Gemini API |
| AI Memory | LangGraph `MemorySaver` |

---

## Internship Matching Algorithm

InternMatch evaluates the compatibility between students and internship opportunities based on their registered skills.

The matching process:
1. Retrieves the student's profile skills.
2. Compares them against the required skills of available internships.
3. Calculates a percentage-based compatibility score.
4. Identifies and displays missing skills.
5. Ranks internship opportunities based on their matching scores.

This helps students discover relevant opportunities and understand which skills they need to develop to improve their eligibility.

---

## Project Structure


```text
internmatch/
├── frontend/
│   ├── index.html          # Landing page (Auth, About, How It Works, Contact, FAQs)
│   ├── portal.html         # Role-based dashboard and AI Mentor widget
│   ├── css/
│   │   └── style.css       # Layout, components, responsive rules, Dark Mode
│   └── js/
│       └── app.js          # Authentication, validation, dashboards, theme & AI chat
├── backend/
│   ├── main.py             # FastAPI endpoints and server-side validation
│   ├── database.py         # SQLite schema, migrations and seed data
│   ├── chatbot.py          # LangChain, LangGraph and Gemini integration
│   ├── requirements.txt    # Python dependencies
│   └── .env                # Local environment variables (not committed)
├── screenshots/
│   ├── landing.png
│   ├── student.png
│   ├── company.png
│   ├── university.png
│   └── ai-mentor.png
├── .gitignore
├── LICENSE
└── README.md
```

---

## Screenshots

Screenshots of the platform's main interfaces:

### Landing Page
![Landing Page](screenshots/landing.png)

### Student Dashboard
![Student Dashboard](screenshots/student.png)

### Company Dashboard
![Company Dashboard](screenshots/company.png)

### University Dashboard
![University Dashboard](screenshots/university.png)

### AI Career & Internship Mentor
![AI Mentor](screenshots/ai-mentor.png)

---


## Project Demo

Watch the full demonstration of InternMatch:

[Watch InternMatch Demo](PASTE_YOUR_GITHUB_VIDEO_URL_HERE)

---

## Getting Started

### 1. Prerequisites

Make sure you have the following installed:

- Python 3.10 or higher.
- pip (Python package installer).
- A modern web browser.
- Google Gemini API key from [Google AI Studio](https://aistudio.google.com/).

### 2. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/InternMatch.git
cd InternMatch
```

### 3. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it:

**Windows:**
```bash
venv\Scripts\activate
```

**macOS / Linux:**
```bash
source venv/bin/activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backend/` directory:

```env
GOOGLE_API_KEY=your_gemini_api_key_here
```

Replace the placeholder with your actual Google Gemini API key.

**Important:** Never upload your `.env` file or expose your API key in a public repository.

### 5. Run the Backend Server

While inside the `backend/` directory, execute:

```bash
uvicorn main:app --reload --port 8000
```

The backend will be available at:

- **API Base URL:** `http://localhost:8000/api`
- **Interactive API Documentation:** `http://localhost:8000/docs`

The SQLite database (`internmatch.db`) is initialized automatically on the first launch, if supported by the database initialization logic.

### 6. Run the Frontend

With the backend running:

1. Open the project root folder in Visual Studio Code.
2. Open `index.html` using the Live Server extension.
3. Access the website through the local URL provided by Live Server.

**Note:** The frontend expects the backend to be accessible at `http://localhost:8000`. Make sure the backend is running before using the platform.

---

## API Endpoints Overview

| Area | Method & Endpoint | Description |
|---|---|---|
| **Authentication** | `POST /api/signup` | Register a Student, Company, or University (Admin registration is blocked). |
| | `POST /api/login` | Authenticate a user and return profile information and role. |
| **Student** | `POST /api/profile/update` | Update skills, links, profile picture, and PDF CV. |
| | `GET /api/internships/match/{student_id}` | Retrieve ranked internships with match scores and missing skills. |
| | `POST /api/internships/save` | Save an internship. |
| | `GET /api/internships/saved/{student_id}` | Retrieve saved internships. |
| | `POST /api/apply` | Submit an application with custom answers. |
| | `GET /api/applications/{student_id}` | Retrieve submitted applications and statuses. |
| **Company** | `POST /api/company/internships` | Create a new internship listing. |
| | `GET /api/company/internships/{company_id}` | Retrieve posted internships and applicant counts. |
| | `POST /api/company/internships/{internship_id}/close` | Close an active internship listing. |
| | `GET /api/company/internships/{internship_id}/applicants` | Retrieve ranked applicants for an internship. |
| | `POST /api/applications/{app_id}/status` | Accept or reject an application. |
| **University** | `GET /api/university/students/{uni_id}` | Retrieve students matched by university email domain and their activity. |
| **Admin** | `GET /api/admin/universities` | List registered universities and their approval statuses. |
| | `POST /api/admin/universities/{uni_id}/status` | Approve or reject a university account. |
| | `GET /api/admin/internships` | Retrieve all platform internship listings. |
| | `DELETE /api/admin/internships/{internship_id}` | Delete an internship and its associated records. |
| **AI Mentor** | `POST /api/chatbot/ask` | Send a prompt and conversation thread ID to the AI Mentor. |

---

## Demo Accounts

The database may initialize with starter accounts for testing, depending on the configured seed data.

For security reasons, demo passwords are not published in this repository.

To obtain local testing credentials, refer to the project's database seed configuration or contact the project developers.

---

## Security Considerations

The project includes several security-related measures:

- Admin account registration is restricted.
- Environment variables are used to store sensitive API credentials.
- Email and password validation is performed on both the frontend and backend.
- Sensitive configuration files and local database files should be excluded from Git.

**For production deployment, additional security measures are necessary:**

- Hash passwords using a secure algorithm such as Argon2 or bcrypt.
- Implement secure authentication and authorization using JWT or session-based authentication.
- Enforce role-based access control on all protected backend endpoints.
- Restrict CORS to trusted frontend origins.
- Validate and limit uploaded file types and sizes.
- Protect against unauthorized access to student and company information.
- Avoid exposing sensitive user information through API responses.

---

## Future Improvements

Potential enhancements include:

- Email notifications for application status updates.
- Integration with external job and internship platforms.
- Interview scheduling between companies and students.
- More detailed university placement analytics.

---


## License

This project was developed for educational purposes as part of a university course.

See the `LICENSE` file for licensing terms.
