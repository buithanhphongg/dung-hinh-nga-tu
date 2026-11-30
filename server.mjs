import { spawn } from "node:child_process";
import { createReadStream, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { assessment, ClientError, parsePlayer, playerCookie } from "./assessment.mjs";

const publicDir = fileURLToPath(new URL("./public/", import.meta.url));
const path = process.env.QUIZ_DB_PATH || fileURLToPath(new URL("./data/quiz.sqlite", import.meta.url));
if (path !== ":memory:") mkdirSync(dirname(resolve(path)), { recursive: true });
const db = new DatabaseSync(path);
db.exec("PRAGMA busy_timeout = 3000; PRAGMA journal_mode = WAL;");
db.exec(readFileSync(new URL("./drizzle/0001_create_assessment_attempts.sql", import.meta.url), "utf8"));

const store = {
  get: (sql, ...params) => db.prepare(sql).get(...params),
  run: (sql, ...params) => db.prepare(sql).run(...params).changes,
};

function checkRequestOrigin(req) {
  const { origin, host } = req.headers;
  if (req.headers["sec-fetch-site"] === "cross-site") throw new ClientError(403, "Chỉ gửi bài từ trang bài đánh giá.");
  if (!origin) return;
  let valid = false;
  try {
    const url = new URL(origin);
    valid = (url.protocol === "http:" || url.protocol === "https:") && url.host === host;
  } catch {
    // A malformed Origin is not a request from this site.
  }
  if (!valid) throw new ClientError(403, "Chỉ gửi bài từ trang bài đánh giá.");
}

async function jsonBody(req) {
  const mediaType = req.headers["content-type"]?.split(";")[0].trim();
  if (mediaType !== "application/json") throw new ClientError(415, "Yêu cầu phải có nội dung JSON.");
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2048) throw new ClientError(413, "Nội dung yêu cầu quá lớn.");
    chunks.push(chunk);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (data === null || typeof data !== "object" || Array.isArray(data)) throw new Error();
    return data;
  } catch {
    throw new ClientError(400, "Dữ liệu gửi lên không hợp lệ.");
  }
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(payload));
}

const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};

function staticFile(req, res, pathname) {
  if (req.method !== "GET" && req.method !== "HEAD") throw new ClientError(405, "Phương thức không được hỗ trợ.");
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  const type = contentTypes[extname(relative)];
  if (!type || !/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(relative)) {
    throw new ClientError(404, "Không tìm thấy trang.");
  }
  const file = resolve(publicDir, relative);
  const info = statSync(file, { throwIfNoEntry: false });
  if (!info?.isFile()) throw new ClientError(404, "Không tìm thấy trang.");
  res.writeHead(200, { "Content-Type": type, "Content-Length": info.size, "Cache-Control": "no-cache" });
  if (req.method === "HEAD") {
    res.end();
  } else {
    const stream = createReadStream(file);
    stream.on("error", (error) => res.destroy(error));
    stream.pipe(res);
  }
}

const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  try {
    const { pathname } = new URL(req.url, "http://localhost");
    if (!pathname.startsWith("/api/")) {
      staticFile(req, res, pathname);
      return;
    }
    const method = req.method;
    const player = parsePlayer(req.headers.cookie);
    if (method === "GET" && pathname === "/api/assessment") {
      sendJson(res, 200, await assessment.status(store, player));
    } else if (method === "POST" && pathname === "/api/start") {
      checkRequestOrigin(req);
      const body = await jsonBody(req);
      const { id, view } = await assessment.start(store, player, body);
      if (!player) res.setHeader("Set-Cookie", playerCookie(id, req.socket.encrypted));
      sendJson(res, 200, view);
    } else if (method === "POST" && pathname === "/api/answer") {
      checkRequestOrigin(req);
      const body = await jsonBody(req);
      sendJson(res, 200, await assessment.answer(store, player, body));
    } else {
      throw new ClientError(404, "Không tìm thấy chức năng.");
    }
  } catch (error) {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    if (error instanceof ClientError) {
      sendJson(res, error.status, { error: error.message });
    } else {
      console.error(error);
      sendJson(res, 500, { error: "Máy chủ gặp lỗi. Hãy thử lại sau." });
    }
  }
});

const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 4175);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be between 1 and 65535.");
server.listen(port, host, () => {
  console.log(`Dừng hình ở ngã tư: http://${host}:${port}`);
  if (process.argv.includes("--open") && process.platform === "win32" && host === "127.0.0.1") {
    const browser = spawn("cmd.exe", ["/d", "/c", "start", "", `http://127.0.0.1:${port}`], {
      windowsHide: true,
      stdio: "ignore",
    });
    browser.on("error", () => console.error("Hãy mở địa chỉ trên bằng trình duyệt."));
    browser.unref();
  }
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => db.close()));
}
