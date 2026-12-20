import * as cheerio from "cheerio";

export const ORIGIN = "https://vtop.vit.ac.in";
const clean = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
const num = (value) =>
  clean(value) && Number.isFinite(Number(clean(value)))
    ? Number(clean(value))
    : null;

export class Portal {
  constructor(cookies = {}) {
    this.cookies = { ...cookies };
  }
  async request(path, form, depth = 0) {
    const url = new URL(path, ORIGIN);
    if (url.origin !== ORIGIN || depth > 5)
      throw Error("Unexpected portal redirect.");
    const headers = {
      Accept: "text/html,application/xhtml+xml",
      "User-Agent": "Mozilla/5.0",
      Referer: ORIGIN + "/vtop/open/page",
    };
    headers.Cookie = Object.entries(this.cookies)
      .map((pair) => pair.join("="))
      .join("; ");
    if (form) headers["Content-Type"] = "application/x-www-form-urlencoded";
    const response = await fetch(url, {
      method: form ? "POST" : "GET",
      headers,
      body: form ? new URLSearchParams(form) : undefined,
      redirect: "manual",
      signal: AbortSignal.timeout(18000),
    });
    for (const entry of response.headers.getSetCookie()) {
      const [cookie] = entry.split(";");
      const i = cookie.indexOf("=");
      if (i > 0) this.cookies[cookie.slice(0, i)] = cookie.slice(i + 1);
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const next = response.headers.get("location");
      if (!next) throw Error("Portal redirect had no destination.");
      return this.request(
        new URL(next, url).href,
        [307, 308].includes(response.status) ? form : undefined,
        depth + 1,
      );
    }
    if (!response.ok)
      throw Error("VTOP returned HTTP " + response.status + ".");
    return response;
  }
  async html(path, form) {
    return (await this.request(path, form)).text();
  }
}

export async function challenge(portal) {
  let $ = cheerio.load(await portal.html("/vtop/prelogin/setup"));
  const csrf = $("#stdForm input[name=_csrf]").val();
  if (!csrf) throw Error("VTOP student setup is unavailable.");
  await portal.html("/vtop/prelogin/setup", { _csrf: csrf, flag: "VTOP" });
  $ = cheerio.load(await portal.html("/vtop/login"));
  const token = $("#vtopLoginForm input[name=_csrf]").val();
  let image = $("#captchaBlock img").attr("src");
  if (!image || !token)
    throw Error(
      "VTOP requires a sign-in method this app cannot display. Use the official portal.",
    );
  if (!image.startsWith("data:image/")) {
    const result = await portal.request(image);
    const type = result.headers.get("content-type") || "image/jpeg";
    if (!/^image\/(png|jpeg|gif|webp)$/.test(type))
      throw Error("Unexpected CAPTCHA format.");
    image =
      "data:" +
      type +
      ";base64," +
      Buffer.from(await result.arrayBuffer()).toString("base64");
  }
  return { image, csrf: token };
}

export async function login(portal, csrf, username, password, captcha) {
  let html = await portal.html("/vtop/login", {
    _csrf: csrf,
    username,
    password,
    captchaStr: captcha,
  });
  let $ = cheerio.load(html);
  const id = () =>
    $(
      "#authorizedID, #authorizedidx, input[name=authorizedid], input[name=authorizedID]",
    )
      .first()
      .val();
  if (!id() && !$("#vtopLoginForm").length) {
    html = await portal.html("/vtop/open/page");
    $ = cheerio.load(html);
  }
  const authorizedID = id();
  const nextCsrf =
    $("input[name=_csrf]").first().val() ||
    $("meta[name=_csrf]").attr("content");
  if (!authorizedID || !nextCsrf)
    throw Error(
      "VTOP did not authorize this login. Check your details, reload the CAPTCHA, or sign in on the official portal.",
    );
  return { authorizedID, csrf: nextCsrf };
}

export async function getSemesters(portal, session) {
  const html = await portal.html("/vtop/academics/common/StudentAttendance", {
    authorizedID: session.authorizedID,
    _csrf: session.csrf,
    verifyMenu: "true",
    nocache: String(Date.now()),
  });
  const $ = cheerio.load(html);
  const options = $(
    "select[name=semesterSubId], select#semesterSubId, select[name=semesterId], select#semesterId, select[name=semSubId], select#semSubId",
  )
    .find("option")
    .toArray();
  const semesters = options
    .map((option) => ({
      id: $(option).attr("value"),
      label: clean($(option).text()),
    }))
    .filter(
      (option) =>
        /^[A-Za-z0-9]{4,20}$/.test(option.id || "") &&
        !/^select/i.test(option.label),
    );
  return [...new Map(semesters.map((option) => [option.id, option])).values()];
}

function rows($, selector) {
  return $(selector)
    .toArray()
    .map((row) =>
      $(row)
        .children("td")
        .toArray()
        .map((cell) => clean($(cell).text())),
    );
}
export function parseAttendance(html) {
  const $ = cheerio.load(html);
  const table = $("#AttendanceDetailDataTable");
  if (!table.length)
    throw Error("Attendance table unavailable for this semester.");
  return rows($, "#AttendanceDetailDataTable tbody tr")
    .filter((c) => c.length >= 8 && num(c[5]) !== null && num(c[6]) !== null)
    .map((c) => {
      const match = c[2].match(/^([A-Z0-9]+)\s*-\s*(.+)$/i);
      const type =
        c[2].match(
          /-\s*(Theory Only|Lab Only|Soft Skill|Embedded Lab|Embedded Theory)$/i,
        )?.[1] || "";
      return {
        code: match?.[1] || c[2],
        title: (match?.[2] || c[2]).replace(
          /\s*-\s*(Theory Only|Lab Only|Soft Skill|Embedded Lab|Embedded Theory)$/i,
          "",
        ),
        type,
        slot: c[3],
        faculty: c[4],
        attended: num(c[5]),
        total: num(c[6]),
      };
    });
}
const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function tableGrid($, table) {
  const occupied = new Map();
  const grid = [];
  $(table)
    .children("tr,thead,tbody,tfoot")
    .each((_, section) => {
      const rowElements = $(section).is("tr")
        ? [section]
        : $(section).children("tr").toArray();
      for (const row of rowElements) {
        const inherited = [...occupied.values()].filter(
          (cell) => cell.until >= grid.length,
        );
        const cells = [...new Set(inherited)];
        const own = [];
        let column = 0;
        for (const element of $(row).children("td,th").toArray()) {
          while (occupied.get(column)?.until >= grid.length) column++;
          const span = Math.max(1, Number($(element).attr("colspan")) || 1);
          const height = Math.max(1, Number($(element).attr("rowspan")) || 1);
          const cell = {
            value: clean($(element).text()),
            column,
            span,
            until: grid.length + height - 1,
          };
          own.push(cell);
          cells.push(cell);
          for (let offset = 0; offset < span; offset++)
            occupied.set(column + offset, cell);
          column += span;
        }
        grid.push({ cells, own });
      }
    });
  return grid;
}

function clock(value) {
  const match = value.match(/^(\d{1,2})[:.](\d{2})\s*(AM|PM)?$/i);
  if (!match) return "";
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || hour > 23) return "";
  if (match[3]) hour = (hour % 12) + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
}
const minutes = (time) =>
  time ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) : Infinity;

function timetableHeaders(grid) {
  const timing = {
    theory: { start: {}, end: {} },
    lab: { start: {}, end: {} },
  };
  const encountered = new Set();
  let lastType = "theory";
  for (const row of grid) {
    const boundary = row.cells.find((cell) =>
      /^(?:start|end)(?:\s+time)?$/i.test(cell.value),
    );
    if (!boundary) continue;
    const explicit = row.cells.find((cell) =>
      /^(?:theory|lab)(?:\s+hours)?$/i.test(cell.value),
    );
    const edge = /^start/i.test(boundary.value) ? "start" : "end";
    const type = explicit
      ? /^lab/i.test(explicit.value)
        ? "lab"
        : "theory"
      : edge === "start" && encountered.has(lastType)
        ? "lab"
        : lastType;
    if (edge === "start") encountered.add(type);
    lastType = type;
    for (const cell of row.own) {
      const time = clock(cell.value);
      if (!time) continue;
      for (let column = cell.column; column < cell.column + cell.span; column++)
        timing[type][edge][column] = time;
    }
  }
  return timing;
}

function mergeLabs(classes) {
  const sorted = [...classes].sort(
    (a, b) => minutes(a.startTime) - minutes(b.startTime),
  );
  const result = [];
  for (const item of sorted) {
    const previous = result.at(-1);
    const gap = previous
      ? minutes(item.startTime) - minutes(previous.endTime)
      : Infinity;
    if (
      previous &&
      previous.kind === "lab" &&
      item.kind === "lab" &&
      previous.code === item.code &&
      previous.venue === item.venue &&
      gap >= 0 &&
      gap <= 10 &&
      item.startTime &&
      item.endTime &&
      previous.endTime
    ) {
      previous.slot += "+" + item.slot;
      previous.endTime = item.endTime;
      previous.time = previous.startTime + "–" + previous.endTime;
    } else {
      result.push({ ...item });
    }
  }
  return result;
}

export function parseTimetable(html) {
  const $ = cheerio.load(html);
  const courses = rows($, "table.table tbody tr")
    .filter((c) => c.length >= 9 && /^[A-Z]{2,}\d/.test(c[2]))
    .map((c) => ({
      code: c[2].match(/^[A-Z0-9]+/)[0],
      title: c[2]
        .replace(/^[A-Z0-9]+\s*[-–]?\s*/, "")
        .replace(
          /\s*\(\s*(?:Theory Only|Lab Only|Embedded Theory|Embedded Lab|Soft Skill)\s*\)\s*$/i,
          "",
        ),
      slot: c[7],
      faculty: c[8],
      credits: c[3],
      kind:
        /\b(?:lab only|embedded lab)\b/i.test(c[2]) || /^\s*L\d/i.test(c[7])
          ? "lab"
          : "theory",
    }));
  const schedule = Object.fromEntries(weekdays.map((day) => [day, []]));
  let dayRows = 0;
  $("table").each((_, table) => {
    const grid = tableGrid($, table);
    const timing = timetableHeaders(grid);
    for (const row of grid) {
      const day = weekdays.find((name) =>
        row.cells.some((cell) =>
          new RegExp(
            "^" + name.slice(0, 3) + "(?:" + name.slice(3) + ")?$",
            "i",
          ).test(cell.value),
        ),
      );
      if (!day) continue;
      dayRows++;
      for (const cell of row.own) {
        const value = cell.value;
        const matching = courses.filter((c) =>
          new RegExp("\\b" + c.code + "\\b").test(value),
        );
        if (!matching.length) continue;
        const codeAt = value.indexOf(matching[0].code);
        const slot = value
          .slice(0, codeAt)
          .replace(/[\s\-–]+$/, "")
          .trim();
        const suffix = value
          .slice(codeAt + matching[0].code.length)
          .replace(/^[\s\-–]+/, "");
        const components = suffix.split(/\s*[-–]\s*/);
        const venue =
          components.find((part) =>
            /^(?:[A-Z]{1,}\s*)?\d{2,}[A-Z]?$/.test(part),
          ) ||
          components[1] ||
          "";
        const kind =
          row.cells.some((c) => /^lab$/i.test(c.value)) || /^L\d/i.test(slot)
            ? "lab"
            : "theory";
        const course = matching.find((c) => c.kind === kind) || matching[0];
        const startTime = timing[kind].start[cell.column] || "";
        const endTime = timing[kind].end[cell.column + cell.span - 1] || "";
        const item = {
          title: course.title,
          code: course.code,
          slot,
          venue,
          kind,
          startTime,
          endTime,
          time: startTime && endTime ? startTime + "–" + endTime : startTime,
        };
        if (
          !schedule[day].some(
            (existing) =>
              existing.code === item.code &&
              existing.slot === item.slot &&
              existing.startTime === item.startTime,
          )
        )
          schedule[day].push(item);
      }
    }
  });
  for (const day of weekdays) schedule[day] = mergeLabs(schedule[day]);
  for (const course of courses) {
    course.meetings = weekdays.flatMap((day) =>
      schedule[day]
        .filter(
          (item) => item.code === course.code && item.kind === course.kind,
        )
        .map((item) => ({ day, slot: item.slot, time: item.time })),
    );
  }
  if (!courses.length && !Object.values(schedule).some((v) => v.length))
    throw Error("Timetable format was not recognized.");
  return {
    courses,
    days: schedule,
    gridAvailable: dayRows > 0 && Object.values(schedule).some((v) => v.length),
  };
}
export function parseMarks(html) {
  const $ = cheerio.load(html);
  if (!$("table.customTable").length)
    throw Error("Marks table unavailable for this semester.");
  const courses = [];
  $("table.customTable > tbody > tr.tableContent").each((_, row) => {
    const c = $(row)
      .children("td")
      .toArray()
      .map((cell) => clean($(cell).text()));
    if (c.length < 9) return;
    const assessments = $(row)
      .next("tr.tableContent")
      .find("table.customTable-level1 > tbody > tr.tableContent-level1")
      .toArray()
      .map((r) => {
        const values = $(r)
          .children("td")
          .toArray()
          .map((cell) => clean($(cell).text()));
        return {
          title: values[1],
          max: num(values[2]),
          score: num(values[5]),
          weight: num(values[3]),
          weighted: num(values[6]),
        };
      });
    courses.push({ code: c[2], title: c[3], type: c[4], assessments });
  });
  return courses;
}
export function parseCredits(html) {
  const $ = cheerio.load(html);
  const result = {};
  $(".list-group-item").each((_, el) => {
    const label = clean($(el).find("span.card-title").text());
    const value = num($(el).find("span.fontcolor3 span").text());
    if (label.includes("Total Credits Required")) result.required = value;
    else if (label.includes("Earned Credits")) result.earned = value;
    else if (label.includes("Current CGPA")) result.cgpa = value;
  });
  if (!Object.keys(result).length) throw Error("CGPA summary unavailable.");
  return result;
}
export function parseExams(html) {
  const $ = cheerio.load(html);
  if (!$("table.customTable").length)
    throw Error("Exam schedule unavailable for this semester.");
  let type = "";
  const exams = [];
  $("table.customTable tr").each((_, row) => {
    const c = $(row)
      .children("td")
      .toArray()
      .map((cell) => clean($(cell).text()));
    if (c.length === 1) type = c[0];
    if (c.length >= 13 && $(row).hasClass("tableContent"))
      exams.push({
        type,
        code: c[1],
        title: c[2],
        date: c[6],
        reporting: c[8],
        time: c[9],
        venue: c[10],
        seat: c[12],
      });
  });
  return exams;
}

function labeledFields(html, aliases) {
  const $ = cheerio.load(html);
  const normalized = (value) =>
    clean(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const lookup = new Map();
  for (const [key, labels] of Object.entries(aliases)) {
    labels.forEach((label, priority) =>
      lookup.set(normalized(label), { key, priority }),
    );
  }
  const data = {};
  const priorities = {};
  const record = (field, cell) => {
    if (
      !field ||
      !cell ||
      (data[field.key] && priorities[field.key] <= field.priority)
    )
      return;
    const valueCell = $(cell);
    const value =
      clean(valueCell.text()) ||
      clean(valueCell.find("input:not([type=hidden]),textarea").first().val());
    const other = lookup.get(normalized(value));
    if (value && (!other || other.key === field.key)) {
      data[field.key] = value;
      priorities[field.key] = field.priority;
    }
  };
  $("tr").each((_, row) => {
    const cells = $(row).children("th,td").toArray();
    const labels = cells.map((cell) => lookup.get(normalized($(cell).text())));
    if (
      cells.length >= 2 &&
      labels.every(Boolean) &&
      new Set(labels.map((field) => field.key)).size === cells.length
    ) {
      const values = $(row).next("tr").children("td").toArray();
      if (values.length === cells.length)
        labels.forEach((field, index) => record(field, values[index]));
      return;
    }
    for (let index = 0; index < cells.length - 1; index++) {
      record(labels[index], cells[index + 1]);
    }
  });
  return data;
}

export function parseProfile(html) {
  const fields = labeledFields(html, {
    name: ["student name", "name of student", "name"],
    registration: [
      "registration number",
      "register number",
      "registration no",
      "register no",
      "roll no",
      "reg no",
      "reg number",
    ],
    programme: [
      "programme",
      "program",
      "programme name",
      "program name",
      "programme course",
      "programme and branch",
      "degree",
    ],
    branch: [
      "branch",
      "branch name",
      "specialization",
      "specialisation",
      "programme branch",
    ],
    school: ["school", "school name", "school of study"],
    email: [
      "vit email",
      "vit email id",
      "vit mail id",
      "student email",
      "student email id",
      "vit student email id",
      "email id",
      "email",
    ],
    batch: ["batch", "admission year", "year of admission", "admission batch"],
    hostelStatus: [
      "hosteller",
      "hostel status",
      "hosteller day scholar",
      "hosteller dayboarder",
      "hosteller day boarder",
      "residence type",
    ],
    hostelBlock: [
      "block name",
      "hostel block",
      "hostel name",
      "hostel block name",
    ],
    room: ["room no", "room number", "hostel room no", "hostel room number"],
    mess: ["mess information", "mess info", "mess type", "mess name", "mess"],
  });
  if (!Object.keys(fields).length)
    throw Error("Student profile details are unavailable.");
  return fields;
}

export function parseProctor(html) {
  const fields = labeledFields(html, {
    name: ["proctor name", "faculty name", "employee name", "name"],
    designation: ["designation", "faculty designation", "proctor designation"],
    school: ["school", "school name", "department", "department name"],
    cabin: [
      "cabin",
      "cabin number",
      "cabin no",
      "office",
      "office location",
      "cabin location",
    ],
    email: [
      "email",
      "email id",
      "e mail",
      "e mail id",
      "official email",
      "email address",
    ],
    phone: [
      "phone",
      "phone no",
      "phone number",
      "mobile",
      "mobile no",
      "mobile number",
      "contact number",
      "contact no",
      "mobile number india",
    ],
  });
  if (!Object.keys(fields).length)
    throw Error("Proctor details are unavailable.");
  return fields;
}

export async function loadProfile(portal, session) {
  const form = {
    authorizedID: session.authorizedID,
    _csrf: session.csrf,
    verifyMenu: "true",
    nocache: String(Date.now()),
  };
  const tasks = [
    ["student", "/vtop/studentsRecord/StudentProfileAllView", parseProfile],
    ["proctor", "/vtop/proctor/viewProctorDetails", parseProctor],
  ];
  return loadSections(portal, form, tasks);
}

export async function loadDashboard(
  portal,
  session,
  semester,
  scope = "dashboard",
) {
  const base = {
    authorizedID: session.authorizedID,
    _csrf: session.csrf,
    semesterSubId: semester,
    x: String(Date.now()),
  };
  const tasks = [
    ["attendance", "/vtop/processViewStudentAttendance", parseAttendance],
    ["timetable", "/vtop/processViewTimeTable", parseTimetable],
    ["marks", "/vtop/examinations/doStudentMarkView", parseMarks],
    ["credits", "/vtop/get/dashboard/current/cgpa/credits", parseCredits],
    ["exams", "/vtop/examinations/doSearchExamScheduleForStudent", parseExams],
  ].filter(
    ([key]) =>
      scope === "dashboard" ||
      (scope === "academics" && ["marks", "credits", "exams"].includes(key)) ||
      (scope === "attendance" && key === "attendance"),
  );
  return loadSections(portal, base, tasks);
}

async function loadSections(portal, form, tasks) {
  const data = { errors: {} };
  // Each read-only request has its own copy of the upstream session cookies.
  const result = await Promise.allSettled(
    tasks.map(async ([key, path, parse]) => {
      const isolated = new Portal(portal.cookies);
      const html = await isolated.html(path, form);
      if (/id=["']vtopLoginForm/i.test(html))
        throw Error("VTOP session expired. Sign in again.");
      return [key, parse(html)];
    }),
  );
  result.forEach((entry, index) => {
    if (entry.status === "fulfilled") data[entry.value[0]] = entry.value[1];
    else data.errors[tasks[index][0]] = entry.reason.message;
  });
  return data;
}
