import { assessment, ClientError, parsePlayer, playerCookie } from "./assessment.mjs";
import { assets } from "./web-assets.mjs";

const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
};

function checkRequestOrigin(request, url) {
  const origin = request.headers.get("Origin");
  if (request.headers.get("Sec-Fetch-Site") === "cross-site" || (origin && origin !== url.origin)) {
    throw new ClientError(403, "Chỉ gửi bài từ trang bài đánh giá.");
  }
}

async function jsonBody(request) {
  const mediaType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") throw new ClientError(415, "Yêu cầu phải có nội dung JSON.");

  const bytes = new Uint8Array(2048);
  let size = 0;
  if (request.body) {
    const reader = request.body.getReader();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (size + value.length > bytes.length) {
          await reader.cancel();
          throw new ClientError(413, "Nội dung yêu cầu quá lớn.");
        }
        bytes.set(value, size);
        size += value.length;
      }
    } finally {
      reader.releaseLock();
    }
  }
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes.subarray(0, size)));
    if (body === null || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new ClientError(400, "Dữ liệu gửi lên không hợp lệ.");
  }
}

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { ...securityHeaders, "Cache-Control": "no-store", ...headers } });
}

function staticFile(request, pathname) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    throw new ClientError(405, "Phương thức không được hỗ trợ.");
  }
  const key = pathname === "/" ? "/index.html" : pathname;
  if (!Object.hasOwn(assets, key)) throw new ClientError(404, "Không tìm thấy trang.");
  const { type, body } = assets[key];
  return new Response(request.method === "HEAD" ? null : body, {
    headers: { ...securityHeaders, "Content-Type": type, "Cache-Control": "no-cache" },
  });
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      const { pathname } = url;
      if (!pathname.startsWith("/api/")) return staticFile(request, pathname);

      const { DB: db } = env;
      const store = {
        get: (sql, ...params) => db.prepare(sql).bind(...params).first(),
        run: async (sql, ...params) => (await db.prepare(sql).bind(...params).run()).meta.changes,
      };
      const player = parsePlayer(request.headers.get("Cookie"));
      if (request.method === "GET" && pathname === "/api/assessment") {
        return json(await assessment.status(store, player));
      }
      if (request.method === "POST" && pathname === "/api/start") {
        checkRequestOrigin(request, url);
        const body = await jsonBody(request);
        const { id, view } = await assessment.start(store, player, body);
        const headers = player ? {} : { "Set-Cookie": playerCookie(id, url.protocol === "https:") };
        return json(view, 200, headers);
      }
      if (request.method === "POST" && pathname === "/api/answer") {
        checkRequestOrigin(request, url);
        const body = await jsonBody(request);
        return json(await assessment.answer(store, player, body));
      }
      throw new ClientError(404, "Không tìm thấy chức năng.");
    } catch (error) {
      if (error instanceof ClientError) return json({ error: error.message }, error.status);
      console.error(error);
      return json({ error: "Máy chủ gặp lỗi. Hãy thử lại sau." }, 500);
    }
  },
};
