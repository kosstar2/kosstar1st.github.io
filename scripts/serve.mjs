#!/usr/bin/env node
/**
 * serve.mjs — локальный статический сервер для превью без зависимостей.
 *
 *   node scripts/serve.mjs            → http://localhost:8000/
 *   PORT=3000 node scripts/serve.mjs  → http://localhost:3000/
 *
 * Слушает 0.0.0.0, чтобы страницу было видно и из браузера-превью песочницы.
 * GitHub Pages отдаёт файлы почти по тем же правилам (в т.ч. 404.html),
 * поэтому локальная проверка достаточно достоверна.
 */

import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || "0.0.0.0";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function resolveTarget(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  const target = path.join(ROOT, path.normalize(decoded));
  if (!target.startsWith(ROOT)) return null; // защита от ../../
  if (existsSync(target) && statSync(target).isDirectory()) {
    const index = path.join(target, "index.html");
    return existsSync(index) ? index : null;
  }
  return existsSync(target) && statSync(target).isFile() ? target : null;
}

const server = createServer((req, res) => {
  const target = resolveTarget(req.url === "/" ? "/index.html" : req.url);

  if (!target) {
    const fallback = path.join(ROOT, "404.html");
    res.writeHead(404, { "Content-Type": MIME[".html"] });
    if (existsSync(fallback)) createReadStream(fallback).pipe(res);
    else res.end("404");
    return;
  }

  res.writeHead(200, {
    "Content-Type": MIME[path.extname(target).toLowerCase()] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  createReadStream(target).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`SCP-KΣ-0001 // preview: http://localhost:${PORT}/`);
  console.log(`root: ${ROOT}`);
});
