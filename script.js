 // =====================================
// JOBTRACK - APPLICATION TRACKER
// =====================================

const $ = (id) => document.getElementById(id);

// Load saved applications
let applications = [];

try {
    applications = JSON.parse(
        localStorage.getItem("jobTrackData")
    ) || [];
} catch (error) {
    applications = [];
}

// Save applications
function saveData() {
    localStorage.setItem(
        "jobTrackData",
        JSON.stringify(applications)
    );
}

// Generate ID
function generateId() {
    return Date.now().toString() +
        Math.random().toString(36).slice(2, 7);
}

// Today's date
function getToday() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Display date
function showDate() {
    $("todayDate").textContent = new Date().toLocaleDateString(
        "en-IN",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );
}

// Safe HTML text
function safe(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Format date
function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value + "T00:00:00");

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// Company initials
function initials(name) {
    const words = name.trim().split(/\s+/);

    if (words.length === 1) {
        return words[0].slice(0, 2).toUpperCase();
    }

    return (words[0][0] + words[1][0]).toUpperCase();
}

// Company cell
function companyCell(name) {
    return `
        <div class="company-cell">
            <div class="company-logo">${safe(initials(name))}</div>
            <span class="company-name">${safe(name)}</span>
        </div>
    `;
}

// Status badge
function statusBadge(status) {
    return `
        <span class="status status-${safe(status)}">
            ${safe(status)}
        </span>
    `;
}

// =====================================
// DASHBOARD
// =====================================

function updateDashboard() {
    const total = applications.length;

    const applied = applications.filter(
        app => app.status === "Applied"
    ).length;

    const interview = applications.filter(
        app => app.status === "Interview"
    ).length;

    const offer = applications.filter(
        app => app.status === "Offer"
    ).length;

    const rejected = applications.filter(
        app => app.status === "Rejected"
    ).length;

    $("totalCount").textContent = total;
    $("appliedCount").textContent = applied;
    $("interviewCount").textContent = interview;
    $("offerCount").textContent = offer;

    $("legendApplied").textContent = applied;
    $("legendInterview").textContent = interview;
    $("legendOffer").textContent = offer;
    $("legendRejected").textContent = rejected;

    const successRate = total
        ? Math.round((offer / total) * 100)
        : 0;

    $("successRate").textContent = successRate + "%";

    const offerDegrees = total ? (offer / total) * 360 : 0;
    const interviewDegrees = total ? (interview / total) * 360 : 0;
    const appliedDegrees = total ? (applied / total) * 360 : 0;
    const rejectedDegrees = total ? (rejected / total) * 360 : 0;

    const first = offerDegrees;
    const second = first + interviewDegrees;
    const third = second + appliedDegrees;
    const fourth = third + rejectedDegrees;

    $("donut").style.background = total
        ? `conic-gradient(
            var(--green) 0deg ${first}deg,
            var(--orange) ${first}deg ${second}deg,
            var(--blue) ${second}deg ${third}deg,
            var(--red) ${third}deg ${fourth}deg
        )`
        : "#eeeeF4";

    renderRecent();
}

// =====================================
// RECENT APPLICATIONS
// =====================================

function renderRecent() {
    const recent = [...applications]
        .sort((a, b) => b.dateApplied.localeCompare(a.dateApplied))
        .slice(0, 5);

    const table = $("recentTable");

    if (!recent.length) {
        table.innerHTML = `
            <tr>
                <td colspan="4" class="empty-row">
                    No applications yet. Add your first application!
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = recent.map(app => `
        <tr>
            <td>${companyCell(app.company)}</td>
            <td>${safe(app.position)}</td>
            <td>${formatDate(app.dateApplied)}</td>
            <td>${statusBadge(app.status)}</td>
        </tr>
    `).join("");
}

// =====================================
// ALL APPLICATIONS
// =====================================

function renderApplications() {
    const search = $("searchInput").value.toLowerCase().trim();
    const filter = $("statusFilter").value;

    const filtered = applications.filter(app => {
        const matchesSearch =
            app.company.toLowerCase().includes(search) ||
            app.position.toLowerCase().includes(search) ||
            (app.location || "").toLowerCase().includes(search);

        const matchesStatus =
            filter === "All" || app.status === filter;

        return matchesSearch && matchesStatus;
    });

    const table = $("applicationTable");
    const empty = $("emptyState");

    if (!filtered.length) {
        table.innerHTML = "";
        empty.classList.remove("hidden");
        return;
    }

    empty.classList.add("hidden");

    filtered.sort((a, b) =>
        b.dateApplied.localeCompare(a.dateApplied)
    );

    table.innerHTML = filtered.map(app => `
        <tr>
            <td>${companyCell(app.company)}</td>
            <td>${safe(app.position)}</td>
            <td>${safe(app.location || "-")}</td>
            <td>${formatDate(app.dateApplied)}</td>
            <td>${statusBadge(app.status)}</td>
            <td>
                <div class="actions">
                    <button
                        class="action-btn"
                        data-action="edit"
                        data-id="${safe(app.id)}"
                        title="Edit">
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button
                        class="action-btn delete"
                        data-action="delete"
                        data-id="${safe(app.id)}"
                        title="Delete">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join("");
}

// =====================================
// MODAL
// =====================================

function openModal(app = null) {
    $("applicationForm").reset();
    $("editId").value = "";
    $("dateApplied").value = getToday();

    if (app) {
        $("modalTitle").textContent = "Edit Application";
        $("saveBtn").textContent = "Update Application";

        $("editId").value = app.id;
        $("company").value = app.company;
        $("position").value = app.position;
        $("location").value = app.location || "";
        $("salary").value = app.salary || "";
        $("dateApplied").value = app.dateApplied;
        $("status").value = app.status;
        $("notes").value = app.notes || "";
    } else {
        $("modalTitle").textContent = "Add New Application";
        $("saveBtn").textContent = "Save Application";
    }

    $("modalOverlay").classList.remove("hidden");
    document.body.style.overflow = "hidden";
}

function closeModal() {
    $("modalOverlay").classList.add("hidden");
    document.body.style.overflow = "";
    $("applicationForm").reset();
}

// =====================================
// SAVE APPLICATION
// =====================================

$("applicationForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const id = $("editId").value;

    const data = {
        company: $("company").value.trim(),
        position: $("position").value.trim(),
        location: $("location").value.trim(),
        salary: $("salary").value.trim(),
        dateApplied: $("dateApplied").value,
        status: $("status").value,
        notes: $("notes").value.trim()
    };

    if (!data.company || !data.position || !data.dateApplied) {
        alert("Please fill all required fields.");
        return;
    }

    if (id) {
        applications = applications.map(app =>
            app.id === id
                ? { ...app, ...data }
                : app
        );
    } else {
        applications.push({
            id: generateId(),
            ...data
        });
    }

    saveData();
    updateDashboard();
    renderApplications();
    closeModal();
});

// =====================================
// EDIT APPLICATION
// =====================================

function editApplication(id) {
    const app = applications.find(item => item.id === id);

    if (app) {
        openModal(app);
    }
}

// =====================================
// DELETE APPLICATION
// =====================================

function deleteApplication(id) {
    const app = applications.find(item => item.id === id);

    if (!app) return;

    const confirmed = confirm(
        `Do you want to delete ${app.company}?`
    );

    if (!confirmed) return;

    applications = applications.filter(
        item => item.id !== id
    );

    saveData();
    updateDashboard();
    renderApplications();
}

// =====================================
// TABLE BUTTON EVENTS
// =====================================

$("applicationTable").addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "edit") {
        editApplication(id);
    }

    if (action === "delete") {
        deleteApplication(id);
    }
});

// =====================================
// SEARCH AND FILTER
// =====================================

$("searchInput").addEventListener("input", renderApplications);

$("statusFilter").addEventListener("change", renderApplications);

$("topSearch").addEventListener("input", function() {
    $("searchInput").value = this.value;
    renderApplications();
});

// =====================================
// BUTTONS
// =====================================

$("addBtn").addEventListener("click", () => openModal());
$("addBtn2").addEventListener("click", () => openModal());
$("emptyAddBtn").addEventListener("click", () => openModal());

$("closeModal").addEventListener("click", closeModal);
$("cancelModal").addEventListener("click", closeModal);

$("modalOverlay").addEventListener("click", function(event) {
    if (event.target === this) {
        closeModal();
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeModal();
    }
});

// =====================================
// SIDEBAR
// =====================================

$("menuToggle").addEventListener("click", function() {
    $("sidebar").classList.toggle("open");
});

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function() {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");
        $("sidebar").classList.remove("open");
    });
});

// =====================================
// START APPLICATION
// =====================================

function init() {
    showDate();
    updateDashboard();
    renderApplications();
}

init();