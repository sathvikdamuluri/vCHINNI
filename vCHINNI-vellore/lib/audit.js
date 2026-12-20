import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { randomBytes } from "node:crypto";

const AUDIT_KEY = "vchinni:login-audit:v1";
const EVENT_LIMIT = 100;
let pendingWrite = Promise.resolve();

const updateAuditScript = `
local raw = redis.call("GET", KEYS[1])
local data = raw and cjson.decode(raw) or { users = {}, events = {} }
local registration = ARGV[1]
local timestamp = ARGV[2]
local user = data.users[registration] or { registration = registration, firstLogin = timestamp, count = 0 }
user.count = user.count + 1
if not user.lastLogin or timestamp > user.lastLogin then user.lastLogin = timestamp end
if timestamp < user.firstLogin then user.firstLogin = timestamp end
data.users[registration] = user
table.insert(data.events, 1, { registration = registration, timestamp = timestamp })
while #data.events > tonumber(ARGV[3]) do table.remove(data.events) end
redis.call("SET", KEYS[1], cjson.encode(data))
return 1
`;

function configuration() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url || token) {
    if (!url || !token || new URL(url).protocol !== "https:")
      throw Error("Configure the Redis HTTPS endpoint and access token.");
    return { type: "redis", url, token };
  }
  if (!process.env.VERCEL && process.env.NODE_ENV !== "production") {
    return {
      type: "file",
      path: resolve(process.env.AUDIT_FILE || ".vchinni-audit.json"),
    };
  }
  return null;
}

const emptyAudit = () => ({ users: {}, events: [] });

async function redis(config, command) {
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + config.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw Error("Login audit storage is unavailable.");
  const result = await response.json();
  if (result.error) throw Error("Login audit storage is unavailable.");
  return result.result;
}

async function readLocal(path) {
  try {
    return JSON.parse(await readFile(path, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return emptyAudit();
    throw error;
  }
}

async function writeLocal(path, registration, timestamp) {
  const data = await readLocal(path);
  const user = data.users[registration] || {
    registration,
    firstLogin: timestamp,
    count: 0,
  };
  user.count++;
  if (!user.lastLogin || timestamp > user.lastLogin) user.lastLogin = timestamp;
  if (timestamp < user.firstLogin) user.firstLogin = timestamp;
  data.users[registration] = user;
  data.events.unshift({ registration, timestamp });
  data.events = data.events.slice(0, EVENT_LIMIT);
  await mkdir(dirname(path), { recursive: true });
  const temporary = path + "." + randomBytes(6).toString("hex") + ".tmp";
  await writeFile(temporary, JSON.stringify(data), { mode: 0o600 });
  await rename(temporary, path);
}

export async function recordLogin(
  registration,
  timestamp = new Date().toISOString(),
) {
  if (!/^[A-Z0-9]{4,15}$/.test(registration)) return false;
  if ((process.env.ADMIN_KEY || "").length < 32) return false;
  const config = configuration();
  if (!config) return false;
  if (config.type === "redis") {
    await redis(config, [
      "EVAL",
      updateAuditScript,
      1,
      AUDIT_KEY,
      registration,
      timestamp,
      EVENT_LIMIT,
    ]);
  } else {
    const write = pendingWrite
      .catch(() => {})
      .then(() => writeLocal(config.path, registration, timestamp));
    pendingWrite = write;
    await write;
  }
  return true;
}

export async function auditSummary() {
  const config = configuration();
  if (!config)
    return { configured: false, users: [], recent: [], total: 0, unique: 0 };
  const raw =
    config.type === "redis" ? await redis(config, ["GET", AUDIT_KEY]) : null;
  const data =
    config.type === "redis"
      ? raw
        ? JSON.parse(raw)
        : emptyAudit()
      : await readLocal(config.path);
  const users = Object.values(data.users).sort((a, b) =>
    b.lastLogin.localeCompare(a.lastLogin),
  );
  return {
    configured: true,
    users,
    recent: Array.isArray(data.events) ? data.events.slice(0, EVENT_LIMIT) : [],
    total: users.reduce((sum, user) => sum + user.count, 0),
    unique: users.length,
  };
}
