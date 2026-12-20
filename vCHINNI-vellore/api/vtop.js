import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import {
  Portal,
  challenge,
  login,
  loadDashboard,
  getSemesters,
  loadProfile,
} from "../lib/vtop.js";
import { recordLogin } from "../lib/audit.js";

const NAME = "pulse_session";
const local = process.env.NODE_ENV !== "production" && !process.env.VERCEL;
function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw Error(
      "Live connection is disabled. Set SESSION_SECRET in the deployment settings.",
    );
  return createHash("sha256").update(secret).digest();
}
function seal(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(value)),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString(
    "base64url",
  );
}
function read(req) {
  const value = (req.headers.cookie || "")
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith(NAME + "="))
    ?.slice(NAME.length + 1);
  if (!value) return null;
  try {
    const bytes = Buffer.from(value, "base64url");
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key(),
      bytes.subarray(0, 12),
    );
    decipher.setAuthTag(bytes.subarray(12, 28));
    const payload = JSON.parse(
      Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]),
    );
    return payload.expires > Date.now() ? payload : null;
  } catch {
    return null;
  }
}
function cookie(res, value, age = 0) {
  res.setHeader(
    "Set-Cookie",
    NAME +
      "=" +
      (value ? seal(value) : "") +
      "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
      age +
      (local ? "" : "; Secure"),
  );
}
function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}
export default async function handler(req, res) {
  if (req.method !== "POST")
    return reply(res, 405, { error: "POST required." });
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host || origin !== (local ? "http://" : "https://") + host)
    return reply(res, 403, { error: "Same-origin requests only." });
  if (!(req.headers["content-type"] || "").startsWith("application/json"))
    return reply(res, 415, { error: "JSON required." });
  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    if (body.action === "logout") {
      cookie(res, null);
      return reply(res, 200, { ok: true });
    }
    key();
    if (body.action === "challenge") {
      const portal = new Portal();
      const result = await challenge(portal);
      cookie(
        res,
        {
          stage: "challenge",
          cookies: portal.cookies,
          csrf: result.csrf,
          expires: Date.now() + 300000,
        },
        300,
      );
      return reply(res, 200, { image: result.image });
    }
    const session = read(req);
    if (!session)
      return reply(res, 401, { error: "Session expired. Start again." });
    if (body.action === "login") {
      if (session.stage !== "challenge")
        return reply(res, 400, { error: "Reload the CAPTCHA first." });
      const { username, password, captcha } = body;
      if (
        typeof username !== "string" ||
        !/^[A-Za-z0-9]{4,15}$/.test(username) ||
        typeof password !== "string" ||
        !password ||
        password.length > 128 ||
        typeof captcha !== "string" ||
        !/^[a-zA-Z0-9]{1,8}$/.test(captcha)
      )
        return reply(res, 400, {
          error: "Enter valid login details and the CAPTCHA.",
        });
      // Consume the challenge before attempting authentication.
      cookie(res, null);
      const portal = new Portal(session.cookies);
      const result = await login(
        portal,
        session.csrf,
        username,
        password,
        captcha,
      );
      cookie(
        res,
        {
          stage: "authenticated",
          cookies: portal.cookies,
          ...result,
          expires: Date.now() + 1800000,
        },
        1800,
      );
      try {
        await recordLogin(username.toUpperCase());
      } catch {
        console.warn("Login audit could not be recorded.");
      }
      return reply(res, 200, { ok: true, username: username.toUpperCase() });
    }
    if (session.stage !== "authenticated")
      return reply(res, 401, { error: "Sign in first." });
    if (body.action === "semesters") {
      const portal = new Portal(session.cookies);
      const semesters = await getSemesters(portal, session);
      cookie(
        res,
        { ...session, cookies: portal.cookies },
        Math.max(1, Math.floor((session.expires - Date.now()) / 1000)),
      );
      return reply(res, 200, { semesters });
    }
    if (body.action === "profile") {
      return reply(
        res,
        200,
        await loadProfile(new Portal(session.cookies), session),
      );
    }
    if (["dashboard", "academics", "attendance"].includes(body.action)) {
      const semester = String(body.semester || "");
      if (!/^[A-Za-z0-9]{4,20}$/.test(semester))
        return reply(res, 400, {
          error: "Enter the semester ID shown in VTOP.",
        });
      const portal = new Portal(session.cookies);
      return reply(
        res,
        200,
        await loadDashboard(portal, session, semester, body.action),
      );
    }
    return reply(res, 400, { error: "Unknown action." });
  } catch (error) {
    return reply(res, 502, { error: error.message || "VTOP is unavailable." });
  }
}
