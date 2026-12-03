// A tiny web server for trying pages on your own computer (npm run serve).
// Browsers won't load JavaScript modules from file:// links, so this hands the files over
// the same way GitHub Pages does, under /fun-games/. Only Node's built-in modules are used.
//
// Safety: it only listens to this computer (127.0.0.1), and only serves files inside the repo.

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PREFIX = "/fun-games/";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
};

/**
 * Make a server that serves the files in `root` under /fun-games/.
 * @param {string} root  The repo folder.
 */
export function createStaticServer(root) {
  const base = resolve(root);
  return createServer(async (req, res) => {
    const send = (status, body, type = "text/plain; charset=utf-8") => {
      res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
      res.end(body);
    };
    try {
      const path = new URL(req.url ?? "/", "http://localhost").pathname;
      if (path === "/" || path === "/fun-games") {
        res.writeHead(302, { location: PREFIX });
        return res.end();
      }
      if (!path.startsWith(PREFIX)) return send(404, "Not found. Pages live under /fun-games/");

      let file = resolve(base, "." + sep + decodeURIComponent(path.slice(PREFIX.length)));
      if (file !== base && !file.startsWith(base + sep)) return send(403, "Not allowed");
      const info = await stat(file).catch(() => null);
      if (info?.isDirectory()) file = join(file, "index.html");
      const body = await readFile(file).catch(() => null);
      if (body === null) return send(404, `Not found: ${path}`);
      send(200, body, TYPES[extname(file).toLowerCase()] ?? "application/octet-stream");
    } catch {
      send(400, "Bad request");
    }
  });
}

// When run directly (npm run serve), start the server.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const port = Number(process.env.PORT) || 8000;
  createStaticServer(root).listen(port, "127.0.0.1", () => {
    console.log(`Serving the repo at http://localhost:${port}/fun-games/`);
    console.log(`Stub harness:      http://localhost:${port}/fun-games/harness/stub.html`);
    console.log("Press Ctrl+C to stop.");
  });
}
