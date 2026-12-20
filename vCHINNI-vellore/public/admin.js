const byId = (id) => document.getElementById(id);
const loginPanel = byId("admin-login");
const dashboard = byId("admin-dashboard");
const loginMessage = byId("login-message");
const adminMessage = byId("admin-message");
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Kolkata",
});
let users = [];

async function api(action, extra = {}) {
  const response = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...extra }),
  });
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error || "Administrator API unavailable.");
    error.status = response.status;
    throw error;
  }
  return result;
}

function message(element, text = "") {
  element.textContent = text;
  element.hidden = !text;
}

function rows(body, values) {
  body.replaceChildren();
  for (const valuesForRow of values) {
    const row = document.createElement("tr");
    for (const value of valuesForRow) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    body.append(row);
  }
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : dateFormat.format(date);
}

function filterStudents() {
  const query = byId("student-search").value.trim().toUpperCase();
  const filtered = users.filter((user) => user.registration.includes(query));
  rows(
    byId("students"),
    filtered.map((user) => [
      user.registration,
      formatDate(user.firstLogin),
      formatDate(user.lastLogin),
      String(user.count),
    ]),
  );
  byId("student-count").textContent =
    String(filtered.length) + " of " + String(users.length) + " students";
  byId("student-empty").hidden = filtered.length !== 0;
}

function showLogin(text = "") {
  dashboard.hidden = true;
  loginPanel.hidden = false;
  message(loginMessage, text);
  users = [];
  rows(byId("students"), []);
  rows(byId("events"), []);
}

async function refresh() {
  byId("admin-refresh").disabled = true;
  message(adminMessage);
  try {
    const data = await api("summary");
    loginPanel.hidden = true;
    dashboard.hidden = false;
    if (!data.configured)
      message(
        adminMessage,
        "Login audit storage is not configured. Add an Upstash Redis database to the deployment.",
      );
    users = data.users;
    byId("unique-count").textContent = String(data.unique);
    byId("total-count").textContent = String(data.total);
    const today = dayFormat.format(new Date());
    byId("today-count").textContent = String(
      users.filter(
        (user) => dayFormat.format(new Date(user.lastLogin)) === today,
      ).length,
    );
    filterStudents();
    rows(
      byId("events"),
      data.recent.map((event) => [
        event.registration,
        formatDate(event.timestamp),
      ]),
    );
    byId("event-empty").hidden = data.recent.length !== 0;
    byId("admin-updated").textContent =
      "Last refreshed " + formatDate(new Date());
  } catch (error) {
    if (error.status === 401) showLogin();
    else if (dashboard.hidden) showLogin(error.message);
    else message(adminMessage, error.message);
  } finally {
    byId("admin-refresh").disabled = false;
  }
}

byId("admin-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const submit = event.target.querySelector("[type=submit]");
  submit.disabled = true;
  message(loginMessage);
  try {
    await api("login", { key: byId("admin-key").value });
    event.target.reset();
    await refresh();
  } catch (error) {
    message(loginMessage, error.message);
  } finally {
    submit.disabled = false;
  }
});
byId("admin-refresh").addEventListener("click", refresh);
byId("student-search").addEventListener("input", filterStudents);
byId("admin-logout").addEventListener("click", async () => {
  try {
    await api("logout");
    showLogin();
  } catch (error) {
    message(adminMessage, error.message);
  }
});
refresh();
