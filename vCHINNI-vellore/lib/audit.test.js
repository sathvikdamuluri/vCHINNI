import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { auditSummary, recordLogin } from "./audit.js";
import adminHandler from "../api/admin.js";

function request(action, extras = {}, cookie = "") {
  const req = {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "content-type": "application/json",
      cookie,
    },
    body: { action, ...extras },
  };
  const result = { headers: {} };
  const res = {
    setHeader(name, value) {
      result.headers[name] = value;
    },
    end(value) {
      result.status = this.statusCode;
      result.data = JSON.parse(value);
    },
  };
  return adminHandler(req, res).then(() => result);
}

test("login audit persists concurrent sign-ins and restricts it to authenticated administrators", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "vchinni-audit-test-"));
  const names = [
    "ADMIN_KEY",
    "AUDIT_FILE",
    "VERCEL",
    "NODE_ENV",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_URL",
    "KV_REST_API_TOKEN",
  ];
  const previous = Object.fromEntries(
    names.map((name) => [name, process.env[name]]),
  );
  for (const name of names) delete process.env[name];
  const key = "fixture-admin-key-for-testing-only-123456789";
  process.env.ADMIN_KEY = key;
  process.env.AUDIT_FILE = join(directory, "audit.json");
  t.after(async () => {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
    await rm(directory, { recursive: true, force: true });
  });

  await Promise.all([
    recordLogin("24DEM0001", "2026-12-20T12:00:00.000Z"),
    recordLogin("24DEM0001", "2026-12-20T13:00:00.000Z"),
    recordLogin("24DEM0002", "2026-12-20T14:00:00.000Z"),
  ]);
  const summary = await auditSummary();
  assert.equal(summary.total, 3);
  assert.equal(summary.unique, 2);
  assert.equal(summary.users[1].count, 2);
  assert.equal(summary.users[1].firstLogin, "2026-12-20T12:00:00.000Z");
  assert.equal(summary.recent[0].registration, "24DEM0002");
  const saved = JSON.parse(await readFile(process.env.AUDIT_FILE, "utf8"));
  assert.deepEqual(Object.keys(saved.events[0]).sort(), [
    "registration",
    "timestamp",
  ]);
  assert.deepEqual(Object.keys(saved.users["24DEM0001"]).sort(), [
    "count",
    "firstLogin",
    "lastLogin",
    "registration",
  ]);

  assert.equal((await request("summary")).status, 401);
  assert.equal((await request("login", { key: "invalid" })).status, 401);
  const signedIn = await request("login", { key });
  assert.equal(signedIn.status, 200);
  const cookie = signedIn.headers["Set-Cookie"].split(";")[0];
  assert.equal((await request("summary", {}, cookie)).data.unique, 2);
  assert.equal((await request("summary", {}, cookie + "tampered")).status, 401);
  assert.match(
    (await request("logout", {}, cookie)).headers["Set-Cookie"],
    /Max-Age=0/,
  );
});
