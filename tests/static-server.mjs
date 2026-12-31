/** Serves the built files in out/ with the same security headers as the live host (from vercel.json). Usage: node tests/static-server.mjs 4400 */
import { createReadStream, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(import.meta.dirname, "..", "out");
const headers = Object.fromEntries(JSON.parse(readFileSync(join(import.meta.dirname, "..", "vercel.json"), "utf8")).headers[0].headers.map((h) => [h.key, h.value]));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".txt": "text/plain", ".json": "application/json" };

export function serve(port) {
  const server = createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") { response.writeHead(405).end(); return; }
    let file = join(root, normalize(decodeURIComponent(new URL(request.url, "http://x").pathname))), status = 200;
    if (file === root + sep) file = join(root, "index.html");
    if (!file.startsWith(root + sep) || !statSync(file, { throwIfNoEntry: false })?.isFile()) { file = join(root, "404.html"); status = 404; }
    response.writeHead(status, { ...headers, "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(response);
  });
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(port, "127.0.0.1", () => done({ url: `http://127.0.0.1:${port}`, stop: () => new Promise((end) => { server.close(() => end()); server.closeAllConnections(); }) }));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Open ${(await serve(Number(process.argv[2] ?? 4400))).url}`);
