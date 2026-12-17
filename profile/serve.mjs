// Tiny local server for the preview: only profile/preview.html and profile/cards/*.svg.
// Run: node profile/serve.mjs

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const PROFILE = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4790;
const CARD = /^\/profile\/cards\/([a-z0-9-]+\.svg)$/;

function target(pathname) {
  if (pathname === '/' || pathname === '/profile/preview.html') {
    return { file: join(PROFILE, 'preview.html'), type: 'text/html; charset=utf-8' };
  }
  const m = CARD.exec(pathname);
  return m ? { file: join(PROFILE, 'cards', m[1]), type: 'image/svg+xml' } : null;
}

const server = createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  const hit = target(pathname);
  if (!hit) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(hit.file);
    res.writeHead(200, { 'Content-Type': hit.type, 'Cache-Control': 'no-store' }).end(body);
  } catch (err) {
    const missing = err.code === 'ENOENT';
    res.writeHead(missing ? 404 : 500).end(missing ? 'Not found. Run: node profile/render.mjs' : 'Server error');
    if (!missing) console.error(err);
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview: http://localhost:${PORT}/`);
});
