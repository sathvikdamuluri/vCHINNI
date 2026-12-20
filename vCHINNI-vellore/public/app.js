import {
  hasRememberedLogin,
  saveRememberedLogin,
  readRememberedLogin,
  forgetRememberedLogin,
} from "./remember.js";

const app = document.querySelector("#app");
let savedOnDevice = false;
const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const demo = {
  attendance: [
    {
      code: "BCSE202L",
      title: "Data Structures",
      type: "Theory",
      attended: 32,
      total: 36,
      faculty: "Sample faculty",
      slot: "A1",
    },
    {
      code: "BMAT202L",
      title: "Probability & Statistics",
      type: "Theory",
      attended: 27,
      total: 32,
      slot: "B1",
    },
    {
      code: "BCSE204L",
      title: "Operating Systems",
      type: "Theory",
      attended: 24,
      total: 32,
      slot: "C1",
    },
    {
      code: "BCSE205L",
      title: "Computer Networks",
      type: "Theory",
      attended: 29,
      total: 32,
      slot: "D1",
    },
    {
      code: "BCSE202P",
      title: "Data Structures Lab",
      type: "Lab",
      attended: 18,
      total: 20,
      slot: "L9+L10",
    },
    {
      code: "BSTS102P",
      title: "Soft Skills",
      type: "Soft Skill",
      attended: 17,
      total: 24,
      slot: "E1",
    },
  ],
  credits: { cgpa: 8.76, earned: 92, required: 160 },
  timetable: {
    courses: [],
    days: {
      Monday: [
        {
          time: "08:00",
          title: "Data Structures",
          venue: "SJT 401",
          slot: "A1",
          code: "BCSE202L",
        },
        {
          time: "09:50",
          title: "Computer Networks",
          venue: "PRP 214",
          slot: "D1",
          code: "BCSE205L",
        },
        {
          time: "14:00",
          title: "Data Structures Lab",
          venue: "SJT 308",
          slot: "L9+L10",
          code: "BCSE202P",
        },
      ],
      Tuesday: [
        {
          time: "08:00",
          title: "Probability & Statistics",
          venue: "PRP 210",
          slot: "B1",
          code: "BMAT202L",
        },
        {
          time: "10:45",
          title: "Operating Systems",
          venue: "SJT 404",
          slot: "C1",
          code: "BCSE204L",
        },
      ],
      Wednesday: [
        {
          time: "08:00",
          title: "Operating Systems",
          venue: "SJT 404",
          slot: "C1",
          code: "BCSE204L",
        },
        {
          time: "08:55",
          title: "Data Structures",
          venue: "SJT 401",
          slot: "A1",
          code: "BCSE202L",
        },
      ],
      Thursday: [
        {
          time: "08:00",
          title: "Computer Networks",
          venue: "PRP 214",
          slot: "D1",
          code: "BCSE205L",
        },
        {
          time: "08:55",
          title: "Probability & Statistics",
          venue: "PRP 210",
          slot: "B1",
          code: "BMAT202L",
        },
      ],
      Friday: [
        {
          time: "08:00",
          title: "Soft Skills",
          venue: "MB 304",
          slot: "E1",
          code: "BSTS102P",
        },
      ],
      Saturday: [],
      Sunday: [],
    },
  },
  marks: [
    {
      title: "Data Structures",
      code: "BCSE202L",
      type: "Theory",
      assessments: [
        { title: "CAT 1", score: 42, max: 50, weighted: 12.6, weight: 15 },
        { title: "CAT 2", score: 45, max: 50, weighted: 13.5, weight: 15 },
        {
          title: "Digital Assignment 1",
          score: 9,
          max: 10,
          weighted: 9,
          weight: 10,
        },
      ],
    },
    {
      title: "Probability & Statistics",
      code: "BMAT202L",
      type: "Theory",
      assessments: [
        { title: "CAT 1", score: 38, max: 50, weighted: 11.4, weight: 15 },
        { title: "CAT 2", score: 40, max: 50, weighted: 12, weight: 15 },
      ],
    },
    {
      title: "Operating Systems",
      code: "BCSE204L",
      type: "Theory",
      assessments: [
        { title: "CAT 1", score: 32, max: 50, weighted: 9.6, weight: 15 },
        { title: "CAT 2", score: 39, max: 50, weighted: 11.7, weight: 15 },
      ],
    },
  ],
  exams: [
    {
      title: "Data Structures",
      code: "BCSE202L",
      type: "FAT",
      date: "08-Jan-2027",
      time: "09:00 – 12:00",
      venue: "SJT 401",
      seat: "23",
    },
    {
      title: "Probability & Statistics",
      code: "BMAT202L",
      type: "FAT",
      date: "11-Jan-2027",
      time: "14:00 – 17:00",
      venue: "PRP 214",
      seat: "18",
    },
  ],
  errors: {},
};
const demoSemesters = [
  { id: "demo-fall", label: "Fall 2026–27" },
  { id: "demo-winter", label: "Winter 2025–26" },
  { id: "demo-early", label: "Fall 2025–26" },
];
const demoAcademicHistory = new Map([
  [
    "demo-winter",
    {
      credits: demo.credits,
      marks: [
        {
          code: "BCSE102L",
          title: "Object Oriented Programming",
          type: "Theory",
          assessments: [
            { title: "CAT 1", score: 44, max: 50, weighted: 13.2, weight: 15 },
            { title: "CAT 2", score: 42, max: 50, weighted: 12.6, weight: 15 },
          ],
        },
        {
          code: "BMAT101L",
          title: "Calculus",
          type: "Theory",
          assessments: [
            { title: "CAT 1", score: 40, max: 50, weighted: 12, weight: 15 },
            { title: "CAT 2", score: 45, max: 50, weighted: 13.5, weight: 15 },
          ],
        },
      ],
      exams: [
        {
          code: "BCSE102L",
          title: "Object Oriented Programming",
          type: "FAT",
          date: "05-May-2026",
          time: "09:00 – 12:00",
          venue: "SJT 204",
          seat: "14",
        },
      ],
    },
  ],
  [
    "demo-early",
    {
      credits: demo.credits,
      marks: [
        {
          code: "BCSE101E",
          title: "Computer Programming",
          type: "Theory",
          assessments: [
            { title: "CAT 1", score: 38, max: 50, weighted: 11.4, weight: 15 },
            { title: "CAT 2", score: 46, max: 50, weighted: 13.8, weight: 15 },
          ],
        },
        {
          code: "BPHY101L",
          title: "Engineering Physics",
          type: "Theory",
          assessments: [
            { title: "CAT 1", score: 41, max: 50, weighted: 12.3, weight: 15 },
            { title: "CAT 2", score: 39, max: 50, weighted: 11.7, weight: 15 },
          ],
        },
      ],
      exams: [
        {
          code: "BCSE101E",
          title: "Computer Programming",
          type: "FAT",
          date: "10-Dec-2025",
          time: "09:00 – 12:00",
          venue: "PRP 103",
          seat: "32",
        },
      ],
    },
  ],
]);
const demoAttendanceHistory = new Map([
  [
    "demo-winter",
    {
      attendance: [
        {
          code: "BCSE102L",
          title: "Object Oriented Programming",
          type: "Theory",
          attended: 38,
          total: 44,
        },
        {
          code: "BMAT101L",
          title: "Calculus",
          type: "Theory",
          attended: 31,
          total: 40,
        },
        {
          code: "BCSE102P",
          title: "Programming Lab",
          type: "Lab",
          attended: 17,
          total: 20,
        },
      ],
    },
  ],
  [
    "demo-early",
    {
      attendance: [
        {
          code: "BCSE101E",
          title: "Computer Programming",
          type: "Theory",
          attended: 34,
          total: 40,
        },
        {
          code: "BPHY101L",
          title: "Engineering Physics",
          type: "Theory",
          attended: 27,
          total: 40,
        },
      ],
    },
  ],
]);
const demoProfile = {
  student: {
    name: "Demo Student",
    registration: "24DEM0001",
    programme: "B.Tech",
    branch: "Computer Science and Engineering",
    school: "School of Computer Science and Engineering",
    email: "demo.student@example.com",
    batch: "2024",
    hostelStatus: "Hosteller",
    hostelBlock: "Sample Hostel — A Block",
    room: "101",
    mess: "Vegetarian",
  },
  proctor: {
    name: "Sample Faculty",
    designation: "Associate Professor",
    school: "School of Computer Science and Engineering",
    cabin: "SJT 210",
    email: "sample.faculty@example.com",
    phone: "—",
  },
  errors: {},
};
const demoSections = {
  academics: demoAcademicHistory,
  attendance: demoAttendanceHistory,
};
const sectionKeys = {
  academics: ["marks", "credits", "exams"],
  attendance: ["attendance"],
};
function newSectionSelection() {
  return {
    semester: "",
    results: new Map(),
    loading: false,
    error: "",
    request: 0,
  };
}
function newSectionSelections() {
  return {
    academics: newSectionSelection(),
    attendance: newSectionSelection(),
  };
}
function newProfileState() {
  return { data: null, loading: false, error: "", request: 0 };
}
for (const classes of Object.values(demo.timetable.days)) {
  for (const item of classes) {
    const [hours, minutes] = item.time.split(":").map(Number);
    const isLab = item.slot.startsWith("L");
    const end = hours * 60 + minutes + (isLab ? 100 : 50);
    item.startTime = item.time;
    item.endTime =
      String(Math.floor(end / 60)).padStart(2, "0") +
      ":" +
      String(end % 60).padStart(2, "0");
    item.kind = isLab ? "lab" : "theory";
    item.time = item.startTime + "–" + item.endTime;
  }
}
let state = {
  mode: "landing",
  view: "Home",
  data: {},
  username: "",
  day: days[(new Date().getDay() + 6) % 7],
  timetableView: "Day",
  filter: "All",
  attendanceTab: "Overview",
  academicTab: "Marks",
  planned: {},
  semester: "",
  semesters: [],
  semesterViews: newSectionSelections(),
  profile: newProfileState(),
  busy: false,
  error: "",
  shown: false,
};
const nav = [
  ["Home", "⌂"],
  ["Timetable", "▦"],
  ["Attendance", "◉"],
  ["Academics", "▤"],
  ["Menu", "☰"],
];
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const display = (value) => (value == null ? "—" : esc(value));
const percent = (c) => (c.total > 0 ? (100 * c.attended) / c.total : null);
const pct = (n) =>
  n == null || !Number.isFinite(n) ? "—" : n.toFixed(1) + "%";
const allowance = (c) =>
  c.total > 0 ? Math.floor(c.attended / 0.75 - c.total + 1e-9) : null;
const status = (c) =>
  allowance(c) == null
    ? "Unknown"
    : allowance(c) < 0
      ? "At risk"
      : allowance(c) < 4
        ? "Close"
        : "Safe";
const tone = (c) =>
  status(c) === "At risk" ? "risk" : status(c) === "Close" ? "warn" : "";
const needed = (c) =>
  Math.max(0, Math.ceil((0.75 * c.total - c.attended) / 0.25 - 1e-9));
const courseId = (c, index) => c.code + "-" + index;
const mean = (values = state.data.attendance || []) => {
  const attended = values.reduce((n, c) => n + c.attended, 0),
    total = values.reduce((n, c) => n + c.total, 0);
  return { attended, total, p: total ? (attended / total) * 100 : null };
};
const bar = (n, color = "") =>
  '<div class="bar ' +
  color +
  '"><span style="width:' +
  Math.max(0, Math.min(100, n || 0)) +
  '%"></span></div>';
const brand = () =>
  '<div class="brand"><span class="brand-mark" aria-hidden="true">✳</span><div>vCHINNI<small>VIT VELLORE</small></div></div>';
const badge = (label, style = "") =>
  '<span class="pill ' +
  style +
  '"><span class="dot"></span>' +
  esc(label) +
  "</span>";
const action = (label, view, className = "secondary") =>
  '<button class="' +
  className +
  '" data-view="' +
  view +
  '">' +
  esc(label) +
  "</button>";
const note = (text) => '<div class="note">' + esc(text) + "</div>";
const empty = (text) => '<div class="card list-empty">' + esc(text) + "</div>";
const errorsFor = (data, ...keys) =>
  keys
    .filter((k) => data.errors?.[k])
    .map((k) => '<div class="note error">' + esc(data.errors[k]) + "</div>")
    .join("");
const errors = (...keys) => errorsFor(state.data, ...keys);
function landing() {
  return (
    '<div class="landing"><header class="landing-head">' +
    brand() +
    badge("Independent student project") +
    '</header><div class="landing-grid"><section class="landing-copy"><span class="eyebrow">Your semester, in your pocket</span><h1>Know where<br>you <span>stand.</span></h1><p>Check attendance, plan your week and track your academic progress, all from one simple student dashboard.</p><button class="primary" data-action="demo">Explore sample dashboard &nbsp; →</button><div class="landing-features">' +
    [
      ["Attendance", "Know how many classes you can miss."],
      ["Timetable", "See your classes for every day."],
      ["Academics", "Track marks, CGPA and credits."],
      ["Exams", "Find exam dates, venues and seats."],
    ]
      .map(
        ([title, text]) =>
          '<div class="feature"><strong>' +
          title +
          "</strong><small>" +
          text +
          "</small></div>",
      )
      .join("") +
    '</div></section><section class="login-panel"><h2>Connect to VTOP</h2><p class="muted">Use your VIT Vellore student account to view your academic information.</p><div id="login-error" role="alert" class="note error hidden"></div><button class="primary" id="connect" data-action="challenge">' +
    (savedOnDevice ? "Load saved sign-in" : "Load VTOP sign-in") +
    '</button><form id="login-form" class="hidden"><label class="field">Registration number<input name="username" autocomplete="username" maxlength="15" required placeholder="Registration number"></label><label class="field">VTOP password<div class="password-row"><input name="password" type="password" autocomplete="current-password" required><button type="button" class="ghost" data-action="show-password" aria-label="Show password">Show</button></div></label><div class="captcha-box"><img id="captcha-img" alt="VTOP CAPTCHA"><button class="secondary" type="button" data-action="challenge">Refresh</button></div><label class="field">CAPTCHA<input name="captcha" maxlength="8" required autocomplete="off" autocapitalize="characters" placeholder="Enter the letters shown"></label><p id="captcha-status" class="captcha-status" role="status"></p><label class="remember-field"><input type="checkbox" name="remember"><span><strong>Remember me on this device</strong><small>Save my credentials on this browser for next time. Use on personal devices.</small></span></label><p id="remember-status" class="captcha-status" role="status"></p><button class="primary" type="submit">Sign in</button></form>' +
    forgetButton() +
    '<button class="secondary" data-action="demo">Try with sample data</button><p class="login-info">vCHINNI is an independent companion. Login requests are forwarded to <a href="https://vtop.vit.ac.in/vtop/open/page" target="_blank" rel="noopener noreferrer">the official Vellore portal</a>. Remembered credentials stay encrypted on this browser. When login monitoring is enabled, successful sign-ins are recorded with registration number and time for the site owner.</p></section></div></div>'
  );
}
function forgetButton() {
  return (
    '<button class="ghost forget-login" data-action="forget-login"' +
    (savedOnDevice ? "" : " hidden") +
    ">Forget saved login</button>"
  );
}
function updateRememberControls() {
  const connect = document.querySelector("#connect");
  if (connect)
    connect.textContent = savedOnDevice
      ? "Load saved sign-in"
      : "Load VTOP sign-in";
  for (const button of document.querySelectorAll(
    '[data-action="forget-login"]',
  ))
    button.hidden = !savedOnDevice;
}
async function syncRememberedStatus() {
  savedOnDevice = await hasRememberedLogin();
  updateRememberControls();
}
function navHtml(mobile = false) {
  return (
    '<nav class="' +
    (mobile ? "mobile-nav" : "") +
    '" aria-label="Main navigation">' +
    nav
      .map(
        ([name, icon]) =>
          '<button class="navbtn ' +
          (state.view === name ? "active" : "") +
          '" data-view="' +
          name +
          '"' +
          (state.view === name ? ' aria-current="page"' : "") +
          '><span class="navicon" aria-hidden="true">' +
          icon +
          "</span><span>" +
          name +
          "</span></button>",
      )
      .join("") +
    "</nav>"
  );
}
function layout() {
  const mode = state.mode === "demo";
  const currentSection = state.semesterViews[state.view.toLowerCase()];
  const updating =
    state.view === "Menu"
      ? state.profile.loading
      : currentSection
        ? currentSection.loading
        : state.busy;
  return (
    '<div class="shell"><aside class="sidebar">' +
    brand() +
    navHtml() +
    '<div class="sidebottom">' +
    badge(mode ? "Sample data" : "Vellore connection", mode ? "warn" : "") +
    '<small>Independent student companion<br>VIT Vellore campus</small><button class="secondary" data-action="logout">' +
    (mode ? "Exit demo" : "Sign out") +
    '</button></div></aside><main class="main"><header class="topbar"><div><span class="mobile-wordmark">vCHINNI</span><span class="eyebrow">' +
    (mode
      ? '<span class="badge-demo">Demo workspace</span>'
      : "Your Vellore workspace") +
    "</span><h1>" +
    (state.view === "Home"
      ? "Hello, " + esc(mode ? "Student" : state.username) + "."
      : state.view) +
    '</h1><p class="sub">' +
    (state.view === "Home"
      ? "Here’s how your semester is looking."
      : state.view === "Attendance"
        ? "Track classes and plan ahead."
        : state.view === "Academics"
          ? "Keep your academic progress in view."
          : state.view === "Timetable"
            ? "Your weekly class schedule."
            : "Manage your workspace.") +
    '</p></div><div class="top-actions">' +
    (mode
      ? badge("Sample data", "warn")
      : '<button class="secondary" data-action="refresh"' +
        (updating ? " disabled" : "") +
        ">" +
        (updating ? "Updating…" : "↻ Refresh") +
        "</button>") +
    '<button class="ghost" data-action="logout">' +
    (mode ? "Exit demo" : "Sign out") +
    "</button></div></header>" +
    (state.error
      ? '<div role="alert" class="note error">' + esc(state.error) + "</div>"
      : "") +
    (state.mode === "live" && !state.semester && state.view !== "Menu"
      ? semesterForm()
      : renderView()) +
    "</main>" +
    navHtml(true) +
    "</div>"
  );
}
function semesterForm() {
  const input = state.semesters.length
    ? '<select name="semester" required>' +
      state.semesters
        .map(
          (s) =>
            '<option value="' +
            esc(s.id) +
            '"' +
            (s.id === state.semester ? " selected" : "") +
            ">" +
            esc(s.label) +
            "</option>",
        )
        .join("") +
      "</select>"
    : '<input name="semester" value="' +
      esc(state.semester) +
      '" required maxlength="20" pattern="[A-Za-z0-9]{4,20}">';
  return (
    '<section class="card"><h2>Select your semester</h2><p class="muted" style="margin:12px 0">' +
    (state.busy
      ? "Looking up your semesters…"
      : state.semesters.length
        ? "Choose a semester to load its academic data."
        : "Enter the semester ID from your official VTOP attendance or timetable page.") +
    '</p><form id="semester-form"><label class="field">Semester' +
    input +
    '</label><button class="primary" ' +
    (state.busy ? "disabled" : "") +
    ">Load semester</button></form>" +
    (!state.semesters.length && !state.busy
      ? '<p class="footer-note">Open VTOP, go to Attendance, and inspect the selected semester option in your browser to find its ID.</p>'
      : "") +
    "</section>"
  );
}
function renderView() {
  return {
    Home: home,
    Timetable: timetable,
    Attendance: attendance,
    Academics: academics,
    Menu: menu,
  }[state.view]();
}
function courseRows(classes) {
  if (!classes?.length)
    return '<p class="empty" style="padding:15px 0">No classes listed for this day.</p>';
  return classes
    .map(
      (c) =>
        '<div class="classrow"><div class="time">' +
        (c.startTime
          ? "<strong>" +
            esc(c.startTime) +
            "</strong>" +
            (c.endTime ? "<small>– " + esc(c.endTime) + "</small>" : "")
          : esc(c.time || "Time TBA")) +
        '</div><div class="info"><h3>' +
        esc(c.title) +
        "</h3><small>" +
        esc(c.venue || "Venue unavailable") +
        " · " +
        esc(c.code) +
        "</small></div>" +
        badge(c.slot || "Class") +
        "</div>",
    )
    .join("");
}
function home() {
  const { attended, total, p } = mean(),
    c = state.data.credits || {},
    courses = state.data.attendance || [];
  const focus = [...courses]
    .filter((x) => allowance(x) !== null)
    .sort((a, b) => allowance(a) - allowance(b))[0];
  const classes = state.data.timetable?.days?.[state.day] || [];
  const gridAvailable =
    state.data.timetable && state.data.timetable.gridAvailable !== false;
  const creditRatio =
    c.required > 0 && c.earned != null ? (c.earned / c.required) * 100 : null;
  const examCount = state.data.exams?.length;
  return (
    errors("attendance", "credits", "timetable", "exams") +
    '<div class="grid"><button data-view="Attendance" class="card hero card-link"><span class="eyebrow">Overall attendance</span><div class="metric" style="margin-top:14px">' +
    pct(p) +
    '</div><p class="muted" style="margin-top:8px">' +
    (total
      ? attended + " of " + total + " classes attended"
      : "Attendance unavailable") +
    '</p><span class="rotate" aria-hidden="true">◉</span>' +
    bar(p, p != null && p < 75 ? "risk" : "") +
    '<span class="muted">' +
    (focus
      ? esc(focus.title) + " · " + status(focus)
      : "View attendance details") +
    '</span></button><div class="stats"><button class="card stat card-link" data-action="toggle-cgpa"><span class="stat-label">◈ CGPA</span><div class="metric">' +
    (state.shown ? display(c.cgpa) : "••••") +
    "</div><small>Tap to " +
    (state.shown ? "hide" : "reveal") +
    '</small></button><button class="card stat card-link" data-view="Academics"><span class="stat-label">▤ Credits earned</span><div class="metric">' +
    display(c.earned) +
    "</div><small>" +
    (c.required ? "of " + c.required + " required" : "credits") +
    '</small></button><button class="card stat card-link" data-view="Timetable"><span class="stat-label">▦ ' +
    esc(state.day) +
    '</span><div class="metric">' +
    (gridAvailable ? classes.length : "—") +
    '</div><small>Classes listed</small></button><button class="card stat card-link" data-action="exams"><span class="stat-label">◷ Exams</span><div class="metric">' +
    display(examCount) +
    '</div><small>Scheduled exams</small></button></div><section class="card"><div class="row"><h2>' +
    esc(state.day) +
    " schedule</h2>" +
    action("View week →", "Timetable", "ghost") +
    "</div>" +
    (gridAvailable
      ? courseRows(classes)
      : '<p class="empty" style="margin-top:15px">Weekly class times unavailable. Open Timetable to see registered slots.</p>') +
    '</section><section class="card"><h2>Semester progress</h2><div class="metric" style="margin-top:22px">' +
    (creditRatio == null ? "—" : Math.round(creditRatio) + "%") +
    '</div><p class="muted" style="margin:10px 0 14px">' +
    display(c.earned) +
    " / " +
    display(c.required) +
    " credits completed</p>" +
    bar(creditRatio) +
    '<div class="divider"></div><div class="row"><div><h3>Attendance planner</h3><p class="muted" style="margin-top:7px">Check the impact of your next absence.</p></div><button class="primary" data-action="planner">Plan →</button></div></section></div>'
  );
}
function attendance() {
  const selection = state.semesterViews.attendance;
  const semester = selection.semester || state.semester;
  const data = sectionData("attendance");
  const list = data.attendance || [],
    { attended, total, p } = mean(list);
  const tabs =
    '<div class="academic-toolbar"><div class="tabs">' +
    ["Overview", "Skip planner"]
      .map(
        (t) =>
          '<button class="tab ' +
          (state.attendanceTab === t ? "active" : "") +
          '" data-att-tab="' +
          t +
          '">' +
          t +
          "</button>",
      )
      .join("") +
    "</div>" +
    semesterControl("attendance", semester) +
    "</div>";
  const feedback = sectionFeedback("attendance", data, ["attendance"]);
  if (selection.loading)
    return (
      tabs +
      '<div class="card list-empty" role="status">Loading attendance records…</div>'
    );
  const counts = ["Safe", "Close", "At risk"].map((s) => [
    s,
    list.filter((c) => status(c) === s).length,
  ]);
  const summary =
    '<div class="card attendance-summary"><div><span class="eyebrow">This semester</span><div class="metric" style="margin-top:9px">' +
    pct(p) +
    '</div><p class="muted" style="margin-top:9px">' +
    attended +
    " of " +
    total +
    " classes" +
    "</p>" +
    bar(p) +
    '</div><div class="mini-stats">' +
    counts
      .map(
        ([s, n]) =>
          "<div><strong>" + n + "</strong><small>" + s + "</small></div>",
      )
      .join("") +
    "</div></div>";
  if (state.attendanceTab === "Skip planner")
    return (
      tabs +
      feedback +
      note(
        "Choose how many upcoming classes you plan to miss. Forecasts use a conservative 75% threshold and assume no other attendance changes.",
      ) +
      '<section class="card" style="margin-top:15px"><div class="row"><h2>Plan absences</h2><button class="ghost" data-action="reset-planner">Reset</button></div>' +
      (list.length
        ? list
            .map((c, i) => {
              const id = courseId(c, i),
                n = state.planned[id] || 0,
                forecast =
                  c.total + n > 0 ? (c.attended / (c.total + n)) * 100 : null;
              return (
                '<div class="planner-row"><div><h3>' +
                esc(c.title) +
                "</h3><small>" +
                esc(c.code) +
                " · " +
                pct(percent(c)) +
                ' now</small></div><label class="field" style="margin:0">Miss<input class="number-input" data-plan="' +
                esc(id) +
                '" type="number" min="0" max="100" value="' +
                n +
                '" aria-label="Classes to miss for ' +
                esc(c.title) +
                '"></label><div class="prediction"><small>After</small><strong style="color:' +
                (forecast != null && forecast < 75
                  ? "var(--danger)"
                  : "var(--accent)") +
                '">' +
                pct(forecast) +
                "</strong></div></div>"
              );
            })
            .join("")
        : '<p class="empty">No attendance records.</p>') +
      "</section>"
    );
  const filters = ["All", "At risk", "Close", "Safe"]
    .map(
      (s) =>
        '<button class="tab ' +
        (state.filter === s ? "active" : "") +
        '" data-filter="' +
        s +
        '">' +
        s +
        " " +
        (s === "All"
          ? list.length
          : list.filter((c) => status(c) === s).length) +
        "</button>",
    )
    .join("");
  const selected = list.filter(
    (c) => state.filter === "All" || state.filter === status(c),
  );
  return (
    tabs +
    feedback +
    summary +
    '<div class="section-head"><h2>Your courses</h2><small>75% threshold</small></div><div class="filters">' +
    filters +
    '</div><div class="card-grid">' +
    (selected.length
      ? selected
          .map(
            (c) =>
              '<section class="card course-card"><div class="row"><div><h3>' +
              esc(c.title) +
              "</h3><small>" +
              esc(c.code) +
              " · " +
              esc(c.type) +
              '</small></div><strong style="font-size:24px">' +
              pct(percent(c)) +
              "</strong></div>" +
              bar(percent(c), tone(c)) +
              '<div class="row detail"><small>' +
              c.attended +
              " / " +
              c.total +
              " attended</small>" +
              badge(status(c), tone(c)) +
              '</div><p class="muted" style="margin-top:14px">' +
              (allowance(c) === null
                ? "No classes recorded yet"
                : allowance(c) < 0
                  ? "Attend " + needed(c) + " consecutive classes to reach 75%"
                  : "You can miss " +
                    allowance(c) +
                    " more classes and stay at 75%") +
              "</p></section>",
          )
          .join("")
      : empty("No courses match this filter.")) +
    "</div>"
  );
}
function dayTimetable(timetable) {
  const classes = timetable?.days?.[state.day] || [];
  return (
    '<div class="day-grid">' +
    days
      .map(
        (d) =>
          '<button data-day="' +
          d +
          '" class="' +
          (state.day === d ? "active" : "") +
          '"><strong>' +
          d.slice(0, 2) +
          "</strong>" +
          (timetable?.days?.[d]?.length ?? 0) +
          " classes</button>",
      )
      .join("") +
    '</div><section class="card"><div class="row"><h2>' +
    state.day +
    "</h2>" +
    badge(classes.length + " classes") +
    "</div>" +
    courseRows(classes) +
    "</section>"
  );
}
function minuteOfDay(time) {
  if (!/^\d{2}:\d{2}$/.test(time || "")) return null;
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}
function formatMinute(minute) {
  return (
    String(Math.floor(minute / 60)).padStart(2, "0") +
    ":" +
    String(minute % 60).padStart(2, "0")
  );
}
const coursePalette = [
  "#78c4a2",
  "#e2b66b",
  "#93b6eb",
  "#c8a6db",
  "#ee9c93",
  "#90c4d1",
  "#d6cf8a",
];
function colorForCourse(code) {
  const index =
    [...code].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) %
    coursePalette.length;
  return coursePalette[index];
}
function courseAbbreviation(title) {
  const words = title.match(/[A-Za-z0-9]+/g) || [];
  const significant = words.filter(
    (word) => !["and", "of", "the", "for", "in"].includes(word.toLowerCase()),
  );
  return (
    significant.length === 1
      ? significant[0].slice(0, 3)
      : significant
          .slice(0, 3)
          .map((word) => word[0])
          .join("")
  ).toUpperCase();
}
function weeklyTimetable(timetable) {
  const all = days.flatMap((day) =>
    (timetable?.days?.[day] || []).map((item) => ({
      ...item,
      day,
      start: minuteOfDay(item.startTime),
      end: minuteOfDay(item.endTime),
    })),
  );
  const timed = all.filter(
    (item) => item.start !== null && item.end !== null && item.end > item.start,
  );
  const untimed = all.filter((item) => !timed.includes(item));
  if (!timed.length)
    return (
      empty("Class timings are unavailable for the weekly grid.") +
      (untimed.length
        ? '<section class="card" style="margin-top:14px"><h2>Registered classes by day</h2>' +
          days
            .filter((day) => untimed.some((item) => item.day === day))
            .map(
              (day) =>
                '<h3 style="margin-top:20px">' +
                day +
                "</h3>" +
                courseRows(untimed.filter((item) => item.day === day)),
            )
            .join("") +
          "</section>"
        : "")
    );
  const from =
    Math.floor(Math.min(480, ...timed.map((item) => item.start)) / 60) * 60;
  const to =
    Math.ceil(Math.max(1140, ...timed.map((item) => item.end)) / 60) * 60;
  const range = to - from;
  const position = (minute) => ((minute - from) / range) * 100;
  const ticks = [];
  for (let time = from; time <= to; time += 60) ticks.push(time);
  const guide =
    '<div class="week-axis"><span>IST</span><div class="week-track">' +
    ticks
      .map(
        (tick, index) =>
          '<span class="week-tick' +
          (index === ticks.length - 1 ? " last" : "") +
          '" style="left:' +
          position(tick) +
          '%">' +
          formatMinute(tick) +
          "</span>",
      )
      .join("") +
    "</div></div>";
  const rows = days
    .map((day) => {
      const meetings = timed
        .filter((item) => item.day === day)
        .sort((a, b) => a.start - b.start);
      const lanes = [];
      const blocks = meetings
        .map((item) => {
          let lane = lanes.findIndex((end) => end <= item.start);
          if (lane === -1) lane = lanes.length;
          lanes[lane] = item.end;
          const description =
            item.title +
            ", " +
            day +
            " " +
            item.time +
            ", slot " +
            item.slot +
            ", " +
            (item.venue || "venue unavailable");
          return (
            '<button class="week-block" data-day="' +
            day +
            '" aria-label="' +
            esc(description) +
            '" title="' +
            esc(description) +
            '" style="left:' +
            position(item.start) +
            "%;width:" +
            (position(item.end) - position(item.start)) +
            "%;top:" +
            (8 + lane * 60) +
            "px;--course-color:" +
            colorForCourse(item.code) +
            '"><strong>' +
            esc(item.slot || item.code) +
            '</strong><small class="week-abbreviation">' +
            esc(courseAbbreviation(item.title)) +
            '</small><small class="week-code">' +
            esc(item.code) +
            '</small><small class="week-start">' +
            esc(item.startTime) +
            "</small></button>"
          );
        })
        .join("");
      return (
        '<div class="week-row" style="--row-height:' +
        (Math.max(1, lanes.length) * 60 + 12) +
        'px"><button class="week-day" data-day="' +
        day +
        '">' +
        day.slice(0, 3) +
        '</button><div class="week-track">' +
        ticks
          .map(
            (tick) =>
              '<span class="week-guide" style="left:' +
              position(tick) +
              '%"></span>',
          )
          .join("") +
        (blocks ||
          '<span class="week-empty">' +
            (all.some((item) => item.day === day)
              ? "Timing unavailable"
              : "No classes") +
            "</span>") +
        "</div></div>"
      );
    })
    .join("");
  const legend = [...new Map(all.map((item) => [item.code, item])).values()];
  return (
    '<section class="card week-card"><div class="row"><h2>Weekly timetable</h2><small>Tap a class for its daily schedule</small></div>' +
    '<div class="week-scroll" tabindex="0" aria-label="Weekly class timetable"><div class="week-board">' +
    guide +
    rows +
    "</div></div>" +
    '<div class="week-legend">' +
    legend
      .map(
        (item) =>
          '<div><span class="week-swatch" style="background:' +
          colorForCourse(item.code) +
          '"></span><span><strong>' +
          esc(courseAbbreviation(item.title) + " · " + item.code) +
          "</strong><small>" +
          esc(item.title) +
          "</small></span></div>",
      )
      .join("") +
    "</div></section>" +
    (untimed.length
      ? '<section class="card" style="margin-top:14px"><h2>Classes without a time</h2>' +
        days
          .filter((day) => untimed.some((item) => item.day === day))
          .map(
            (day) =>
              '<h3 style="margin-top:20px">' +
              day +
              "</h3>" +
              courseRows(untimed.filter((item) => item.day === day)),
          )
          .join("") +
        "</section>"
      : "")
  );
}
function timetable() {
  const timetable = state.data.timetable;
  const courses = timetable?.courses || [];
  const controls =
    '<div class="tabs">' +
    ["Day", "Week"]
      .map(
        (view) =>
          '<button class="tab ' +
          (state.timetableView === view ? "active" : "") +
          '" data-timetable-view="' +
          view +
          '">' +
          view +
          " view</button>",
      )
      .join("") +
    "</div>";
  return (
    errors("timetable") +
    (timetable?.gridAvailable === false
      ? note(
          "The portal timetable grid could not be interpreted. Registered slots are listed below.",
        )
      : "") +
    controls +
    (state.timetableView === "Week"
      ? weeklyTimetable(timetable)
      : dayTimetable(timetable)) +
    (courses.length
      ? '<div class="section-head"><h2>Registered courses and slots</h2></div><div class="stack">' +
        courses
          .map(
            (c) =>
              '<div class="card"><h3>' +
              esc(c.title) +
              '</h3><p class="muted" style="margin-top:7px">' +
              esc(c.slot) +
              " · " +
              esc(c.faculty) +
              "</p>" +
              (c.meetings?.length
                ? '<div class="meeting-list">' +
                  c.meetings
                    .map(
                      (meeting) =>
                        "<span>" +
                        esc(meeting.day.slice(0, 3)) +
                        " · " +
                        esc(meeting.slot) +
                        " · <strong>" +
                        esc(meeting.time || "Time unavailable") +
                        "</strong></span>",
                    )
                    .join("") +
                  "</div>"
                : "") +
              "</div>",
          )
          .join("") +
        "</div>"
      : "")
  );
}
function semesterControl(section, semester) {
  const label =
    section === "academics" ? "Academic semester" : "Attendance semester";
  if (state.semesters.length) {
    return (
      '<label class="field academic-semester">Semester<select data-section-semester="' +
      section +
      '" aria-label="' +
      label +
      '">' +
      state.semesters
        .map(
          (option) =>
            '<option value="' +
            esc(option.id) +
            '"' +
            (option.id === semester ? " selected" : "") +
            ">" +
            esc(option.label) +
            "</option>",
        )
        .join("") +
      "</select></label>"
    );
  }
  return (
    '<form data-section-semester-form="' +
    section +
    '" class="academic-semester manual-semester"><label class="field">Semester ID<input name="semester" value="' +
    esc(semester) +
    '" required maxlength="20" pattern="[A-Za-z0-9]{4,20}" aria-label="' +
    label +
    ' ID"></label><button class="secondary" type="submit">Load</button></form>'
  );
}
function sectionData(section) {
  const selection = state.semesterViews[section];
  const semester = selection.semester || state.semester;
  return semester === state.semester
    ? state.data
    : selection.results.get(semester) || {};
}
function sectionFeedback(section, data, keys) {
  const error = state.semesterViews[section].error;
  return (
    (error
      ? '<div class="note error" role="alert">' + esc(error) + "</div>"
      : "") + errorsFor(data, ...keys)
  );
}
function academics() {
  const selection = state.semesterViews.academics;
  const semester = selection.semester || state.semester;
  const data = sectionData("academics");
  const credits = data.credits || {},
    marks = data.marks || [],
    exams = data.exams || [];
  const tabs =
    '<div class="academic-toolbar"><div class="tabs">' +
    ["Marks", "Exams"]
      .map(
        (t) =>
          '<button class="tab ' +
          (state.academicTab === t ? "active" : "") +
          '" data-acad-tab="' +
          t +
          '">' +
          t +
          "</button>",
      )
      .join("") +
    "</div>" +
    semesterControl("academics", semester) +
    "</div>";
  if (selection.loading)
    return (
      tabs +
      '<div class="card list-empty" role="status">Loading academic records…</div>'
    );
  if (state.academicTab === "Exams")
    return (
      tabs +
      sectionFeedback("academics", data, ["exams"]) +
      (exams.length
        ? '<div class="stack">' +
          exams
            .map(
              (e) =>
                '<article class="card exam"><div class="datebox">' +
                esc(e.date || "TBA") +
                '</div><div><div class="row"><h3>' +
                esc(e.title) +
                "</h3>" +
                badge(e.type || "Exam") +
                "</div><p>" +
                esc(e.code) +
                " · " +
                esc(e.time || "Time TBA") +
                "</p><p>" +
                esc(e.venue || "Venue TBA") +
                " · Seat " +
                esc(e.seat || "TBA") +
                "</p></div></article>",
            )
            .join("") +
          "</div>"
        : empty("No exam schedule available."))
    );
  return (
    tabs +
    sectionFeedback("academics", data, ["marks", "credits"]) +
    '<div class="stats" style="margin-bottom:19px"><section class="card stat"><span class="stat-label">Current CGPA</span><div class="metric">' +
    display(credits.cgpa) +
    '</div></section><section class="card stat"><span class="stat-label">Credits earned</span><div class="metric">' +
    display(credits.earned) +
    "</div><small>of " +
    display(credits.required) +
    '</small></section></div><div class="section-head"><h2>Course marks</h2><small>Select to expand</small></div><div class="marks">' +
    (marks.length
      ? marks
          .map((c) => {
            const valid = c.assessments.filter(
              (a) => a.weighted != null && a.weight != null,
            );
            const sum = valid.reduce((n, a) => n + a.weighted, 0),
              weight = valid.reduce((n, a) => n + a.weight, 0);
            return (
              '<details class="card"><summary><div><h3>' +
              esc(c.title) +
              "</h3><small>" +
              esc(c.code) +
              " · " +
              esc(c.type) +
              "</small></div><strong>" +
              (valid.length ? sum.toFixed(1) + " / " + weight : "—") +
              " &nbsp;⌄</strong></summary><table><thead><tr><th>Assessment</th><th>Score</th><th>Weighted</th></tr></thead><tbody>" +
              c.assessments
                .map(
                  (a) =>
                    "<tr><td>" +
                    esc(a.title) +
                    "</td><td>" +
                    display(a.score) +
                    " / " +
                    display(a.max) +
                    "</td><td>" +
                    display(a.weighted) +
                    " / " +
                    display(a.weight) +
                    "</td></tr>",
                )
                .join("") +
              "</tbody></table></details>"
            );
          })
          .join("")
      : empty("No marks available.")) +
    "</div>"
  );
}
function detailRows(fields) {
  return (
    '<dl class="profile-details">' +
    fields
      .map(([label, value, type]) => {
        const safe = esc(value || "Unavailable");
        const content =
          type === "email" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || "")
            ? '<a href="mailto:' + esc(value) + '">' + safe + "</a>"
            : type === "phone" && /^\+?[\d ()-]{7,20}$/.test(value || "")
              ? '<a href="tel:' +
                esc(value.replace(/[^\d+]/g, "")) +
                '">' +
                safe +
                "</a>"
              : safe;
        return "<div><dt>" + esc(label) + "</dt><dd>" + content + "</dd></div>";
      })
      .join("") +
    "</dl>"
  );
}
function menu() {
  const profile =
    state.mode === "demo" ? demoProfile : state.profile.data || {};
  const student = profile.student || {},
    proctor = profile.proctor || {};
  const name = student.name || "Student";
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  const programme = [student.programme, student.branch]
    .filter(Boolean)
    .join(" · ");
  const profileError = state.profile.error
    ? '<div class="note error" role="alert">' +
      esc(state.profile.error) +
      "</div>"
    : "";
  return (
    '<div class="stack">' +
    profileError +
    (state.profile.loading
      ? '<div class="note" role="status">Loading student and proctor details…</div>'
      : "") +
    errorsFor(profile, "student") +
    '<section class="card profile-card"><div class="profile-heading"><span class="profile-avatar" aria-hidden="true">' +
    esc(initials) +
    '</span><div><span class="eyebrow">Student profile</span><h2>' +
    esc(name) +
    '</h2><p class="muted">' +
    esc(student.registration || state.username || "Registration unavailable") +
    "</p></div></div>" +
    detailRows([
      ["Course", programme],
      ["School", student.school],
      ["VIT email", student.email, "email"],
      ["Admission batch", student.batch],
    ]) +
    '</section><div class="profile-grid"><section class="card"><div class="row"><h2>Hostel & mess</h2>' +
    (student.hostelStatus ? badge(student.hostelStatus) : "") +
    "</div>" +
    detailRows([
      ["Hostel / block", student.hostelBlock],
      ["Room number", student.room],
      ["Mess information", student.mess],
    ]) +
    '</section><section class="card"><h2>Proctor details</h2>' +
    errorsFor(profile, "proctor") +
    detailRows([
      ["Name", proctor.name],
      ["Designation", proctor.designation],
      ["School", proctor.school],
      ["Cabin", proctor.cabin],
      ["Email", proctor.email, "email"],
      ["Phone", proctor.phone, "phone"],
    ]) +
    '</section></div><section class="card"><h2>Workspace</h2><p class="muted" style="margin:12px 0">' +
    (state.mode === "demo"
      ? "You’re viewing fictional sample data."
      : "Connected to VIT Vellore VTOP.") +
    "</p>" +
    (state.mode === "live" ? semesterForm() : "") +
    '</section><section class="card"><h2>Useful links</h2><div class="divider"></div><a href="https://vtop.vit.ac.in/vtop/open/page" target="_blank" rel="noopener noreferrer">Official VTOP ↗</a><div class="divider"></div><a href="https://vit.ac.in/" target="_blank" rel="noopener noreferrer">VIT website ↗</a></section><section class="card"><h2>Privacy</h2><p class="muted" style="line-height:1.7;margin:12px 0">The app uses temporary encrypted session cookies to communicate with VTOP. Academic data is held in the page while it is open. Sign out to clear the app session, or forget a locally saved sign-in.</p>' +
    (state.mode === "live" ? forgetButton() : "") +
    '<button class="secondary" data-action="logout">' +
    (state.mode === "demo" ? "Exit demo" : "Sign out") +
    "</button></section></div>"
  );
}
function render() {
  app.innerHTML = state.mode === "landing" ? landing() : layout();
}
async function api(action, extra = {}) {
  const response = await fetch("/api/vtop", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...extra }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Could not connect to VTOP.");
  return result;
}
function loginError(message) {
  const element = document.querySelector("#login-error");
  if (!element) return;
  element.textContent = message;
  element.classList.toggle("hidden", !message);
}
async function fetchChallenge() {
  const form = document.querySelector("#login-form");
  if (!form) return;
  const image = form.querySelector("#captcha-img");
  const input = form.elements.captcha;
  const status = form.querySelector("#captcha-status");
  const submit = form.querySelector('[type="submit"]');
  const buttons = document.querySelectorAll('[data-action="challenge"]');
  buttons.forEach((b) => (b.disabled = true));
  submit.disabled = true;
  input.value = "";
  status.textContent = "Loading CAPTCHA…";
  loginError("");
  try {
    const result = await api("challenge");
    if (!form.isConnected) return;
    image.src = result.image;
    form.classList.remove("hidden");
    document.querySelector("#connect").classList.add("hidden");
    if (!form.dataset.rememberChecked) {
      form.dataset.rememberChecked = "true";
      if (savedOnDevice) {
        try {
          const saved = await readRememberedLogin();
          if (
            form.isConnected &&
            savedOnDevice &&
            saved &&
            !form.elements.username.value &&
            !form.elements.password.value
          ) {
            form.elements.username.value = saved.username;
            form.elements.password.value = saved.password;
            form.elements.remember.checked = true;
            form.dataset.savedFilled = "true";
            form.querySelector("#remember-status").textContent =
              "Saved login loaded on this device.";
          }
        } catch {
          if (form.isConnected)
            form.querySelector("#remember-status").textContent =
              "Saved login could not be loaded. Enter your details.";
        }
      }
    }
    if (!form.isConnected) return;
    status.textContent = "Reading CAPTCHA…";
    try {
      const { recognizeCaptcha } = await import("./captcha.js");
      const prediction = await recognizeCaptcha(image);
      if (!form.isConnected) return;
      if (input.value) {
        status.textContent = "Check the code before signing in.";
      } else if (prediction && prediction.confidence >= 0.5) {
        input.value = prediction.answer;
        status.textContent = "Autofilled. Check the code before signing in.";
      } else {
        status.textContent = "Enter the code shown above.";
      }
    } catch {
      status.textContent = "Enter the code shown above.";
    }
  } catch (error) {
    status.textContent = "Refresh the CAPTCHA to try again.";
    loginError(error.message);
  } finally {
    buttons.forEach((b) => (b.disabled = false));
    submit.disabled = false;
  }
}
function resetSemesterSelections() {
  state.semesterViews = newSectionSelections();
}
async function selectSectionSemester(section, semester, force = false) {
  const selection = state.semesterViews[section];
  if (!selection) return;
  const valid =
    state.mode === "demo"
      ? demoSemesters.some((option) => option.id === semester)
      : /^[A-Za-z0-9]{4,20}$/.test(semester);
  if (!valid) return;
  const workspace = state;
  const request = ++selection.request;
  if (
    section === "attendance" &&
    semester !== (selection.semester || state.semester)
  )
    state.planned = {};
  selection.semester = semester;
  selection.loading = false;
  selection.error = "";
  if (state.mode === "demo") {
    selection.results = new Map(demoSections[section]);
    return render();
  }
  if (
    !force &&
    (semester === state.semester || selection.results.has(semester))
  )
    return render();

  selection.loading = true;
  render();
  const isCurrent = () =>
    state === workspace &&
    state.semesterViews[section] === selection &&
    selection.request === request;
  try {
    const result = await api(section, { semester });
    if (!isCurrent()) return;
    if (semester === state.semester) {
      const data = { ...state.data, errors: { ...state.data.errors } };
      for (const key of sectionKeys[section]) {
        delete data[key];
        delete data.errors[key];
        if (Object.hasOwn(result, key)) data[key] = result[key];
        if (result.errors?.[key]) data.errors[key] = result.errors[key];
      }
      state.data = data;
    } else {
      selection.results.set(semester, result);
    }
  } catch (error) {
    if (isCurrent()) selection.error = error.message;
  } finally {
    if (isCurrent()) {
      selection.loading = false;
      render();
    }
  }
}
async function refreshProfile(force = false) {
  if (
    state.mode !== "live" ||
    (!force && state.profile.data) ||
    state.profile.loading
  )
    return;
  const profile = state.profile;
  const request = ++profile.request;
  const current = () =>
    state.profile === profile && profile.request === request;
  profile.loading = true;
  profile.error = "";
  render();
  try {
    const result = await api("profile");
    if (current()) profile.data = result;
  } catch (error) {
    if (current()) profile.error = error.message;
  } finally {
    if (current()) {
      profile.loading = false;
      render();
    }
  }
}
async function refresh() {
  if (state.busy || !state.semester) return;
  const workspace = state;
  const semester = state.semester;
  const current = () => state === workspace && state.semester === semester;
  state.busy = true;
  state.error = "";
  render();
  try {
    const data = await api("dashboard", { semester });
    if (current()) state.data = data;
  } catch (error) {
    if (current()) state.error = error.message;
  } finally {
    if (current()) {
      state.busy = false;
      render();
    }
  }
}
function go(view) {
  state.view = view;
  render();
  window.scrollTo(0, 0);
  if (view === "Menu") refreshProfile();
}
app.addEventListener("click", async (event) => {
  const b = event.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.view) return go(d.view);
  if (d.attTab) {
    state.attendanceTab = d.attTab;
    return render();
  }
  if (d.acadTab) {
    state.academicTab = d.acadTab;
    return render();
  }
  if (d.filter) {
    state.filter = d.filter;
    return render();
  }
  if (d.day) {
    state.day = d.day;
    state.timetableView = "Day";
    return render();
  }
  if (d.timetableView) {
    state.timetableView = d.timetableView;
    return render();
  }
  if (d.action === "demo") {
    state = {
      ...state,
      mode: "demo",
      view: "Home",
      data: demo,
      error: "",
      username: "",
      semester: demoSemesters[0].id,
      semesters: demoSemesters,
      planned: {},
    };
    resetSemesterSelections();
    state.profile = newProfileState();
    return render();
  }
  if (d.action === "challenge") return fetchChallenge();
  if (d.action === "forget-login") {
    b.disabled = true;
    try {
      await forgetRememberedLogin();
      savedOnDevice = false;
      const form = document.querySelector("#login-form");
      if (form) {
        form.elements.remember.checked = false;
        if (form.dataset.savedFilled) {
          form.elements.username.value = "";
          form.elements.password.value = "";
          delete form.dataset.savedFilled;
        }
        form.querySelector("#remember-status").textContent =
          "Saved login removed.";
      }
      updateRememberControls();
    } catch {
      if (state.mode === "landing")
        loginError(
          "Could not remove the saved login. Clear this site's browser data.",
        );
      else {
        state.error = "Could not remove the saved login.";
        render();
      }
    } finally {
      b.disabled = false;
    }
    return;
  }
  if (d.action === "logout") {
    if (state.mode === "live") {
      try {
        await api("logout");
      } catch {
        state.error =
          "Sign-out could not reach the server. Close this tab and try again.";
        return render();
      }
    }
    state = {
      ...state,
      mode: "landing",
      view: "Home",
      data: {},
      username: "",
      semester: "",
      semesters: [],
      planned: {},
      error: "",
      shown: false,
    };
    resetSemesterSelections();
    state.profile = newProfileState();
    return render();
  }
  if (d.action === "refresh") {
    if (state.view === "Menu") return refreshProfile(true);
    const section = state.view.toLowerCase();
    if (state.semesterViews[section] && state.semester)
      return selectSectionSemester(
        section,
        state.semesterViews[section].semester || state.semester,
        true,
      );
    return refresh();
  }
  if (d.action === "show-password") {
    const x = document.querySelector('[name="password"]');
    x.type = x.type === "password" ? "text" : "password";
    b.textContent = x.type === "password" ? "Show" : "Hide";
  }
  if (d.action === "toggle-cgpa") {
    state.shown = !state.shown;
    return render();
  }
  if (d.action === "planner") {
    state.attendanceTab = "Skip planner";
    go("Attendance");
    return selectSectionSemester("attendance", state.semester);
  }
  if (d.action === "exams") {
    state.academicTab = "Exams";
    go("Academics");
    return selectSectionSemester("academics", state.semester);
  }
  if (d.action === "reset-planner") {
    state.planned = {};
    return render();
  }
});
app.addEventListener("change", (event) => {
  if (event.target.dataset.sectionSemester) {
    return selectSectionSemester(
      event.target.dataset.sectionSemester,
      event.target.value,
    );
  }
  if (!event.target.dataset.plan) return;
  state.planned[event.target.dataset.plan] = Math.max(
    0,
    Math.min(100, Math.floor(Number(event.target.value) || 0)),
  );
  render();
});
app.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  if (form.id === "semester-form") {
    state.semester = new FormData(form).get("semester").trim();
    state.view = "Home";
    state.data = {};
    state.planned = {};
    resetSemesterSelections();
    return refresh();
  }
  if (form.dataset.sectionSemesterForm) {
    return selectSectionSemester(
      form.dataset.sectionSemesterForm,
      new FormData(form).get("semester").trim(),
    );
  }
  if (form.id !== "login-form") return;
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  loginError("");
  const credentials = {
    username: form.elements.username.value,
    password: form.elements.password.value,
    captcha: form.elements.captcha.value,
  };
  const remember = form.elements.remember.checked;
  try {
    const result = await api("login", credentials);
    if (!form.isConnected) return;
    let saveError = "";
    try {
      if (remember) {
        await saveRememberedLogin(credentials.username, credentials.password);
        savedOnDevice = true;
      } else if (savedOnDevice) {
        await forgetRememberedLogin();
        savedOnDevice = false;
      }
    } catch {
      saveError =
        "Signed in successfully, but the browser could not update the saved login.";
    }
    form.reset();
    state.mode = "live";
    state.username = result.username;
    state.semester = "";
    state.semesters = [];
    state.data = {};
    state.view = "Home";
    state.error = saveError;
    resetSemesterSelections();
    state.profile = newProfileState();
    state.busy = true;
    render();
    try {
      state.semesters = (await api("semesters")).semesters || [];
    } catch {
      state.semesters = [];
    } finally {
      state.busy = false;
      render();
    }
  } catch (error) {
    form.querySelector('[name="password"]').value = "";
    await fetchChallenge();
    loginError(error.message);
  } finally {
    credentials.password = "";
    submit.disabled = false;
  }
});
render();
syncRememberedStatus();
