/**
 * Job Board Core Logic
 * Handles Routing, State Management, Role Authentication & Form Submissions
 */

// Initial Seed Data
const initialJobs = [
    {
        id: "job-1",
        title: "Frontend Developer (React)",
        company: "InnovateTech Labs",
        location: "Noida, India (Hybrid)",
        type: "Full-time",
        salary: "₹7,00,000 - ₹12,00,000 / yr",
        description: "We are seeking an experienced Frontend Developer skilled in React.js, TypeScript, and CSS architecture to build responsive, accessible web interfaces.",
        postedDate: "2026-08-25"
    },
    {
        id: "job-2",
        title: "Full Stack Engineer",
        company: "NextGen Cloud Systems",
        location: "Bengaluru, India / Remote",
        type: "Remote",
        salary: "₹12,00,000 - ₹18,00,000 / yr",
        description: "Looking for an engineer adept at Node.js, Express, and modern frontend tools. Experience with cloud pipelines and microservices is a plus.",
        postedDate: "2026-08-28"
    },
    {
        id: "job-3",
        title: "Junior Web Developer",
        company: "Apex Digital Solutions",
        location: "Gurugram, India",
        type: "Internship",
        salary: "₹25,000 / month",
        description: "Great entry point for fresh graduates proficient in HTML5, CSS3, JavaScript, and basic database operations.",
        postedDate: "2026-08-29"
    }
];

// Persistent State Handlers
function getJobs() {
    const jobs = localStorage.getItem("cp_jobs");
    if (!jobs) {
        localStorage.setItem("cp_jobs", JSON.stringify(initialJobs));
        return initialJobs;
    }
    return JSON.parse(jobs);
}

function saveJobs(jobs) {
    localStorage.setItem("cp_jobs", JSON.stringify(jobs));
}

function getApplications() {
    return JSON.parse(localStorage.getItem("cp_applications")) || [];
}

function saveApplications(apps) {
    localStorage.setItem("cp_applications", JSON.stringify(apps));
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem("cp_current_user")) || null;
}

function setCurrentUser(user) {
    if (user) {
        localStorage.setItem("cp_current_user", JSON.stringify(user));
    } else {
        localStorage.removeItem("cp_current_user");
    }
}

// Global Auth State Helper
let isRegisterMode = false;

// 1. Navigation / Routing System
function navigate(viewName, param = null) {
    const views = document.querySelectorAll(".view");
    views.forEach(view => view.classList.add("hidden"));

    const currentUser = getCurrentUser();

    // Guard: Prevent Non-Admins from accessing Admin Dashboard
    if (viewName === "admin-dashboard" && (!currentUser || currentUser.role !== "admin")) {
        showToast("Access Denied: Admin / Site Owner privileges required.");
        navigate("home");
        return;
    }

    // Guard: Prevent Non-Logged users from Candidate Dashboard
    if (viewName === "candidate-dashboard" && (!currentUser || currentUser.role !== "candidate")) {
        showToast("Please log in as a candidate to view your dashboard.");
        openModal("auth-modal");
        return;
    }

    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) {
        targetView.classList.remove("hidden");
        window.scrollTo(0, 0);
    }

    // View initialization hooks
    if (viewName === "home") renderHomeJobs();
    if (viewName === "jobs") renderAllJobs();
    if (viewName === "job-detail") renderJobDetail(param);
    if (viewName === "candidate-dashboard") renderCandidateDashboard();
    if (viewName === "admin-dashboard") renderAdminDashboard();
}

// 2. Auth & Role Management
function updateNavAuthUI() {
    const currentUser = getCurrentUser();
    const authBtnContainer = document.getElementById("auth-buttons");
    const adminNavLink = document.getElementById("nav-admin");
    const candidateNavLink = document.getElementById("nav-candidate");

    if (currentUser) {
        authBtnContainer.innerHTML = `
            <span style="font-size:0.9rem; margin-right:10px;">Hi, <b>${currentUser.email.split('@')[0]}</b> (${currentUser.role})</span>
            <button class="btn btn-secondary btn-sm" onclick="handleLogout()">Logout</button>
        `;

        if (currentUser.role === "admin") {
            adminNavLink.classList.remove("hidden");
            candidateNavLink.classList.add("hidden");
        } else {
            adminNavLink.classList.add("hidden");
            candidateNavLink.classList.remove("hidden");
        }
    } else {
        authBtnContainer.innerHTML = `
            <button class="btn btn-primary btn-sm" onclick="openModal('auth-modal')">Login / Sign Up</button>
        `;
        adminNavLink.classList.add("hidden");
        candidateNavLink.classList.add("hidden");
    }
}

function toggleAuthMode() {
    isRegisterMode = !isRegisterMode;
    document.getElementById("auth-modal-title").innerText = isRegisterMode ? "Create an Account" : "Sign In";
    document.getElementById("auth-submit-btn").innerText = isRegisterMode ? "Register" : "Login";
    document.getElementById("auth-switch-msg").innerText = isRegisterMode ? "Already have an account?" : "Don't have an account?";
    document.getElementById("auth-switch-link").innerText = isRegisterMode ? "Login" : "Register";
}

function handleAuthSubmit(e) {
    e.preventDefault();
    const email = document.getElementById("auth-email").value.trim();
    const role = document.getElementById("auth-role").value;

    const user = { email, role };
    setCurrentUser(user);
    closeModal("auth-modal");
    updateNavAuthUI();
    showToast(`Logged in successfully as ${role.toUpperCase()}`);

    if (role === "admin") {
        navigate("admin-dashboard");
    } else {
        navigate("jobs");
    }
}

function handleLogout() {
    setCurrentUser(null);
    updateNavAuthUI();
    showToast("Logged out successfully");
    navigate("home");
}

// 3. Render Helpers
function renderHomeJobs() {
    const jobs = getJobs().slice(0, 3);
    const container = document.getElementById("featured-job-list");
    container.innerHTML = jobs.map(job => createJobCardHTML(job)).join("");
}

function renderAllJobs(filteredList = null) {
    const jobs = filteredList || getJobs();
    const container = document.getElementById("all-jobs-list");
    if (jobs.length === 0) {
        container.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: var(--secondary);">No jobs found matching your criteria.</p>`;
        return;
    }
    container.innerHTML = jobs.map(job => createJobCardHTML(job)).join("");
}

function createJobCardHTML(job) {
    return `
        <div class="job-card">
            <div>
                <div class="job-card-header">
                    <h3>${job.title}</h3>
                    <p class="company-name"><i class="fa-regular fa-building"></i> ${job.company}</p>
                </div>
                <div class="job-tags">
                    <span class="tag"><i class="fa-solid fa-location-dot"></i> ${job.location}</span>
                    <span class="tag"><i class="fa-regular fa-clock"></i> ${job.type}</span>
                    <span class="tag"><i class="fa-solid fa-money-bill-wave"></i> ${job.salary}</span>
                </div>
            </div>
            <button class="btn btn-primary full-width" onclick="navigate('job-detail', '${job.id}')">View Details</button>
        </div>
    `;
}

function renderJobDetail(jobId) {
    const job = getJobs().find(j => j.id === jobId);
    const container = document.getElementById("job-detail-container");
    if (!job) {
        container.innerHTML = "<p>Job not found.</p>";
        return;
    }

    container.innerHTML = `
        <h1>${job.title}</h1>
        <h3>${job.company}</h3>
        <div class="job-detail-meta">
            <span><i class="fa-solid fa-location-dot"></i> ${job.location}</span>
            <span><i class="fa-solid fa-briefcase"></i> ${job.type}</span>
            <span><i class="fa-solid fa-wallet"></i> ${job.salary}</span>
            <span><i class="fa-regular fa-calendar"></i> Posted: ${job.postedDate}</span>
        </div>
        <div class="job-detail-body">
            <h4>Description & Responsibilities</h4>
            <p>${job.description}</p>
        </div>
        <div style="margin-top: 2rem;">
            <button class="btn btn-primary" onclick="openApplyModal('${job.id}', '${job.title}')">Apply For This Position</button>
        </div>
    `;
}

// 4. Job Search & Filtering
function handleHomeSearch() {
    const query = document.getElementById("home-search-input").value.toLowerCase();
    navigate("jobs");
    document.getElementById("job-search-input").value = query;
    filterJobs();
}

function filterJobs() {
    const searchVal = document.getElementById("job-search-input").value.toLowerCase();
    const typeVal = document.getElementById("job-type-filter").value;

    const filtered = getJobs().filter(job => {
        const matchesQuery = job.title.toLowerCase().includes(searchVal) || 
                             job.company.toLowerCase().includes(searchVal) ||
                             job.location.toLowerCase().includes(searchVal);
        const matchesType = typeVal === "" || job.type === typeVal;
        return matchesQuery && matchesType;
    });

    renderAllJobs(filtered);
}

// 5. Job Application Logic (Candidate)
function openApplyModal(jobId, jobTitle) {
    const currentUser = getCurrentUser();
    if (!currentUser) {
        showToast("Please login first to submit an application.");
        openModal("auth-modal");
        return;
    }
    if (currentUser.role === "admin") {
        showToast("Admin accounts cannot apply for jobs.");
        return;
    }

    document.getElementById("apply-job-id").value = jobId;
    document.getElementById("apply-job-title").innerText = jobTitle;
    document.getElementById("apply-email").value = currentUser.email;
    openModal("apply-modal");
}

function handleJobApplication(e) {
    e.preventDefault();
    const jobId = document.getElementById("apply-job-id").value;
    const name = document.getElementById("apply-name").value;
    const email = document.getElementById("apply-email").value;
    const coverLetter = document.getElementById("apply-cover").value;
    const resumeFileInput = document.getElementById("apply-resume");
    const resumeFileName = resumeFileInput.files[0] ? resumeFileInput.files[0].name : "resume.pdf";

    const job = getJobs().find(j => j.id === jobId);

    const newApplication = {
        id: "app-" + Date.now(),
        jobId,
        jobTitle: job ? job.title : "N/A",
        company: job ? job.company : "N/A",
        candidateName: name,
        candidateEmail: email,
        coverLetter,
        resumeFileName,
        date: new Date().toISOString().split('T')[0],
        status: "Applied"
    };

    const apps = getApplications();
    apps.push(newApplication);
    saveApplications(apps);

    closeModal("apply-modal");
    document.getElementById("job-application-form").reset();
    showToast(`Email Notification Sent: Application submitted for ${newApplication.jobTitle}!`);
    navigate("candidate-dashboard");
}

// 6. Dashboards Rendering
function renderCandidateDashboard() {
    const currentUser = getCurrentUser();
    const apps = getApplications().filter(a => a.candidateEmail === currentUser.email);
    const tbody = document.getElementById("candidate-applications-list");

    if (apps.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;">No applications submitted yet.</td></tr>`;
        return;
    }

    tbody.innerHTML = apps.map(app => `
        <tr>
            <td><b>${app.jobTitle}</b></td>
            <td>${app.company}</td>
            <td>${app.date}</td>
            <td><i class="fa-regular fa-file-lines"></i> ${app.resumeFileName}</td>
            <td><span class="tag" style="background:#dcfce7; color:#15803d;">${app.status}</span></td>
        </tr>
    `).join("");
}

function renderAdminDashboard() {
    const jobs = getJobs();
    const apps = getApplications();

    // Render Admin's Active Jobs
    const jobsTbody = document.getElementById("admin-job-listings");
    jobsTbody.innerHTML = jobs.map(job => `
        <tr>
            <td><b>${job.title}</b></td>
            <td>${job.company}</td>
            <td>${job.type}</td>
            <td>
                <button class="btn btn-danger btn-sm" onclick="deleteJob('${job.id}')"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join("");

    // Render Candidate Submissions
    const appsTbody = document.getElementById("admin-applications-list");
    if (apps.length === 0) {
        appsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center;">No candidates applied yet.</td></tr>`;
        return;
    }

    appsTbody.innerHTML = apps.map(app => `
        <tr>
            <td><b>${app.candidateName}</b></td>
            <td>${app.jobTitle}</td>
            <td>${app.candidateEmail}</td>
            <td><i class="fa-regular fa-file-pdf"></i> ${app.resumeFileName}</td>
        </tr>
    `).join("");
}

function handleCreateJob(e) {
    e.preventDefault();
    const title = document.getElementById("post-title").value;
    const company = document.getElementById("post-company").value;
    const location = document.getElementById("post-location").value;
    const type = document.getElementById("post-type").value;
    const salary = document.getElementById("post-salary").value;
    const description = document.getElementById("post-description").value;

    const newJob = {
        id: "job-" + Date.now(),
        title,
        company,
        location,
        type,
        salary,
        description,
        postedDate: new Date().toISOString().split('T')[0]
    };

    const jobs = getJobs();
    jobs.unshift(newJob);
    saveJobs(jobs);

    closeModal("post-job-modal");
    document.getElementById("post-job-form").reset();
    showToast("Job posting published successfully!");
    renderAdminDashboard();
}

function deleteJob(jobId) {
    if (confirm("Are you sure you want to remove this job posting?")) {
        const jobs = getJobs().filter(j => j.id !== jobId);
        saveJobs(jobs);
        renderAdminDashboard();
        showToast("Job posting deleted.");
    }
}

// 7. Modals & Notifications
function openModal(modalId) {
    document.getElementById(modalId).classList.remove("hidden");
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add("hidden");
}

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.innerText = message;
    toast.classList.remove("hidden");
    setTimeout(() => {
        toast.classList.add("hidden");
    }, 3500);
}

// 8. Bootstrap App
window.addEventListener("DOMContentLoaded", () => {
    updateNavAuthUI();
    navigate("home");
});