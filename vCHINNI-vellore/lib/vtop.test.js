import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Portal,
  getSemesters,
  loadDashboard,
  parseAttendance,
  parseCredits,
  parseExams,
  parseMarks,
  parseTimetable,
  parseProfile,
  parseProctor,
} from "./vtop.js";

const row = (cells) =>
  "<tr>" + cells.map((value) => "<td>" + value + "</td>").join("") + "</tr>";
test("attendance uses recorded attended and total class counts", () => {
  const html =
    '<table id="AttendanceDetailDataTable"><tbody>' +
    row([
      "1",
      "",
      "BCSE202L - Data Structures - Theory Only",
      "A1",
      "Faculty",
      "24",
      "32",
      "75%",
    ]) +
    "</tbody></table>";
  assert.deepEqual(parseAttendance(html), [
    {
      code: "BCSE202L",
      title: "Data Structures",
      type: "Theory Only",
      slot: "A1",
      faculty: "Faculty",
      attended: 24,
      total: 32,
    },
  ]);
  assert.throws(
    () => parseAttendance("<html>Unavailable</html>"),
    /Attendance table unavailable/,
  );
});
test("marks and credits preserve missing values", () => {
  const html =
    '<table class="customTable"><tbody><tr class="tableContent"><td>1</td><td>123</td><td>BCSE202L</td><td>Data Structures</td><td>Theory</td><td></td><td></td><td>A1</td><td></td></tr><tr class="tableContent"><td><table class="customTable-level1"><tbody><tr class="tableContent-level1"><td>1</td><td>CAT 1</td><td>50</td><td>15</td><td></td><td>40</td><td>12</td></tr></tbody></table></td></tr></tbody></table>';
  assert.equal(parseMarks(html)[0].assessments[0].weighted, 12);
  const credits =
    '<div class="list-group-item"><span class="card-title">Current CGPA</span><span class="fontcolor3"><span>8.75</span></span></div>';
  assert.deepEqual(parseCredits(credits), { cgpa: 8.75 });
});
test("timetable preserves registered courses and recognizes weekday rows", () => {
  const html =
    '<table class="table"><tbody>' +
    row([
      "1",
      "",
      "BCSE202L Data Structures",
      "3 0 0 0 3",
      "Core",
      "",
      "ID",
      "A1-SJT401",
      "Faculty",
    ]) +
    "</tbody></table><table>" +
    row(["MON", "A1-BCSE202L-TH-SJT401"]) +
    "</table>";
  const tt = parseTimetable(html);
  assert.equal(tt.courses[0].code, "BCSE202L");
  assert.equal(tt.days.Monday[0].code, "BCSE202L");
  assert.equal(tt.gridAvailable, true);
});
test("exam records keep the exam group and seat", () => {
  const html =
    '<table class="customTable"><tr><td>FAT</td></tr><tr class="tableContent">' +
    [
      "1",
      "BCSE202L",
      "Data Structures",
      "",
      "ID",
      "A1",
      "08-Jan-2027",
      "FN",
      "09:00",
      "09:30",
      "SJT401",
      "R1",
      "23",
    ]
      .map((value) => "<td>" + value + "</td>")
      .join("") +
    "</tr></table>";
  assert.equal(parseExams(html)[0].seat, "23");
  assert.equal(parseExams(html)[0].type, "FAT");
});
test("academic browsing loads marks, credits and exams for the selected semester only", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([url.pathname, options.body.get("semesterSubId")]);
    return new Response("<html></html>");
  });
  const result = await loadDashboard(
    new Portal(),
    { authorizedID: "example", csrf: "example" },
    "VL20252601",
    "academics",
  );
  assert.deepEqual(calls, [
    ["/vtop/examinations/doStudentMarkView", "VL20252601"],
    ["/vtop/get/dashboard/current/cgpa/credits", "VL20252601"],
    ["/vtop/examinations/doSearchExamScheduleForStudent", "VL20252601"],
  ]);
  assert.deepEqual(Object.keys(result.errors).sort(), [
    "credits",
    "exams",
    "marks",
  ]);
});
test("timetable reads distinct theory and lab headers, rowspans, and adjacent lab periods", () => {
  const registered =
    '<table class="table"><tbody>' +
    row([
      "1",
      "",
      "BCSE202L - Data Structures ( Theory Only )",
      "3 0 0 0 3",
      "Core",
      "",
      "ID1",
      "A1-SJT401",
      "Faculty",
    ]) +
    row([
      "2",
      "",
      "BCSE202P - Data Structures Lab ( Lab Only )",
      "0 0 2 0 1",
      "Core",
      "",
      "ID2",
      "L1+L2-SJT308",
      "Faculty",
    ]) +
    "</tbody></table>";
  const grid =
    '<table><tr><td rowspan="2">THEORY</td><td>Start</td><td>08:00</td><td>08:55</td><td>09:50</td></tr>' +
    "<tr><td>End</td><td>08:50</td><td>09:45</td><td>10:40</td></tr>" +
    '<tr><td rowspan="2">LAB</td><td>Start</td><td>08:00</td><td>08:50</td><td>09:50</td></tr>' +
    "<tr><td>End</td><td>08:50</td><td>09:40</td><td>10:40</td></tr>" +
    '<tr><td rowspan="2">MON</td><td>Theory</td><td>-</td><td>-</td><td>A1-BCSE202L-TH-SJT401-PGF</td></tr>' +
    "<tr><td>Lab</td><td>L1-BCSE202P-LO-SJT308</td><td>L2-BCSE202P-LO-SJT308</td><td>-</td></tr></table>";
  const result = parseTimetable(registered + grid);
  assert.deepEqual(
    result.days.Monday.map((c) => [c.slot, c.startTime, c.endTime, c.venue]),
    [
      ["L1+L2", "08:00", "09:40", "SJT308"],
      ["A1", "09:50", "10:40", "SJT401"],
    ],
  );
  assert.equal(result.days.Monday[1].title, "Data Structures");
  assert.equal(result.courses[1].meetings[0].time, "08:00–09:40");
});
test("student and proctor parsers allow only the requested profile fields", () => {
  const student =
    "<table>" +
    row(["STUDENT NAME", "Sample Student", "Register No", "24DEM0001"]) +
    row(["Programme", "B.Tech"]) +
    row(["School Name", "Sample School"]) +
    row(["Block Name", "A Block"]) +
    row(["Room No", "101"]) +
    row(["Mess Information", "Vegetarian Central Mess"]) +
    row(["Aadhaar Number", "sample"]) +
    "</table>";
  assert.deepEqual(parseProfile(student), {
    name: "Sample Student",
    registration: "24DEM0001",
    programme: "B.Tech",
    school: "Sample School",
    hostelBlock: "A Block",
    room: "101",
    mess: "Vegetarian Central Mess",
  });
  const proctor =
    "<table>" +
    row(["Name", "Sample Faculty"]) +
    row(["Designation", "Professor"]) +
    row(["Cabin No", "SJT 210"]) +
    row(["E-Mail ID", "sample@example.com"]) +
    "</table>";
  assert.deepEqual(parseProctor(proctor), {
    name: "Sample Faculty",
    designation: "Professor",
    cabin: "SJT 210",
    email: "sample@example.com",
  });
});
test("attendance semester browsing only requests attendance", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push([url.pathname, options.body.get("semesterSubId")]);
    return new Response(
      '<table id="AttendanceDetailDataTable"><tbody></tbody></table>',
    );
  });
  const result = await loadDashboard(
    new Portal(),
    { authorizedID: "example", csrf: "example" },
    "VL20252601",
    "attendance",
  );
  assert.deepEqual(calls, [
    ["/vtop/processViewStudentAttendance", "VL20252601"],
  ]);
  assert.deepEqual(result, { attendance: [], errors: {} });
});
test("semester discovery supports alternate selectors and removes duplicate options", async () => {
  const portal = {
    html: async () =>
      '<select name="semSubId"><option value="">Select Semester</option><option value="VL20252601">Fall 2025–26</option></select><select id="semesterId"><option value="VL20252601">Fall 2025–26</option><option value="VL20252605">Winter 2025–26</option></select>',
  };
  assert.deepEqual(
    await getSemesters(portal, { authorizedID: "example", csrf: "example" }),
    [
      { id: "VL20252601", label: "Fall 2025–26" },
      { id: "VL20252605", label: "Winter 2025–26" },
    ],
  );
});
