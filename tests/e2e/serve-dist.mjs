#!/usr/bin/env node
/* Static server for the built site in dist/, used by the Playwright suite.

   It mirrors the production rule in nginx/nginx.conf:
       try_files $uri $uri/index.html =404;
   so `/page` serves the file `page`, else `page/index.html`, and nothing else.
   Legacy `page.html` files are not consulted, which matches production: they
   are only reached when a URL names them directly (for example `/page.html`).
   Astro's preview server is not used: it cannot start on every machine (Astro
   7's native compiler needs AVX2), and its trailing-slash handling differs. */

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('../../dist/', import.meta.url)));
const PORT = Number(process.env.E2E_PORT ?? 4321);
const HOST = '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

async function isFile(path) {
  try {
    return (await stat(path)).isFile();
  } catch {
    return false;
  }
}

/* Candidate files for a URL path, in the order nginx tries them: the path as a
   file, then the path as a directory's index. */
function candidates(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, '');
  const base = join(ROOT, clean);
  if (urlPath.endsWith('/')) return [join(base, 'index.html')];
  return [base, join(base, 'index.html')];
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url ?? '/', `http://${HOST}`);

  let file = null;
  let decoded = true;
  try {
    for (const candidate of candidates(pathname)) {
      // Refuse anything that resolves outside dist/.
      if (!resolve(candidate).startsWith(ROOT + sep) && resolve(candidate) !== ROOT) continue;
      if (await isFile(candidate)) {
        file = candidate;
        break;
      }
    }
  } catch {
    decoded = false;
  }

  if (!decoded || !file) {
    const notFound = join(ROOT, '404.html');
    const body = (await isFile(notFound)) ? await readFile(notFound) : Buffer.from('Not found');
    res.writeHead(404, { 'Content-Type': TYPES['.html'] });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  const body = await readFile(file);
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': body.length,
  });
  res.end(req.method === 'HEAD' ? undefined : body);
});

server.listen(PORT, HOST, () => {
  console.log(`serving ${ROOT} at http://${HOST}:${PORT}`);
});
