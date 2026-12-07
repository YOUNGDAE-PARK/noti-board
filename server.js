const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 4173;
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function sendTextResponse(res, statusCode, message) {
  res.writeHead(statusCode, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(message);
}

/**
 * Decodes the request path and verifies it resolves safely within rootDir.
 * Returns null if decoding fails, or { forbidden: true } on directory traversal.
 */
function resolveSafeFilePath(rootDir, requestUrl) {
  const reqPath = (requestUrl || '/').split('?')[0];
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(reqPath);
  } catch {
    return null;
  }

  const relativePath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  const fullPath = path.resolve(rootDir, relativePath);
  const relToRoot = path.relative(rootDir, fullPath);

  if (relToRoot.startsWith('..') || path.isAbsolute(relToRoot)) {
    return { forbidden: true };
  }
  return { fullPath };
}

const server = http.createServer((req, res) => {
  const resolved = resolveSafeFilePath(ROOT, req.url);
  if (!resolved) {
    sendTextResponse(res, 400, 'Bad Request');
    return;
  }
  if (resolved.forbidden) {
    sendTextResponse(res, 403, 'Forbidden');
    return;
  }

  const { fullPath } = resolved;
  fs.stat(fullPath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      sendTextResponse(res, 404, 'Not Found');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
    });

    const stream = fs.createReadStream(fullPath);
    stream.on('error', () => {
      if (!res.headersSent) {
        sendTextResponse(res, 500, 'Internal Server Error');
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`윤하네 공유 보드 로컬 서버 실행 중: http://localhost:${PORT}`);
});
