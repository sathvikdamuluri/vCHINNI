import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { auditSummary } from "../lib/audit.js";

const COOKIE = "vchinni_admin";
const MAX_AGE = 3600;
const isLocal = () =>
  !process.env.VERCEL && process.env.NODE_ENV !== "production";
const adminKey = () => process.env.ADMIN_KEY || "";

function reply(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

function equal(first, second) {
  return timingSafeEqual(
    createHash("sha256").update(first).digest(),
    createHash("sha256").update(second).digest(),
  );
}

function signature(value) {
  return createHmac("sha256", adminKey())
    .update("vchinni-admin:" + value)
    .digest("base64url");
}

function setSession(res, session = "") {
  res.setHeader(
    "Set-Cookie",
    COOKIE +
      "=" +
      session +
      "; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=" +
      (session ? MAX_AGE : 0) +
      (isLocal() ? "" : "; Secure"),
  );
}

function authenticated(req) {
  const cookie = (req.headers.cookie || "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(COOKIE + "="));
  if (!cookie) return false;
  const [expires, nonce, provided, extra] = cookie
    .slice(COOKIE.length + 1)
    .split(".");
  if (
    extra ||
    !expires ||
    !nonce ||
    !provided ||
    !/^\d+$/.test(expires) ||
    Number(expires) <= Date.now()
  )
    return false;
  return equal(provided, signature(expires + "." + nonce));
}

export default async function handler(req, res) {
  if (req.method !== "POST")
    return reply(res, 405, { error: "POST required." });
  const host = req.headers.host;
  const origin = req.headers.origin;
  if (!host || origin !== (isLocal() ? "http://" : "https://") + host)
    return reply(res, 403, { error: "Same-origin requests only." });
  if (!(req.headers["content-type"] || "").startsWith("application/json"))
    return reply(res, 415, { error: "JSON required." });
  if (adminKey().length < 32)
    return reply(res, 503, {
      error:
        "Set ADMIN_KEY in your private environment settings to enable administrator access.",
    });
  try {
    const body =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    if (body.action === "login") {
      if (
        typeof body.key !== "string" ||
        body.key.length > 512 ||
        !equal(body.key, adminKey())
      )
        return reply(res, 401, { error: "Incorrect administrator key." });
      const value =
        Date.now() +
        MAX_AGE * 1000 +
        "." +
        randomBytes(16).toString("base64url");
      setSession(res, value + "." + signature(value));
      return reply(res, 200, { ok: true });
    }
    if (body.action === "logout") {
      setSession(res);
      return reply(res, 200, { ok: true });
    }
    if (!authenticated(req))
      return reply(res, 401, { error: "Administrator sign-in required." });
    if (body.action === "summary") return reply(res, 200, await auditSummary());
    return reply(res, 400, { error: "Unknown action." });
  } catch {
    return reply(res, 503, {
      error: "Login audit is temporarily unavailable.",
    });
  }
}
