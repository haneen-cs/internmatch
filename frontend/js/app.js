const API_URL = 'http://localhost:8000/api';
let user = JSON.parse(localStorage.getItem('user'));
let activeMatches = []; 
let compSkills = [];
let compQuestions = [];

// ==========================================
// 1. NAVIGATION & UI LOGIC (Landing Page)
// ==========================================
function showSection(sectionId) {
    document.querySelectorAll('.page-section').forEach(sec => {
        sec.classList.remove('active');
    });
    const target = document.getElementById(sectionId);
    if(target) target.classList.add('active');
}

function switchAuthMode(mode) {
    document.getElementById('authMode').value = mode;
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    const roleSelect = document.getElementById('role');
    const adminOption = roleSelect.querySelector('option[value="ADMIN"]');

    if (mode === 'signup') {
        document.getElementById('signupFields').style.display = 'block';
        if (adminOption) {
            adminOption.style.display = 'none';
            adminOption.disabled = true;
        }
        if (roleSelect.value === 'ADMIN') {
            roleSelect.value = 'STUDENT';
        }
    } else {
        document.getElementById('signupFields').style.display = 'none';
        if (adminOption) {
            adminOption.style.display = 'block';
            adminOption.disabled = false;
        }
    }
    toggleStudentFields();
}

function toggleStudentFields() {
    const roleEl = document.getElementById('role');
    if (!roleEl) return;
    const role = roleEl.value;
    const mode = document.getElementById('authMode').value;
    
    if (role === 'STUDENT' && mode === 'signup') {
        document.getElementById('studentSkillsBox').style.display = 'block';
    } else {
        const skillsBox = document.getElementById('studentSkillsBox');
        if(skillsBox) skillsBox.style.display = 'none';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if(document.getElementById('role')) { toggleStudentFields(); }
});


// ==========================================
// 2. AUTHENTICATION (Login / Sign Up)
// ==========================================
document.getElementById('authForm')?.addEventListener('submit', async function(e) {
    e.preventDefault();

    const mode = document.getElementById('authMode').value;
    const role = document.getElementById('role').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const msgBox = document.getElementById('authMsg');
    
    const name = document.getElementById('name') ? document.getElementById('name').value : '';
    const skills = document.getElementById('skills') ? document.getElementById('skills').value : '';

    msgBox.style.color = '#3b82f6'; 

    const emailRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

    if (!emailRegex.test(email.trim())) {
        msgBox.style.color = '#ef4444';
        msgBox.textContent = 'Please enter a valid email address.';
        return;
    }

    if (mode === 'signup' && !passwordRegex.test(password)) {
        msgBox.style.color = '#ef4444';
        msgBox.textContent = 'Weak password! Must contain at least a letter, a number, and a special character.';
        return;
    }

    msgBox.textContent = 'Processing...';

    const payload = {
        email: email,
        password: password,
        role: role,
        name: name,
        skills: skills
    };

    try {
        if (mode === 'login') {
            const res = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if(!res.ok) throw new Error("Invalid credentials");
            
            const data = await res.json();
            localStorage.setItem('user', JSON.stringify(data));
            
            msgBox.style.color = '#10b981';
            msgBox.textContent = 'Login successful! Redirecting...';
            setTimeout(() => { window.location.href = 'portal.html'; }, 500);

        } else if (mode === 'signup') {
            const res = await fetch(`${API_URL}/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                throw new Error(errData.detail || "Signup failed. Email might exist.");
            }
            
            msgBox.style.color = '#10b981';
            msgBox.textContent = 'Account created! Please log in.';
            setTimeout(() => { switchAuthMode('login'); msgBox.textContent = ''; }, 1500);
        }
    } catch (error) {
        msgBox.style.color = '#ef4444'; 
        msgBox.textContent = error.message || 'An error occurred. Please try again.';
    }
});


// ==========================================
// 3. PORTAL INITIALIZATION
// ==========================================
// Apply saved theme immediately on page load
if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    const btn = document.getElementById('themeToggleBtn');
    if (btn) btn.innerHTML = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
}

if(document.getElementById('sidebar')) {
    if(!user) window.location.href = 'index.html';
    document.getElementById('welcomeText').innerText = `Welcome, ${user.name} (${user.role})`;
    buildSidebar();
    
    if(user.role === 'STUDENT') {
        loadStudentMatches();
        const mentorFab = document.getElementById('mentorFab');
        if (mentorFab) mentorFab.style.display = 'flex';
    }
    if(user.role === 'COMPANY') loadCompanyDashboard();
    if(user.role === 'UNIVERSITY') loadUniversityDashboard();
    if(user.role === 'ADMIN') loadAdminUniversities();
}

function buildSidebar() {
    let html = `<h2>InternMatch</h2><nav>`;
    if(user.role === 'STUDENT') {
        html += `<a href="#" onclick="loadStudentMatches()">Recommended Internships</a>
                 <a href="#" onclick="loadProfile()">Profile</a>
                 <a href="#" onclick="loadSavedInternships()">Saved Internships</a>
                 <a href="#" onclick="loadMyApplications()">My Applications</a>`;
    } else if(user.role === 'COMPANY') {
        html += `<a href="#" onclick="loadCompanyDashboard()">Dashboard</a>
                 <a href="#" onclick="loadPostInternship()">Post Internship</a>
                 <a href="#" onclick="loadViewApplicants()">View Applicants</a>`;
    } else if(user.role === 'ADMIN') {
        html += `<a href="#" onclick="loadAdminUniversities()">University Approvals</a>
                 <a href="#" onclick="loadAdminInternships()">Manage Internships</a>`;
    } else if(user.role === 'UNIVERSITY') {
        html += `<a href="#" onclick="loadUniversityDashboard()">My Students</a>`;
    }
    html += `</nav>`;

    const isDark = document.body.classList.contains('dark-mode');
    html += `<button id="themeToggleBtn" class="theme-toggle-btn" onclick="toggleTheme()">
                ${isDark ? '☀️ Light Mode' : '🌙 Dark Mode'}
             </button>`;

    document.getElementById('sidebar').innerHTML = html;
}

function renderContent(html) { document.getElementById('mainContent').innerHTML = html; }
function logout() { localStorage.clear(); window.location.href = 'index.html'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }


// ==========================================
// 4. STUDENT FEATURES
// ==========================================
async function loadStudentMatches() {
    renderContent("<h3>Loading Intelligent Matches...</h3>");
    const res = await fetch(`${API_URL}/internships/match/${user.id}`);
    const data = await res.json();
    activeMatches = data.matches; 
    
    let html = `<h2>Recommended Internships</h2><div class="grid">`;
    if(data.matches.length === 0) html += `<p>No new internships available right now.</p>`;
    
    data.matches.forEach(m => {
        let missing = m.missing.length > 0 ? `<span style="color:red">Missing: ${m.missing.join(', ')}</span>` : `<span style="color:green">Perfect Match!</span>`;
        html += `
            <div class="card">
                <div style="display:flex; justify-content:space-between">
                    <h3>${m.title}</h3> <strong style="color:green">${m.match_score}%</strong>
                </div>
                <p><strong>${m.company_name}</strong></p>
                <p style="font-size:0.85em; margin-top:10px;">${missing}</p>
                <div class="card-actions">
                    <button class="btn" onclick="openApplyModal(${m.id}, '${m.title}', ${m.match_score})">Apply</button>
                    <button class="btn-outline" style="color:var(--text); border-color:var(--primary)" onclick="saveInternship(${m.id})">Save</button>
                </div>
            </div>
        `;
    });
    html += `</div>`;
    renderContent(html);
}

function openApplyModal(id, title, score) {
    document.getElementById('modalInternshipId').value = id;
    document.getElementById('modalMatchScore').value = score;
    document.getElementById('modalJobTitle').innerText = title;
    
    if(user.profile && user.profile.cv && user.profile.cv.name) {
        document.getElementById('cvLink').value = "Attached Profile CV: " + user.profile.cv.name;
    } else {
        document.getElementById('cvLink').value = "";
    }
    
    const container = document.getElementById('customQuestionsContainer');
    container.innerHTML = '';
    const internship = activeMatches.find(m => m.id === id);
    if(internship && internship.custom_questions && internship.custom_questions.length > 0) {
        container.innerHTML = '<h3>Additional Questions from Company</h3>';
        internship.custom_questions.forEach((q, index) => {
            let qHtml = `<div class="custom-q-answer"><label>${q.title}</label>`;
            if(q.type === 'text') {
                qHtml += `<input type="text" class="cq-input" data-qtitle="${q.title}" required>`;
            } else if(q.type === 'radio') {
                q.options.forEach(opt => {
                    qHtml += `<div><input type="radio" name="cq_${index}" value="${opt}" class="cq-input" data-qtitle="${q.title}" required> ${opt}</div>`;
                });
            } else if(q.type === 'checkbox') {
                q.options.forEach(opt => {
                    qHtml += `<div><input type="checkbox" value="${opt}" class="cq-input-cb" data-qtitle="${q.title}"> ${opt}</div>`;
                });
            }
            qHtml += `</div>`;
            container.innerHTML += qHtml;
        });
    }

    document.getElementById('applyModal').style.display = 'flex';
}

async function submitApplication() {
    let answers = {};
    document.querySelectorAll('.cq-input').forEach(el => {
        if(el.type === 'radio' && !el.checked) return;
        answers[el.dataset.qtitle] = el.value;
    });
    document.querySelectorAll('.cq-input-cb').forEach(el => {
        if(el.checked) {
            if(!answers[el.dataset.qtitle]) answers[el.dataset.qtitle] = [];
            answers[el.dataset.qtitle].push(el.value);
        }
    });

    const payload = {
        student_id: user.id,
        internship_id: document.getElementById('modalInternshipId').value,
        cv_link: document.getElementById('cvLink').value,
        cover_letter: document.getElementById('coverLetter').value,
        match_score: document.getElementById('modalMatchScore').value,
        custom_answers: JSON.stringify(answers)
    };
    
    await fetch(`${API_URL}/apply`, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
    alert("Application submitted successfully!");
    closeModal('applyModal');
    loadStudentMatches();
}

async function saveInternship(id) {
    await fetch(`${API_URL}/internships/save`, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({student_id: user.id, internship_id: id}) });
    alert("Saved!");
}

async function loadSavedInternships() {
    const res = await fetch(`${API_URL}/internships/saved/${user.id}`);
    const data = await res.json();
    let html = `<h2>Saved Internships</h2><div class="grid">`;
    if(data.saved.length === 0) html += `<p>No saved internships.</p>`;
    data.saved.forEach(i => {
        html += `<div class="card"><h3>${i.title}</h3><p>${i.company_name}</p></div>`;
    });
    html += `</div>`;
    renderContent(html);
}

async function loadMyApplications() {
    const res = await fetch(`${API_URL}/applications/${user.id}`);
    const data = await res.json();
    let html = `<h2>My Applications</h2><div class="grid">`;
    if(data.applications.length === 0) html += `<p>You haven't applied to anything yet.</p>`;
    data.applications.forEach(a => {
        html += `<div class="card">
            <h3>${a.title}</h3>
            <p>${a.company_name}</p>
            <div class="status-badge status-${a.status}">${a.status}</div>
        </div>`;
    });
    html += `</div>`;
    renderContent(html);
}

// Student Profile Management
// ==========================================
let currentProfileSkills = [];

function loadProfile() {
    if (!user.profile) user.profile = { skills: [], links: {}, picture: null, cv: null };
    currentProfileSkills = user.profile.skills || [];
    renderProfileForm();
}

function renderProfileForm() {
    let skillsHtml = currentProfileSkills.map(s => `<div class="skill-tag">${s} <span onclick="removeSkill('${s}')">x</span></div>`).join('');
    
    // Check if files exist in profile state
    let pfpSrc = user.profile.picture?.data || '';
    let pfpDisplay = pfpSrc ? 'block' : 'none';
    let cvName = user.profile.cv?.name || 'No CV uploaded';
    
    let html = `
        <h2>My Profile</h2>
        
        <!-- File Upload Section -->
        <div class="profile-section" style="display: flex; gap: 40px; align-items: flex-start; flex-wrap: wrap;">
            
            <!-- Profile Picture -->
            <div style="flex: 1; min-width: 200px;">
                <label>Profile Picture (Image)</label>
                <div style="margin-bottom: 10px; display: flex; align-items: center; gap: 15px;">
                    <img id="pfpPreview" src="${pfpSrc}" style="width: 80px; height: 80px; border-radius: 50%; object-fit: cover; display: ${pfpDisplay}; border: 2px solid var(--primary);">
                    <button class="btn-outline" style="color: #ef4444; border-color: #ef4444; padding: 6px 12px; display: ${pfpDisplay};" id="removePfpBtn" onclick="removePfp()">Remove</button>
                </div>
                <input type="file" id="pfpInput" accept="image/*" onchange="handlePfpUpload(event)">
            </div>

            <!-- CV Document -->
            <div style="flex: 1; min-width: 200px;">
                <label>CV / Resume (PDF)</label>
                <div style="margin-bottom: 10px; display: flex; align-items: center; gap: 15px;">
                    <span id="cvNameDisplay" style="font-weight: 600; color: var(--primary);">${cvName}</span>
                    <button class="btn-outline" style="color: #ef4444; border-color: #ef4444; padding: 6px 12px; display: ${user.profile.cv ? 'inline-block' : 'none'};" id="removeCvBtn" onclick="removeCv()">Remove</button>
                </div>
                <input type="file" id="cvInput" accept="application/pdf" onchange="handleCvUpload(event)">
            </div>
        </div>

        <!-- Links & Skills Section -->
        <div class="profile-section">
            <label>My Skills</label>
            <div style="margin-bottom: 15px;">${skillsHtml}</div>
            <div style="display:flex; gap:10px;">
                <input type="text" id="newSkill" placeholder="Add a skill">
                <button class="btn" style="width:auto" onclick="addSkill()">Add</button>
            </div>
            
            <label>LinkedIn URL</label>
            <input type="url" id="profLinkedin" value="${user.profile.links?.linkedin || ''}">
            
            <label>GitHub URL</label>
            <input type="url" id="profGithub" value="${user.profile.links?.github || ''}">
            
            <button class="btn auth-btn" onclick="saveProfile()">Save Profile</button>
        </div>
    `;
    renderContent(html);
}

// File Upload Handlers (Converts files to Base64 for JSON API)
function handlePfpUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        if(!user.profile.picture) user.profile.picture = {};
        user.profile.picture.data = e.target.result;
        user.profile.picture.name = file.name;
        
        document.getElementById('pfpPreview').src = e.target.result;
        document.getElementById('pfpPreview').style.display = 'block';
        document.getElementById('removePfpBtn').style.display = 'inline-block';
    };
    reader.readAsDataURL(file);
}

function removePfp() {
    user.profile.picture = null;
    document.getElementById('pfpPreview').src = '';
    document.getElementById('pfpPreview').style.display = 'none';
    document.getElementById('removePfpBtn').style.display = 'none';
    document.getElementById('pfpInput').value = '';
}

function handleCvUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        if(!user.profile.cv) user.profile.cv = {};
        user.profile.cv.data = e.target.result;
        user.profile.cv.name = file.name;
        
        document.getElementById('cvNameDisplay').innerText = file.name;
        document.getElementById('removeCvBtn').style.display = 'inline-block';
    };
    reader.readAsDataURL(file);
}

function removeCv() {
    user.profile.cv = null;
    document.getElementById('cvNameDisplay').innerText = 'No CV uploaded';
    document.getElementById('removeCvBtn').style.display = 'none';
    document.getElementById('cvInput').value = '';
}

// Existing Skill Handlers (case-insensitive duplicate check)
function addSkill() {
    const s = document.getElementById('newSkill').value.trim();
    const exists = currentProfileSkills.some(sk => sk.toLowerCase() === s.toLowerCase());
    if (s && !exists) {
        currentProfileSkills.push(s);
        renderProfileForm();
    }
}
function removeSkill(s) {
    currentProfileSkills = currentProfileSkills.filter(sk => sk !== s);
    renderProfileForm();
}

// Save Profile (catches failed saves, handles un-added input, syncs backend response)
async function saveProfile() {
    const pendingSkill = document.getElementById('newSkill')?.value.trim();
    if (pendingSkill && !currentProfileSkills.some(sk => sk.toLowerCase() === pendingSkill.toLowerCase())) {
        currentProfileSkills.push(pendingSkill);
    }

    user.profile.skills = currentProfileSkills;
    if (!user.profile.links) user.profile.links = {};
    user.profile.links.linkedin = document.getElementById('profLinkedin').value;
    user.profile.links.github = document.getElementById('profGithub').value;

    try {
        const res = await fetch(`${API_URL}/profile/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, profile_data: user.profile })
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            alert(err.detail || "Failed to save profile. Make sure the backend is running.");
            return;
        }

        const data = await res.json();
        if (data.profile) {
            user.profile = data.profile;
            currentProfileSkills = [...(data.profile.skills || [])];
        }
        localStorage.setItem('user', JSON.stringify(user));
        renderProfileForm();
        alert("Profile saved successfully!");
    } catch (err) {
        alert("Could not reach the server. Profile was NOT saved.");
    }
}


// ==========================================
// 5. COMPANY FEATURES
// ==========================================
async function loadCompanyDashboard() {
    renderContent("<h3>Loading Dashboard...</h3>");
    const res = await fetch(`${API_URL}/company/internships/${user.id}`);
    const data = await res.json();
    
    let html = `<h2>Company Dashboard</h2><div class="grid">`;
    if(data.internships.length === 0) html += `<p>You haven't posted any opportunities yet.</p>`;
    
    data.internships.forEach(i => {
        let closeBtn = i.status === 'Active' ? `<button class="btn btn-outline" style="color:var(--text); border-color:var(--primary); margin-top:10px" onclick="closeInternship(${i.id})">Close Application</button>` : '';
        html += `
            <div class="card" style="padding-bottom: 50px;">
                <h3>${i.title}</h3>
                <p>${i.work_type} • Deadline: ${i.deadline || 'None'}</p>
                <div class="status-badge status-${i.status}">${i.status === 'Active' ? 'On Going' : 'Completed'}</div>
                <div class="card-stat">${i.applicant_count} Applicant(s)</div>
                ${closeBtn}
            </div>
        `;
    });
    html += `</div>`;
    renderContent(html);
}

async function closeInternship(id) {
    if(confirm("Are you sure you want to close this application? No one else will be able to apply.")) {
        await fetch(`${API_URL}/company/internships/${id}/close`, {method: 'POST'});
        loadCompanyDashboard();
    }
}

function loadPostInternship() {
    compSkills = [];
    compQuestions = [];
    renderPostForm();
}

function renderPostForm() {
    let skillsHtml = compSkills.map(s => `<div class="skill-tag">${s} <span onclick="removeCompSkill('${s}')">x</span></div>`).join('');
    
    let questionsHtml = compQuestions.map((q, idx) => {
        let opts = '';
        if(q.type === 'radio' || q.type === 'checkbox') {
            opts = q.options.map((opt, oIdx) => `<div class="option-row">- ${opt} <button class="btn-outline" style="padding:2px 6px; color:red; border:none;" onclick="removeQOption(${idx}, ${oIdx})">x</button></div>`).join('');
            opts += `<div class="option-row"><input type="text" id="opt_${idx}" placeholder="New Option"><button class="btn" style="width:auto; padding:5px 10px;" onclick="addQOption(${idx})">Add</button></div>`;
        }
        return `
        <div class="question-block">
            <button class="remove-q-btn" onclick="removeQuestion(${idx})">x</button>
            <label>Question Title:</label>
            <input type="text" value="${q.title}" onchange="updateQTitle(${idx}, this.value)" placeholder="e.g. Why do you want this role?">
            <p style="font-size:0.8em; color:#64748b; margin:5px 0;">Type: ${q.type.toUpperCase()}</p>
            ${opts}
        </div>`;
    }).join('');

    let html = `
        <h2>Post a New Internship</h2>
        <div class="profile-section">
            <label>Internship Title</label>
            <input type="text" id="postTitle" placeholder="e.g. Senior Data Analyst">
            
            <label>Description</label>
            <textarea id="postDesc" rows="3" placeholder="Describe the role..."></textarea>
            
            <div style="display:flex; gap:20px;">
                <div style="flex:1;">
                    <label>Work Type</label>
                    <select id="postType">
                        <option value="On-site">On-site</option>
                        <option value="Remote">Remote</option>
                        <option value="Hybrid">Hybrid</option>
                    </select>
                </div>
                <div style="flex:1;">
                    <label>Deadline</label>
                    <input type="date" id="postDeadline">
                </div>
            </div>

            <label>Required Skills</label>
            <div style="margin-bottom: 10px;">${skillsHtml}</div>
            <div style="display:flex; gap:10px; align-items:center;">
                <input type="text" id="newCompSkill" placeholder="Add a required skill (e.g. Python)" style="width:200px;">
                <button class="btn" style="width:auto;" onclick="addCompSkill()">Add Skill</button>
            </div>
        </div>

        <div class="profile-section">
            <h3>Custom Application Questions</h3>
            <div id="qBuilder">${questionsHtml}</div>
            <div style="display:flex; gap:10px; margin-top:15px;">
                <button class="btn-outline" style="color:var(--text); border-color:var(--primary)" onclick="addQuestion('text')">+ Text Question</button>
                <button class="btn-outline" style="color:var(--text); border-color:var(--primary)" onclick="addQuestion('radio')">+ Radio (Single Choice)</button>
                <button class="btn-outline" style="color:var(--text); border-color:var(--primary)" onclick="addQuestion('checkbox')">+ Checkbox (Multiple Choice)</button>
            </div>
        </div>
        
        <button class="btn auth-btn" onclick="submitInternship()">Post Internship</button>
    `;
    renderContent(html);
}

function addCompSkill() {
    const s = document.getElementById('newCompSkill').value.trim();
    const exists = compSkills.some(skill => skill.toLowerCase() === s.toLowerCase());
    if (s && !exists) { compSkills.push(s); renderPostForm(); }
}
function removeCompSkill(s) { compSkills = compSkills.filter(skill => skill !== s); renderPostForm(); }
function addQuestion(type) { compQuestions.push({title: '', type: type, options: []}); renderPostForm(); }
function removeQuestion(idx) { compQuestions.splice(idx, 1); renderPostForm(); }
function updateQTitle(idx, val) { compQuestions[idx].title = val; }
function addQOption(idx) {
    const val = document.getElementById(`opt_${idx}`).value.trim();
    if(val) { compQuestions[idx].options.push(val); renderPostForm(); }
}
function removeQOption(qIdx, oIdx) { compQuestions[qIdx].options.splice(oIdx, 1); renderPostForm(); }

async function submitInternship() {
    const payload = {
        company_id: Number(user.id),
        company_name: user.name || "",
        title: document.getElementById('postTitle').value.trim(),
        description: document.getElementById('postDesc').value.trim(),
        required_skills: JSON.stringify(compSkills),
        deadline: document.getElementById('postDeadline').value || "",
        work_type: document.getElementById('postType').value,
        custom_questions: JSON.stringify(compQuestions)
    };

    if (!payload.title || compSkills.length === 0) {
        return alert("Title and at least one skill are required.");
    }

    try {
        const res = await fetch(`${API_URL}/company/internships`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            const msg = typeof err.detail === 'string'
                ? err.detail
                : JSON.stringify(err.detail || "Failed to post internship.");
            alert("Could not post internship: " + msg);
            return;
        }

        alert("Internship posted successfully!");
        loadCompanyDashboard();
    } catch (err) {
        alert("Could not reach the server. Internship was NOT posted.");
    }
}

async function loadViewApplicants() {
    renderContent("<h3>Loading...</h3>");
    const res = await fetch(`${API_URL}/company/internships/${user.id}`);
    const data = await res.json();
    
    let selectHtml = `<select id="internshipSelect" onchange="renderApplicants(this.value)" style="width:100%; padding:10px; margin-bottom:20px; font-size:1.1rem; border-radius:6px;">`;
    selectHtml += `<option value="">-- Select an Opportunity --</option>`;
    data.internships.forEach(i => { selectHtml += `<option value="${i.id}">${i.title} (${i.status === 'Active' ? 'On Going' : 'Completed'})</option>`; });
    selectHtml += `</select>`;

    renderContent(`<h2>View Applications</h2>${selectHtml}<div id="applicantList"></div>`);
}

async function renderApplicants(internshipId) {
    if(!internshipId) return document.getElementById('applicantList').innerHTML = '';
    
    document.getElementById('applicantList').innerHTML = "Loading applicants...";
    const res = await fetch(`${API_URL}/company/internships/${internshipId}/applicants`);
    const data = await res.json();
    
    let html = '';
    if(data.applicants.length === 0) html = "<p>No applicants yet.</p>";
    
    window.currentApplicants = data.applicants;

    data.applicants.forEach((app, idx) => {
        let actionBtns = app.app_status === 'Pending' ? `
            <button class="btn btn-success" style="padding:6px 12px; width:auto;" onclick="updateAppStatus(${app.app_id}, 'Accepted')">Accept</button>
            <button class="btn btn-danger" style="padding:6px 12px; width:auto;" onclick="updateAppStatus(${app.app_id}, 'Rejected')">Reject</button>
        ` : `<span style="font-weight:bold; color:#64748b;">${app.app_status}</span>`;

        // 1. Check for custom profile picture, otherwise call external API for initial avatar
        let pfpSrc = app.profile_data?.picture?.data || `https://ui-avatars.com/api/?name=${encodeURIComponent(app.student_name)}&background=random&color=fff`;

        // 2. Inject the image next to the applicant's name
        html += `
            <div class="applicant-card">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <img src="${pfpSrc}" alt="Profile" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary); cursor: pointer;" onclick="viewStudentProfile(${idx})">
                    
                    <div class="applicant-info">
                        <h4 onclick="viewStudentProfile(${idx})" style="margin: 0; margin-bottom: 3px;">${app.student_name}</h4>
                        <p style="color:#64748b; font-size:0.9rem;">Match: <strong style="color:green">${app.match_score}%</strong></p>
                    </div>
                </div>
                <div class="applicant-actions">${actionBtns}</div>
            </div>
        `;
    });
    document.getElementById('applicantList').innerHTML = html;
}

function viewStudentProfile(idx) {
    const app = window.currentApplicants[idx];
    document.getElementById('viewStudentName').innerText = app.student_name + "'s Profile";
    
    let p = app.profile_data || {};
    let skillsHtml = (p.skills || []).map(s => `<div class="skill-tag">${s}</div>`).join('');
    
    let cvHtml = "<p>No CV uploaded to profile.</p>";
    if(p.cv && p.cv.data) {
        cvHtml = `<a href="${p.cv.data}" download="${p.cv.name}" class="btn" style="display:inline-block; width:auto; text-decoration:none;">Download CV</a>`;
    }

    let answersHtml = '';
    if(app.custom_answers && Object.keys(app.custom_answers).length > 0) {
        answersHtml = `<h3>Application Answers</h3>`;
        for(const [q, a] of Object.entries(app.custom_answers)) {
            answersHtml += `<div style="margin-bottom:10px;"><strong>Q: ${q}</strong><br>A: ${Array.isArray(a) ? a.join(', ') : a}</div>`;
        }
    }

    let html = `
        <div style="margin-bottom: 20px;">
            <h3>Skills</h3>
            ${skillsHtml || 'No skills listed.'}
        </div>
        <div style="margin-bottom: 20px;">
            <h3>Contact / Links</h3>
            <p>Email: ${app.email}</p>
            ${p.links?.linkedin ? `<p><a href="${p.links.linkedin}" target="_blank">LinkedIn</a></p>` : ''}
            ${p.links?.github ? `<p><a href="${p.links.github}" target="_blank">GitHub</a></p>` : ''}
            ${p.links?.portfolio ? `<p><a href="${p.links.portfolio}" target="_blank">Portfolio</a></p>` : ''}
        </div>
        <div style="margin-bottom: 20px;">
            <h3>Resume</h3>
            ${cvHtml}
        </div>
        ${answersHtml}
    `;
    
    document.getElementById('viewStudentContent').innerHTML = html;
    document.getElementById('studentProfileModal').style.display = 'flex';
}

async function updateAppStatus(appId, status) {
    await fetch(`${API_URL}/applications/${appId}/status`, {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({status: status})
    });
    renderApplicants(document.getElementById('internshipSelect').value);
}

// ==========================================
// 6. AI INTERNSHIP MENTOR WIDGET
// ==========================================
function toggleMentorChat() {
    const popup = document.getElementById('mentorChatPopup');
    const iconOpen = document.getElementById('mentorIconOpen');
    const iconClose = document.getElementById('mentorIconClose');
    if (!popup) return;

    const isOpen = popup.classList.toggle('open');
    iconOpen.style.display = isOpen ? 'none' : 'block';
    iconClose.style.display = isOpen ? 'block' : 'none';

    if (isOpen) {
        document.getElementById('mentorInput')?.focus();
    }
}

function formatMentorText(text) {
    // Escape HTML first, then apply lightweight markdown formatting
    const escaped = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    return escaped
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br>");
}

function appendMentorMessage(text, sender, isTyping = false) {
    const container = document.getElementById('mentorMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `mentor-msg ${sender}${isTyping ? ' typing' : ''}`;
    msgDiv.innerHTML = sender === 'bot' ? formatMentorText(text) : text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
    return msgDiv;
}

async function sendMentorMessage(event) {
    event.preventDefault();

    const input = document.getElementById('mentorInput');
    const sendBtn = document.getElementById('mentorSendBtn');
    const prompt = input.value.trim();
    if (!prompt) return;

    appendMentorMessage(prompt, 'user');
    input.value = '';
    input.disabled = true;
    sendBtn.disabled = true;

    const typingBubble = appendMentorMessage('Thinking...', 'bot', true);

    try {
        const threadId = user ? `user_${user.id}` : 'guest_session';
        const studentSkills = user?.profile?.skills || [];

        const res = await fetch(`${API_URL}/chatbot/ask`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: prompt,
                thread_id: threadId,
                student_skills: studentSkills
            })
        });

        if (!res.ok) throw new Error('Failed to reach the AI Mentor.');

        const data = await res.json();
        typingBubble.remove();
        appendMentorMessage(data.response, 'bot');
    } catch (err) {
        typingBubble.remove();
        appendMentorMessage('Sorry, I ran into a connection issue. Please make sure the backend server is running and try again.', 'bot');
        console.error(err);
    } finally {
        input.disabled = false;
        sendBtn.disabled = false;
        input.focus();
    }
}

// ==========================================
// 7. UNIVERSITY DASHBOARD
// ==========================================
async function loadUniversityDashboard() {
    renderContent("<h3>Loading University Dashboard...</h3>");
    const res = await fetch(`${API_URL}/university/students/${user.id}`);
    const data = await res.json();

    if (!data.approved) {
        const msg = data.status === 'Rejected'
            ? 'Your university account request was rejected by the System Admin.'
            : 'Your university account is pending Admin approval. You will be able to view your students once approved.';
        renderContent(`
            <div class="card" style="max-width: 600px;">
                <h3>Access ${data.status}</h3>
                <p style="margin-top: 10px; color: #64748b;">${msg}</p>
            </div>
        `);
        return;
    }

    window.uniStudents = data.students;
    let html = `<h2>University Students (${data.domain})</h2>`;

    if (data.students.length === 0) {
        html += `<p style="margin-top: 15px;">No registered students found matching <strong>${data.domain}</strong>.</p>`;
        renderContent(html);
        return;
    }

    html += `<div style="margin-top: 20px;">`;
    data.students.forEach((student, idx) => {
        const pfpSrc = student.profile_data?.picture?.data || `https://ui-avatars.com/api/?name=${encodeURIComponent(student.name)}&background=random&color=fff`;
        const accepted = student.activities.filter(a => a.status === 'Accepted').length;
        const pending = student.activities.filter(a => a.status === 'Pending').length;
        const rejected = student.activities.filter(a => a.status === 'Rejected').length;

        html += `
            <div class="applicant-card" style="cursor: pointer;" onclick="viewUniStudentProfile(${idx})">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <img src="${pfpSrc}" alt="Profile" style="width: 50px; height: 50px; border-radius: 50%; object-fit: cover; border: 2px solid var(--primary);">
                    <div class="applicant-info">
                        <h4 style="margin: 0 0 4px 0;">${student.name}</h4>
                        <p style="color:#64748b; font-size:0.9rem;">${student.email}</p>
                    </div>
                </div>
                <div style="display: flex; gap: 10px; font-size: 0.85rem; font-weight: 700;">
                    <span style="color:#16a34a;">Accepted: ${accepted}</span>
                    <span style="color:#ca8a04;">Pending: ${pending}</span>
                    <span style="color:#dc2626;">Rejected: ${rejected}</span>
                </div>
            </div>
        `;
    });
    html += `</div>`;
    renderContent(html);
}

function viewUniStudentProfile(idx) {
    const student = window.uniStudents[idx];
    document.getElementById('viewStudentName').innerText = student.name + "'s Profile & Activity";

    const p = student.profile_data || {};
    const skillsHtml = (p.skills || []).map(s => `<div class="skill-tag">${s}</div>`).join('');

    let cvHtml = "<p>No CV uploaded.</p>";
    if (p.cv && p.cv.data) {
        cvHtml = `<a href="${p.cv.data}" download="${p.cv.name}" class="btn" style="display:inline-block; width:auto; text-decoration:none;">Download CV</a>`;
    }

    let activityHtml = "<p>No internship applications yet.</p>";
    if (student.activities && student.activities.length > 0) {
        activityHtml = student.activities.map(a => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #e2e8f0;">
                <div>
                    <strong>${a.title}</strong><br>
                    <span style="font-size:0.85rem; color:#64748b;">${a.company_name} • Match: ${a.match_score}%</span>
                </div>
                <span class="status-badge status-${a.status}" style="position:static;">${a.status}</span>
            </div>
        `).join('');
    }

    document.getElementById('viewStudentContent').innerHTML = `
        <div style="margin-bottom: 18px;">
            <h3>Skills</h3>
            ${skillsHtml || '<p>No skills listed.</p>'}
        </div>
        <div style="margin-bottom: 18px;">
            <h3>Contact & Links</h3>
            <p>Email: ${student.email}</p>
            ${p.links?.linkedin ? `<p><a href="${p.links.linkedin}" target="_blank">LinkedIn</a></p>` : ''}
            ${p.links?.github ? `<p><a href="${p.links.github}" target="_blank">GitHub</a></p>` : ''}
        </div>
        <div style="margin-bottom: 18px;">
            <h3>Resume</h3>
            ${cvHtml}
        </div>
        <div>
            <h3>Internship Activity</h3>
            ${activityHtml}
        </div>
    `;
    document.getElementById('studentProfileModal').style.display = 'flex';
}


// ==========================================
// 8. ADMIN DASHBOARD
// ==========================================
async function loadAdminUniversities() {
    renderContent("<h3>Loading Universities...</h3>");
    const res = await fetch(`${API_URL}/admin/universities`);
    const data = await res.json();

    let html = `<h2>University Approvals</h2><div style="margin-top: 20px;">`;
    if (data.universities.length === 0) {
        html += `<p>No universities registered yet.</p>`;
    }

    data.universities.forEach(uni => {
        const statusClass = uni.approval_status === 'Approved' ? 'Accepted' : (uni.approval_status === 'Rejected' ? 'Rejected' : 'Pending');
        html += `
            <div class="applicant-card">
                <div>
                    <h4 style="margin-bottom:4px;">${uni.name}</h4>
                    <p style="color:#64748b; font-size:0.9rem;">${uni.email}</p>
                </div>
                <div class="applicant-actions" style="align-items:center;">
                    <span class="status-badge status-${statusClass}" style="position:static;">${uni.approval_status}</span>
                    ${uni.approval_status !== 'Approved' ? `<button class="btn btn-success" style="padding:6px 12px; width:auto;" onclick="setUniversityStatus(${uni.id}, 'Approved')">Accept</button>` : ''}
                    ${uni.approval_status !== 'Rejected' ? `<button class="btn btn-danger" style="padding:6px 12px; width:auto;" onclick="setUniversityStatus(${uni.id}, 'Rejected')">Reject</button>` : ''}
                </div>
            </div>
        `;
    });

    html += `</div>`;
    renderContent(html);
}

async function setUniversityStatus(uniId, status) {
    await fetch(`${API_URL}/admin/universities/${uniId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
    });
    loadAdminUniversities();
}

async function loadAdminInternships() {
    renderContent("<h3>Loading Internships...</h3>");
    const res = await fetch(`${API_URL}/admin/internships`);
    const data = await res.json();

    let html = `<h2>Manage All Internships</h2><div class="grid">`;
    if (data.internships.length === 0) {
        html += `<p>No internships posted on the platform.</p>`;
    }

    data.internships.forEach(i => {
        html += `
            <div class="card">
                <h3>${i.title}</h3>
                <p><strong>${i.company_name}</strong></p>
                <p style="font-size:0.85rem; color:#64748b; margin-top:6px;">${i.work_type} • Applicants: ${i.applicant_count}</p>
                <div class="status-badge status-${i.status}">${i.status}</div>
                <div class="card-actions">
                    <button class="btn btn-danger" onclick="adminRemoveInternship(${i.id})">Remove Internship</button>
                </div>
            </div>
        `;
    });

    html += `</div>`;
    renderContent(html);
}

async function adminRemoveInternship(id) {
    if (!confirm("Are you sure you want to permanently remove this internship?")) return;
    await fetch(`${API_URL}/admin/internships/${id}`, { method: 'DELETE' });
    loadAdminInternships();
}
