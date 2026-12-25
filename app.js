(() => {
  "use strict";

  const STORAGE_KEY = "student_portal_records_v1";
  const DRAFT_KEY = "student_portal_draft_v1";

  const SEED_RECORDS = [
    {
      refId: "REG-2026-1001",
      studentId: "STU-2026-001",
      fullName: "Alice Johnson",
      email: "alice@university.edu",
      phone: "+91 9876543210",
      dob: "2004-05-14",
      gender: "Female",
      department: "CS",
      course: "B.Tech Computer Science",
      semester: "6",
      gpa: "9.1",
      skills: ["Web Development", "Machine Learning"],
      postalCode: "560001",
      city: "Bengaluru",
      state: "Karnataka",
      bio: "Focused on distributed systems and accessible web apps.",
      submittedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      refId: "REG-2026-1002",
      studentId: "STU-2026-002",
      fullName: "Rohan Verma",
      email: "rohan.v@university.edu",
      phone: "+91 9123456789",
      dob: "2003-11-22",
      gender: "Male",
      department: "PHY",
      course: "B.Sc Physics",
      semester: "7",
      gpa: "8.4",
      skills: ["Quantum Physics", "Mathematical Modeling"],
      postalCode: "110001",
      city: "New Delhi",
      state: "Delhi",
      bio: "Interested in NLP and scalable ML pipelines.",
      submittedAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  const COURSES_BY_DEPT = {
    CHEM: ["B.Sc Chemistry", "M.Sc Organic Chemistry", "M.Sc Analytical Chemistry"],
    PHY: ["B.Sc Physics", "M.Sc Applied Physics", "M.Sc Astrophysics"],
    MATH: ["B.Sc Mathematics", "M.Sc Pure Mathematics", "M.Sc Applied Mathematics"],
    BIO: ["B.Sc Biology", "M.Sc Biotechnology", "M.Sc Microbiology"],
    CS: ["B.Tech Computer Science", "B.Sc Computer Science", "MCA"],
  };

  const DEPT_LABELS = {
    CHEM: "Chemistry",
    PHY: "Physics",
    MATH: "Math",
    BIO: "Biology",
    CS: "Computer Science",
  };

  const POSTAL_LOOKUP = {
    "560001": { city: "Bengaluru", state: "Karnataka" },
    "110001": { city: "New Delhi", state: "Delhi" },
    "400001": { city: "Mumbai", state: "Maharashtra" },
    "700001": { city: "Kolkata", state: "West Bengal" },
    "600001": { city: "Chennai", state: "Tamil Nadu" },
    "500001": { city: "Hyderabad", state: "Telangana" },
    "751001": { city: "Bhubaneswar", state: "Odisha" },
    "752081": { city: "Odagaon, Nayagarh", state: "Odisha" },
  };

  // DOM References
  const form = document.getElementById("studentForm");
  const apiModeSelect = document.getElementById("apiModeSelect");
  const liveUrlBar = document.getElementById("liveUrlBar");
  const liveApiUrl = document.getElementById("liveApiUrl");
  const pingBtn = document.getElementById("pingBtn");
  const backendStatus = document.getElementById("backendStatus");
  const backendStatusText = document.getElementById("backendStatusText");
  const draftStatus = document.getElementById("draftStatus");
  const progressFill = document.getElementById("progressFill");
  const progressText = document.getElementById("progressText");
  const formBanner = document.getElementById("formBanner");
  const submitBtn = document.getElementById("submitBtn");
  const fillDemoBtn = document.getElementById("fillDemoBtn");
  const resetBtn = document.getElementById("resetBtn");
  const logList = document.getElementById("logList");
  const clearLogBtn = document.getElementById("clearLogBtn");
  const recordsList = document.getElementById("recordsList");
  const recordCount = document.getElementById("recordCount");
  const refreshRecordsBtn = document.getElementById("refreshRecordsBtn");
  const toastContainer = document.getElementById("toastContainer");
  const successModal = document.getElementById("successModal");
  const modalIcon = document.getElementById("modalIcon");
  const modalTitle = document.getElementById("modalTitle");
  const modalSubtitle = document.getElementById("modalSubtitle");
  const modalReceipt = document.getElementById("modalReceipt");
  const printModalBtn = document.getElementById("printModalBtn");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const mobileTabs = document.getElementById("mobileTabs");
  const workspace = document.getElementById("workspace");
  const mobileRecordCount = document.getElementById("mobileRecordCount");
  let shouldResetOnClose = false;

  // Form inputs
  const inputs = {
    studentId: document.getElementById("studentId"),
    fullName: document.getElementById("fullName"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    dob: document.getElementById("dob"),
    gender: document.getElementById("gender"),
    department: document.getElementById("department"),
    course: document.getElementById("course"),
    semester: document.getElementById("semester"),
    gpa: document.getElementById("gpa"),
    postalCode: document.getElementById("postalCode"),
    city: document.getElementById("city"),
    state: document.getElementById("state"),
    bio: document.getElementById("bio"),
  };

  const gpaValue = document.getElementById("gpaValue");
  const bioCount = document.getElementById("bioCount");
  const skillsChips = document.getElementById("skillsChips");

  // Track validation state
  const validity = {
    studentId: false,
    fullName: false,
    email: false,
    phone: false,
    dob: false,
    department: false,
    course: false,
    semester: false,
  };

  const selectedSkills = new Set();

  // Helpers
  const delay = (ms) => new Promise((res) => setTimeout(res, ms));
  const randomLatency = (min = 180, max = 520) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  function debounce(fn, wait = 450) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  function loadRecordsFromStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Fallback to seed data
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_RECORDS));
    return [...SEED_RECORDS];
  }

  function saveRecordsToStore(records) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  }

  function showToast(message, type = "info") {
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  function setBanner(message, type = "info") {
    if (!message) {
      formBanner.className = "response-banner hidden";
      formBanner.textContent = "";
      return;
    }
    formBanner.className = `response-banner ${type}`;
    formBanner.textContent = message;
  }

  function setBackendIndicator(online, label) {
    backendStatus.classList.toggle("online", online);
    backendStatus.classList.toggle("offline", !online);
    backendStatusText.textContent = label;
  }

  function appendLog({ method, path, status, duration, payload }) {
    const empty = logList.querySelector(".log-empty");
    if (empty) empty.remove();

    const statusClass = status >= 500 || status === 0 ? "err" : status >= 400 ? "warn" : "ok";
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.innerHTML = `
      <div class="log-meta">
        <span class="method ${method}">${method}</span>
        <span>${path}</span>
        <span class="log-time">${duration}ms</span>
        <span class="status-pill ${statusClass}">${status === 0 ? "NETWORK ERR" : status}</span>
      </div>
      <pre class="log-body">${escapeHtml(JSON.stringify(payload, null, 2))}</pre>
    `;
    logList.prepend(entry);

    // Keep log tidy
    while (logList.children.length > 25) {
      logList.lastElementChild.remove();
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[ch]);
  }

  function setFieldState(name, state, message) {
    const wrapper = form.querySelector(`.field[data-field="${name}"]`);
    if (!wrapper) return;
    const spinner = wrapper.querySelector(".field-spinner");
    const feedback = document.getElementById(`${name}Feedback`);

    wrapper.classList.remove("is-valid", "is-invalid", "is-checking");
    if (spinner) spinner.classList.add("hidden");

    if (state === "checking") {
      wrapper.classList.add("is-checking");
      if (spinner) spinner.classList.remove("hidden");
    } else if (state === "valid") {
      wrapper.classList.add("is-valid");
    } else if (state === "invalid") {
      wrapper.classList.add("is-invalid");
    }

    if (feedback && message !== undefined) {
      feedback.textContent = message;
    }

    if (Object.prototype.hasOwnProperty.call(validity, name)) {
      validity[name] = state === "valid";
      updateProgress();
    }
  }

  function updateProgress() {
    const keys = Object.keys(validity);
    const validCount = keys.filter((k) => validity[k]).length;
    const pct = Math.round((validCount / keys.length) * 100);
    progressFill.style.width = `${pct}%`;
    progressText.textContent = `${pct}% complete`;
  }

  function collectFormData() {
    return {
      studentId: inputs.studentId.value.trim().toUpperCase(),
      fullName: inputs.fullName.value.trim(),
      email: inputs.email.value.trim().toLowerCase(),
      phone: inputs.phone.value.trim(),
      dob: inputs.dob.value,
      gender: inputs.gender.value,
      department: inputs.department.value,
      course: inputs.course.value,
      semester: inputs.semester.value,
      gpa: inputs.gpa.value,
      skills: [...selectedSkills],
      postalCode: inputs.postalCode.value.trim(),
      city: inputs.city.value.trim(),
      state: inputs.state.value.trim(),
      bio: inputs.bio.value.trim(),
    };
  }

  // Unified Backend Client (Mock built-in OR Live fetch REST API)
  async function apiRequest(method, path, body = null) {
    const started = performance.now();
    const isMock = apiModeSelect.value === "mock";

    if (!isMock) {
      const base = liveApiUrl.value.trim().replace(/\/+$/, "");
      try {
        const res = await fetch(`${base}${path}`, {
          method,
          headers: body ? { "Content-Type": "application/json" } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        });
        const data = await res.json().catch(() => ({ message: res.statusText }));
        const duration = Math.round(performance.now() - started);
        appendLog({ method, path, status: res.status, duration, payload: data });
        setBackendIndicator(true, "Live API Connected");
        return { ok: res.ok, status: res.status, data };
      } catch (err) {
        const duration = Math.round(performance.now() - started);
        const data = { error: "Could not reach live backend", detail: err.message };
        appendLog({ method, path, status: 0, duration, payload: data });
        setBackendIndicator(false, "Live API Unreachable");
        return { ok: false, status: 0, data };
      }
    }

    // Simulated Mock Backend
    await delay(randomLatency());
    const result = handleMockRoute(method, path, body);
    const duration = Math.round(performance.now() - started);
    appendLog({ method, path, status: result.status, duration, payload: result.data });
    setBackendIndicator(true, "Backend Connected");
    return result;
  }

  function handleMockRoute(method, path, body) {
    const [route, queryStr] = path.split("?");
    const params = new URLSearchParams(queryStr || "");
    const records = loadRecordsFromStore();

    if (method === "GET" && route === "/health") {
      return { ok: true, status: 200, data: { status: "ok", mode: "simulated", totalStudents: records.length } };
    }

    if (method === "GET" && route === "/check-id") {
      const id = (params.get("id") || "").toUpperCase();
      const exists = records.some((r) => r.studentId.toUpperCase() === id);
      if (exists) {
        return { ok: false, status: 409, data: { available: false, message: `Student ID ${id} is already registered.` } };
      }
      return { ok: true, status: 200, data: { available: true, message: `Student ID ${id} is available.` } };
    }

    if (method === "GET" && route === "/check-email") {
      const email = (params.get("email") || "").toLowerCase();
      const exists = records.some((r) => r.email.toLowerCase() === email);
      if (exists) {
        return { ok: false, status: 409, data: { available: false, message: "This email is already in use." } };
      }
      return { ok: true, status: 200, data: { available: true, message: "Email is available." } };
    }

    if (method === "GET" && route === "/courses") {
      const dept = params.get("department") || "";
      const courses = COURSES_BY_DEPT[dept] || [];
      return { ok: true, status: 200, data: { department: dept, courses } };
    }

    if (method === "GET" && route === "/postal") {
      const code = params.get("code") || "";
      const match = POSTAL_LOOKUP[code];
      if (!match) {
        return { ok: false, status: 404, data: { found: false, message: "Postal code not in demo directory." } };
      }
      return { ok: true, status: 200, data: { found: true, code, ...match } };
    }

    if (method === "PUT" && route === "/draft") {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(body));
      return { ok: true, status: 200, data: { saved: true, updatedAt: new Date().toLocaleTimeString() } };
    }

    if (method === "GET" && route === "/students") {
      return { ok: true, status: 200, data: { count: records.length, students: records } };
    }

    if (method === "GET" && route.startsWith("/students/")) {
      const refId = decodeURIComponent(route.replace("/students/", ""));
      const found = records.find((r) => r.refId === refId);
      if (!found) {
        return { ok: false, status: 404, data: { error: `Student record ${refId} not found.` } };
      }
      return { ok: true, status: 200, data: { record: found } };
    }

    if (method === "POST" && route === "/students") {
      const errors = {};
      if (!/^STU-\d{4}-\d{3,}$/.test(body.studentId || "")) {
        errors.studentId = "Invalid format (expected STU-YYYY-NNN).";
      } else if (records.some((r) => r.studentId.toUpperCase() === body.studentId.toUpperCase())) {
        errors.studentId = "Student ID already exists on server.";
      }

      if (!body.fullName || body.fullName.length < 3) {
        errors.fullName = "Full name must be at least 3 characters.";
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email || "")) {
        errors.email = "Invalid email address.";
      } else if (records.some((r) => r.email.toLowerCase() === body.email.toLowerCase())) {
        errors.email = "Email is already registered on server.";
      }

      if (!body.department || !body.course) {
        errors.course = "Department and course are required.";
      }

      if (Object.keys(errors).length > 0) {
        return { ok: false, status: 422, data: { error: "Server validation failed", fields: errors } };
      }

      const newRecord = {
        ...body,
        refId: `REG-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        submittedAt: new Date().toISOString(),
      };
      const updated = [newRecord, ...records];
      saveRecordsToStore(updated);
      localStorage.removeItem(DRAFT_KEY);
      return { ok: true, status: 201, data: { message: "Student registered successfully.", record: newRecord } };
    }

    if (method === "DELETE" && route.startsWith("/students/")) {
      const refId = decodeURIComponent(route.replace("/students/", ""));
      const filtered = records.filter((r) => r.refId !== refId);
      saveRecordsToStore(filtered);
      return { ok: true, status: 200, data: { deleted: refId, remaining: filtered.length } };
    }

    return { ok: false, status: 404, data: { error: `Unknown endpoint: ${route}` } };
  }

  // Real-time Field Validators
  const checkStudentIdRemote = debounce(async (val) => {
    setFieldState("studentId", "checking", "Checking availability with backend...");
    const res = await apiRequest("GET", `/check-id?id=${encodeURIComponent(val)}`);
    if (inputs.studentId.value.trim().toUpperCase() !== val) return;

    if (res.ok && res.data.available) {
      setFieldState("studentId", "valid", `✓ ${res.data.message}`);
    } else {
      setFieldState("studentId", "invalid", res.data.message || "Student ID unavailable.");
    }
  }, 450);

  const checkEmailRemote = debounce(async (val) => {
    setFieldState("email", "checking", "Verifying email on backend...");
    const res = await apiRequest("GET", `/check-email?email=${encodeURIComponent(val)}`);
    if (inputs.email.value.trim().toLowerCase() !== val) return;

    if (res.ok && res.data.available) {
      setFieldState("email", "valid", `✓ ${res.data.message}`);
    } else {
      setFieldState("email", "invalid", res.data.message || "Email unavailable.");
    }
  }, 500);

  const lookupPostalRemote = debounce(async (code) => {
    setFieldState("postalCode", "checking", "Looking up city & state...");
    const res = await apiRequest("GET", `/postal?code=${encodeURIComponent(code)}`);
    if (inputs.postalCode.value.trim() !== code) return;

    if (res.ok && res.data.found) {
      inputs.city.value = res.data.city;
      inputs.state.value = res.data.state;
      setFieldState("postalCode", "valid", `✓ Found: ${res.data.city}, ${res.data.state}`);
      scheduleDraftSave();
    } else {
      setFieldState("postalCode", "invalid", res.data.message || "Postal code not found (fill manually).");
    }
  }, 450);

  const scheduleDraftSave = debounce(async () => {
    const data = collectFormData();
    const hasContent = data.studentId || data.fullName || data.email || data.department;
    if (!hasContent) return;

    draftStatus.textContent = "Saving draft to backend...";
    const res = await apiRequest("PUT", "/draft", data);
    if (res.ok) {
      draftStatus.textContent = `Draft auto-saved at ${res.data.updatedAt || new Date().toLocaleTimeString()}`;
    } else {
      draftStatus.textContent = "Draft auto-save failed (check backend status).";
    }
  }, 1100);

  function validateFullName() {
    const val = inputs.fullName.value.trim();
    if (val.length < 3 || !val.includes(" ")) {
      setFieldState("fullName", "invalid", "Please enter both first and last name.");
      return false;
    }
    setFieldState("fullName", "valid", "Looks good!");
    return true;
  }

  function validatePhone() {
    const digits = inputs.phone.value.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setFieldState("phone", "invalid", "Enter a valid 10–15 digit phone number.");
      return false;
    }
    setFieldState("phone", "valid", `Valid number (${digits.length} digits).`);
    return true;
  }

  function validateDob() {
    const val = inputs.dob.value;
    if (!val) {
      setFieldState("dob", "invalid", "Date of birth is required.");
      return false;
    }
    const dob = new Date(val);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;

    if (age < 16 || age > 100) {
      setFieldState("dob", "invalid", `Age must be between 16 and 100 (calculated: ${age}).`);
      return false;
    }
    setFieldState("dob", "valid", `Eligible age: ${age} years old.`);
    return true;
  }

  async function loadCoursesForDepartment(dept, preselect = "") {
    inputs.course.innerHTML = `<option value="">Loading courses...</option>`;
    inputs.course.disabled = true;

    if (!dept) {
      setFieldState("department", "invalid", "Please select a department.");
      setFieldState("course", "invalid", "Select a department first.");
      inputs.course.innerHTML = `<option value="">Select a department first</option>`;
      return;
    }

    setFieldState("department", "valid", "Department selected.");
    setFieldState("course", "checking", "Fetching courses from backend...");

    const res = await apiRequest("GET", `/courses?department=${encodeURIComponent(dept)}`);
    if (!res.ok || !Array.isArray(res.data.courses)) {
      inputs.course.innerHTML = `<option value="">Failed to load courses</option>`;
      setFieldState("course", "invalid", "Could not fetch courses from backend.");
      return;
    }

    inputs.course.innerHTML =
      `<option value="">— Select Program —</option>` +
      res.data.courses.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    inputs.course.disabled = false;

    if (preselect && res.data.courses.includes(preselect)) {
      inputs.course.value = preselect;
      setFieldState("course", "valid", "Course selected.");
    } else {
      setFieldState("course", "", `${res.data.courses.length} programs loaded from backend.`);
      validity.course = false;
      updateProgress();
    }
  }

  // Event Listeners
  inputs.studentId.addEventListener("input", () => {
    const val = inputs.studentId.value.trim().toUpperCase();
    if (!val) {
      setFieldState("studentId", "", "Format: STU-YYYY-NNN");
      return;
    }
    if (!/^STU-\d{4}-\d{3,}$/.test(val)) {
      setFieldState("studentId", "invalid", "Expected format: STU-YYYY-NNN (e.g. STU-2026-105)");
      return;
    }
    checkStudentIdRemote(val);
    scheduleDraftSave();
  });

  inputs.fullName.addEventListener("input", () => {
    validateFullName();
    scheduleDraftSave();
  });

  inputs.email.addEventListener("input", () => {
    const val = inputs.email.value.trim().toLowerCase();
    if (!val) {
      setFieldState("email", "", "Checked in real time for duplicates");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      setFieldState("email", "invalid", "Enter a valid email address.");
      return;
    }
    checkEmailRemote(val);
    scheduleDraftSave();
  });

  inputs.phone.addEventListener("input", () => {
    validatePhone();
    scheduleDraftSave();
  });

  inputs.dob.addEventListener("change", () => {
    validateDob();
    scheduleDraftSave();
  });

  inputs.department.addEventListener("change", () => {
    loadCoursesForDepartment(inputs.department.value);
    scheduleDraftSave();
  });

  inputs.course.addEventListener("change", () => {
    if (inputs.course.value) {
      setFieldState("course", "valid", "Program confirmed.");
    } else {
      setFieldState("course", "invalid", "Please choose a program.");
    }
    scheduleDraftSave();
  });

  inputs.semester.addEventListener("change", () => {
    if (inputs.semester.value) {
      setFieldState("semester", "valid", `Enrolled in Semester ${inputs.semester.value}.`);
    } else {
      setFieldState("semester", "invalid", "Please select a semester.");
    }
    scheduleDraftSave();
  });

  inputs.gpa.addEventListener("input", () => {
    const val = parseFloat(inputs.gpa.value);
    gpaValue.textContent = val.toFixed(1);
    const fb = document.getElementById("gpaFeedback");
    if (val >= 8.5) fb.textContent = "Standing: Dean's Honor List";
    else if (val >= 6.5) fb.textContent = "Standing: Good Academic Standing";
    else fb.textContent = "Standing: Academic Advising Recommended";
    scheduleDraftSave();
  });

  inputs.postalCode.addEventListener("input", () => {
    const val = inputs.postalCode.value.replace(/\D/g, "").slice(0, 6);
    inputs.postalCode.value = val;
    if (val.length === 6) {
      lookupPostalRemote(val);
    } else {
      setFieldState("postalCode", "", "Try 560001, 110001, or 400001");
    }
  });

  inputs.bio.addEventListener("input", () => {
    bioCount.textContent = `(${inputs.bio.value.length} / 200)`;
    scheduleDraftSave();
  });

  skillsChips.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    const skill = btn.dataset.skill;
    if (selectedSkills.has(skill)) {
      selectedSkills.delete(skill);
      btn.classList.remove("selected");
    } else {
      selectedSkills.add(skill);
      btn.classList.add("selected");
    }
    scheduleDraftSave();
  });

  // Backend Mode Switch
  apiModeSelect.addEventListener("change", () => {
    const isLive = apiModeSelect.value === "live";
    liveUrlBar.classList.toggle("hidden", !isLive);
    if (isLive) {
      setBackendIndicator(false, "Live API (Untested)");
      showToast("Switched to Live REST API mode. Click Ping Backend to verify.", "info");
    } else {
      setBackendIndicator(true, "Backend Connected");
      showToast("Switched to built-in Simulated API mode.", "success");
      fetchAndRenderRecords();
    }
  });

  pingBtn.addEventListener("click", async () => {
    const res = await apiRequest("GET", "/health");
    if (res.ok) {
      showToast("Live backend responded successfully!", "success");
      fetchAndRenderRecords();
    } else {
      showToast("Unable to reach live backend URL.", "error");
    }
  });

  // Records Rendering
  async function fetchAndRenderRecords() {
    const res = await apiRequest("GET", "/students");
    if (!res.ok) {
      recordsList.innerHTML = `<div class="muted small">Could not load records from backend.</div>`;
      return;
    }

    const list = res.data.students || [];
    recordCount.textContent = list.length;
    if (mobileRecordCount) mobileRecordCount.textContent = list.length;

    if (list.length === 0) {
      recordsList.innerHTML = `<div class="muted small">No students registered yet.</div>`;
      return;
    }

    recordsList.innerHTML = list
      .map(
        (rec) => `
      <div class="record-item">
        <div>
          <strong>${escapeHtml(rec.fullName)} (${escapeHtml(rec.studentId)})</strong>
          <div class="record-sub">${escapeHtml(rec.email)} • Sem ${escapeHtml(rec.semester)} • GPA ${escapeHtml(rec.gpa)}</div>
          <span class="record-tag">${escapeHtml(rec.course)}</span>
        </div>
        <div class="record-actions">
          <button type="button" class="btn btn-view-ghost" data-view-id="${escapeHtml(rec.refId)}">View</button>
          <button type="button" class="btn btn-danger-ghost" data-delete-id="${escapeHtml(rec.refId)}">Delete</button>
        </div>
      </div>
    `
      )
      .join("");
  }

  function calculateAge(dobStr) {
    if (!dobStr) return null;
    const dob = new Date(dobStr);
    if (Number.isNaN(dob.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  }

  function openStudentDetailsModal(rec, { isNewRegistration = false } = {}) {
    shouldResetOnClose = isNewRegistration;
    modalIcon.textContent = isNewRegistration ? "✓" : "🎓";
    modalIcon.classList.toggle("info", !isNewRegistration);
    modalTitle.textContent = isNewRegistration ? "Registration Confirmed" : "Registered Student Profile";
    modalSubtitle.textContent = isNewRegistration
      ? "The backend stored this student record. Review the full details below."
      : `Full record retrieved from backend for ${rec.studentId}.`;
    closeModalBtn.textContent = isNewRegistration ? "Register Another Student" : "Close";

    const deptName = DEPT_LABELS[rec.department] || rec.department || "—";
    const age = calculateAge(rec.dob);
    const dobDisplay = rec.dob ? `${rec.dob}${age !== null ? ` (${age} yrs)` : ""}` : "—";
    const submittedDisplay = rec.submittedAt ? new Date(rec.submittedAt).toLocaleString() : "—";
    const skillsHtml =
      Array.isArray(rec.skills) && rec.skills.length > 0
        ? `<div class="receipt-skills">${rec.skills.map((s) => `<span class="receipt-skill-tag">${escapeHtml(s)}</span>`).join("")}</div>`
        : `<strong>None selected</strong>`;

    modalReceipt.innerHTML = `
      <div class="receipt-section-title">Registration Info</div>
      <div class="receipt-row"><span>Reference ID</span><strong>${escapeHtml(rec.refId || "—")}</strong></div>
      <div class="receipt-row"><span>Student ID</span><strong>${escapeHtml(rec.studentId || "—")}</strong></div>
      <div class="receipt-row"><span>Registered On</span><strong>${escapeHtml(submittedDisplay)}</strong></div>

      <div class="receipt-section-title">Personal Details</div>
      <div class="receipt-row"><span>Full Name</span><strong>${escapeHtml(rec.fullName || "—")}</strong></div>
      <div class="receipt-row"><span>Email</span><strong>${escapeHtml(rec.email || "—")}</strong></div>
      <div class="receipt-row"><span>Phone</span><strong>${escapeHtml(rec.phone || "—")}</strong></div>
      <div class="receipt-row"><span>Date of Birth</span><strong>${escapeHtml(dobDisplay)}</strong></div>
      <div class="receipt-row"><span>Gender</span><strong>${escapeHtml(rec.gender || "Prefer not to say")}</strong></div>

      <div class="receipt-section-title">Academic Information</div>
      <div class="receipt-row"><span>Department</span><strong>${escapeHtml(deptName)}</strong></div>
      <div class="receipt-row"><span>Program / Course</span><strong>${escapeHtml(rec.course || "—")}</strong></div>
      <div class="receipt-row"><span>Current Semester</span><strong>${rec.semester ? `Semester ${escapeHtml(rec.semester)}` : "—"}</strong></div>
      <div class="receipt-row"><span>GPA / CGPA</span><strong>${rec.gpa !== undefined && rec.gpa !== "" ? `${escapeHtml(rec.gpa)} / 10.0` : "—"}</strong></div>
      <div class="receipt-row"><span>Interests / Skills</span><div class="receipt-val">${skillsHtml}</div></div>

      <div class="receipt-section-title">Address &amp; Notes</div>
      <div class="receipt-row"><span>City / State</span><strong>${escapeHtml([rec.city, rec.state].filter(Boolean).join(", ") || "—")}</strong></div>
      <div class="receipt-row"><span>Postal Code</span><strong>${escapeHtml(rec.postalCode || "—")}</strong></div>
      ${
        rec.bio
          ? `<div class="receipt-section-title">Statement / Notes</div><p class="receipt-notes">${escapeHtml(rec.bio)}</p>`
          : `<div class="receipt-row"><span>Statement / Notes</span><strong>—</strong></div>`
      }
    `;

    successModal.classList.remove("hidden");
  }

  recordsList.addEventListener("click", async (e) => {
    const viewBtn = e.target.closest("[data-view-id]");
    if (viewBtn) {
      const refId = viewBtn.dataset.viewId;
      viewBtn.disabled = true;
      viewBtn.textContent = "...";
      const res = await apiRequest("GET", `/students/${encodeURIComponent(refId)}`);
      viewBtn.disabled = false;
      viewBtn.textContent = "View";
      if (res.ok && res.data.record) {
        openStudentDetailsModal(res.data.record, { isNewRegistration: false });
      } else {
        showToast(res.data.error || "Could not load student details.", "error");
      }
      return;
    }

    const delBtn = e.target.closest("[data-delete-id]");
    if (!delBtn) return;
    const refId = delBtn.dataset.deleteId;
    delBtn.disabled = true;
    delBtn.textContent = "...";
    const res = await apiRequest("DELETE", `/students/${encodeURIComponent(refId)}`);
    if (res.ok) {
      showToast(`Deleted record ${refId}.`, "info");
      fetchAndRenderRecords();
    } else {
      showToast("Delete request failed.", "error");
      delBtn.disabled = false;
      delBtn.textContent = "Delete";
    }
  });

  refreshRecordsBtn.addEventListener("click", fetchAndRenderRecords);

  clearLogBtn.addEventListener("click", () => {
    logList.innerHTML = `<div class="log-empty">Log cleared. Interact with the form to capture new requests.</div>`;
  });

  // Mobile/Tablet Tab Navigation
  if (mobileTabs && workspace) {
    mobileTabs.addEventListener("click", (e) => {
      const btn = e.target.closest(".mobile-tab");
      if (!btn) return;
      const tab = btn.dataset.tab;
      workspace.dataset.activeTab = tab;
      mobileTabs.querySelectorAll(".mobile-tab").forEach((t) => {
        t.classList.toggle("active", t === btn);
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // Fill Sample Data
  fillDemoBtn.addEventListener("click", async () => {
    inputs.studentId.value = "STU-2026-012";
    inputs.fullName.value = "Akash Pattanayak";
    inputs.email.value = "akash2025@university.edu";
    inputs.phone.value = "+91 8926267332";
    inputs.dob.value = "2005-03-19";
    inputs.gender.value = "Male";
    inputs.department.value = "CHEM";
    inputs.semester.value = "3";
    inputs.gpa.value = "8.8";
    gpaValue.textContent = "8.8";
    inputs.postalCode.value = "752081";
    inputs.city.value = "Odagaon, Nayagarh";
    inputs.state.value = "Odisha";
    inputs.bio.value = "Scientist or researcher – Research in chemistry and related fields.";
    bioCount.textContent = `(${inputs.bio.value.length} / 200)`;

    selectedSkills.clear();
    const demoSkills = ["Lab Research", "Analytical Chemistry"];
    skillsChips.querySelectorAll(".chip").forEach((chip) => {
      const isSelected = demoSkills.includes(chip.dataset.skill);
      chip.classList.toggle("selected", isSelected);
      if (isSelected) selectedSkills.add(chip.dataset.skill);
    });

    validateFullName();
    validatePhone();
    validateDob();
    setFieldState("semester", "valid", "Enrolled in Semester 3.");
    document.getElementById("gpaFeedback").textContent = "Standing: Dean's Honor List";

    await Promise.all([
      checkStudentIdRemote(inputs.studentId.value),
      checkEmailRemote(inputs.email.value),
      loadCoursesForDepartment("CHEM", "B.Sc Chemistry"),
      lookupPostalRemote("752081"),
    ]);

    showToast("Sample data filled & validated with backend!", "info");
  });

  // Reset Form
  function resetFormUI() {
    form.reset();
    selectedSkills.clear();
    skillsChips.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected"));
    inputs.course.innerHTML = `<option value="">Select a department first</option>`;
    inputs.course.disabled = true;
    gpaValue.textContent = "8.0";
    bioCount.textContent = "(0 / 200)";
    setBanner("");

    Object.keys(validity).forEach((k) => {
      validity[k] = false;
      setFieldState(k, "");
    });
    setFieldState("postalCode", "", "Try 560001, 110001, or 400001");
    document.getElementById("gpaFeedback").textContent = "Standing: Good Academic Standing";
    updateProgress();
  }

  resetBtn.addEventListener("click", () => {
    resetFormUI();
    localStorage.removeItem(DRAFT_KEY);
    draftStatus.textContent = "Form reset • Auto-save ready.";
    showToast("Form cleared.", "info");
  });

  // Form Submission
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setBanner("");

    // Quick local sanity checks before hitting backend
    const localOk =
      validateFullName() &
      validatePhone() &
      validateDob();

    if (!inputs.department.value) setFieldState("department", "invalid", "Please select a department.");
    if (!inputs.course.value) setFieldState("course", "invalid", "Please select a program.");
    if (!inputs.semester.value) setFieldState("semester", "invalid", "Please select a semester.");

    if (!localOk || !validity.studentId || !validity.email || !inputs.department.value || !inputs.course.value || !inputs.semester.value) {
      setBanner("Please resolve the highlighted fields before submitting.", "error");
      showToast("Form has incomplete or invalid fields.", "error");
      return;
    }

    // Loading state
    submitBtn.disabled = true;
    submitBtn.querySelector(".btn-label").textContent = "Submitting to Backend...";
    submitBtn.querySelector(".btn-spinner").classList.remove("hidden");

    const payload = collectFormData();
    const res = await apiRequest("POST", "/students", payload);

    submitBtn.disabled = false;
    submitBtn.querySelector(".btn-label").textContent = "Submit Student Record";
    submitBtn.querySelector(".btn-spinner").classList.add("hidden");

    if (!res.ok) {
      const serverFields = res.data.fields || {};
      Object.entries(serverFields).forEach(([field, msg]) => {
        setFieldState(field, "invalid", msg);
      });
      setBanner(res.data.error || "Submission rejected by backend.", "error");
      showToast("Backend rejected submission.", "error");
      return;
    }

    const rec = res.data.record || payload;
    openStudentDetailsModal(rec, { isNewRegistration: true });
    showToast(`Student ${rec.studentId} registered!`, "success");
    fetchAndRenderRecords();
  });

  printModalBtn.addEventListener("click", () => {
    window.print();
  });

  closeModalBtn.addEventListener("click", () => {
    successModal.classList.add("hidden");
    if (shouldResetOnClose) {
      resetFormUI();
      shouldResetOnClose = false;
    }
  });

  // Initialize: auto-use Live REST API if /api/health responds (e.g., Node server),
  // otherwise stay on Simulated API (works cleanly on GitHub Pages / file://).
  (async function initPortal() {
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      try {
        const probe = await fetch(`${window.location.origin}/api/health`);
        if (probe.ok) {
          apiModeSelect.value = "live";
          liveApiUrl.value = `${window.location.origin}/api`;
          liveUrlBar.classList.remove("hidden");
          setBackendIndicator(true, "Live API Connected");
        }
      } catch {
        // Static host (e.g., GitHub Pages) — stay on Simulated API
      }
    }
    fetchAndRenderRecords();
  })();
})();
