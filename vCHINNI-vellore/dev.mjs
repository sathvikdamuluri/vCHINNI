import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve, extname, sep } from "node:path";
import handler from "./api/vtop.js";
import adminHandler from "./api/admin.js";

try {
  process.loadEnvFile(".env");
} catch {}
const root = fileURLToPath(new URL("./public/", import.meta.url));
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
};
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/vtop" || url.pathname === "/api/admin") {
    if (req.method === "POST") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 10000) {
          res.writeHead(413);
          return res.end();
        }
      }
      req.body = body;
    }
    return (url.pathname === "/api/admin" ? adminHandler : handler)(req, res);
  }
  const path = resolve(
    root,
    "." + (url.pathname === "/" ? "/index.html" : url.pathname),
  );
  if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) {
    res.writeHead(403);
    return res.end();
  }
  try {
    const data = await readFile(path);
    res.setHeader(
      "Content-Type",
      types[extname(path)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(3000, "127.0.0.1", () =>
  console.log("vCHINNI — http://localhost:3000"),
);
