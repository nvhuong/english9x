// Persistent S3-compatible object server for Windows native local runtime (replaces AIStor MinIO binary on Windows).
// Pre-loads all official spoken English MP3s & Retina 2x PNG visuals from scripts/media/{toeic,exams}
// AND persists any user-uploaded Speaking WebM recordings & Bulk Imported media packs under .local-runtime/s3-data.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..', '..', '..');
const DATA_DIR = process.env.E9X_LOCAL_S3_DIR || path.join(REPO_ROOT, '.local-runtime', 's3-data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const buckets = new Map(); // bucket -> Map(key -> { buf, type, etag, lastModified })

function safeDiskSegment(s) {
  return s.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function putObject(bucket, key, buf, type, persist = false) {
  if (!buckets.has(bucket)) buckets.set(bucket, new Map());
  const etag = '"' + crypto.createHash('md5').update(buf).digest('hex') + '"';
  const lastModified = new Date().toUTCString();
  buckets.get(bucket).set(key, { buf, type, etag, lastModified });
  if (persist) {
    const bDir = path.join(DATA_DIR, safeDiskSegment(bucket));
    fs.mkdirSync(bDir, { recursive: true });
    const base = path.join(bDir, safeDiskSegment(key));
    fs.writeFileSync(`${base}.bin`, buf);
    fs.writeFileSync(`${base}.meta.json`, JSON.stringify({ key, type }), 'utf8');
  }
}

function preloadMedia() {
  const mediaDirs = [
    path.join(REPO_ROOT, 'scripts', 'media', 'toeic'),
    path.join(REPO_ROOT, 'scripts', 'media', 'exams'),
  ];
  let count = 0;
  for (const dir of mediaDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith('.mp3')) {
        putObject('e9x-media', file.slice(0, -4), fs.readFileSync(path.join(dir, file)), 'audio/mpeg', false);
        count++;
      } else if (file.endsWith('.png')) {
        putObject('e9x-media', file.slice(0, -4), fs.readFileSync(path.join(dir, file)), 'image/png', false);
        count++;
      }
    }
  }
  // Restore persisted runtime uploads (Speaking recordings, imported packs, CMS media), never overriding built-in scripts/media assets
  if (fs.existsSync(DATA_DIR)) {
    for (const bName of fs.readdirSync(DATA_DIR)) {
      const bDir = path.join(DATA_DIR, bName);
      if (!fs.statSync(bDir).isDirectory()) continue;
      for (const f of fs.readdirSync(bDir)) {
        if (!f.endsWith('.meta.json')) continue;
        const base = path.join(bDir, f.slice(0, -10));
        if (!fs.existsSync(`${base}.bin`)) continue;
        try {
          const meta = JSON.parse(fs.readFileSync(path.join(bDir, f), 'utf8'));
          if (buckets.get(bName)?.has(meta.key)) continue;
          putObject(bName, meta.key, fs.readFileSync(`${base}.bin`), meta.type || 'application/octet-stream', false);
          count++;
        } catch {
          /* ignore corrupt local file */
        }
      }
    }
  }
  return count;
}

const seededCount = preloadMedia();

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1:9000');
  const parts = url.pathname.split('/').filter(Boolean);
  const bucket = parts[0];
  const key = parts.slice(1).join('/');

  if (url.pathname === '/minio/health/live') {
    res.writeHead(200);
    return res.end('OK');
  }

  if (!bucket) {
    res.writeHead(200, { 'content-type': 'application/xml' });
    return res.end('<?xml version="1.0" encoding="UTF-8"?><ListAllMyBucketsResult><Buckets></Buckets></ListAllMyBucketsResult>');
  }

  if (!key) {
    if (url.searchParams.has('location')) {
      if (!buckets.has(bucket)) {
        res.writeHead(404, { 'content-type': 'application/xml' });
        return res.end('<Error><Code>NoSuchBucket</Code></Error>');
      }
      res.writeHead(200, { 'content-type': 'application/xml' });
      return res.end('<?xml version="1.0" encoding="UTF-8"?><LocationConstraint>us-east-1</LocationConstraint>');
    }
    if (req.method === 'HEAD') {
      res.writeHead(buckets.has(bucket) ? 200 : 404);
      return res.end();
    }
    if (req.method === 'PUT') {
      if (!buckets.has(bucket)) buckets.set(bucket, new Map());
      res.writeHead(200);
      return res.end();
    }
    if (req.method === 'GET') {
      if (!buckets.has(bucket)) {
        res.writeHead(404, { 'content-type': 'application/xml' });
        return res.end('<Error><Code>NoSuchBucket</Code></Error>');
      }
      res.writeHead(200, { 'content-type': 'application/xml' });
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><ListBucketResult><Name>${bucket}</Name><Contents></Contents></ListBucketResult>`);
    }
  }

  let store = buckets.get(bucket);
  if (!store) {
    store = new Map();
    buckets.set(bucket, store);
  }

  if (req.method === 'PUT') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const buf = Buffer.concat(chunks);
      const type = req.headers['content-type'] || 'application/octet-stream';
      putObject(bucket, key, buf, type, true);
      const saved = store.get(key);
      res.writeHead(200, { ETag: saved.etag, 'Last-Modified': saved.lastModified, 'content-length': '0' });
      res.end();
    });
    return;
  }

  const obj = store.get(key);
  if (req.method === 'HEAD') {
    if (!obj) {
      res.writeHead(404);
      return res.end();
    }
    res.writeHead(200, {
      'content-type': obj.type,
      'content-length': obj.buf.length,
      ETag: obj.etag,
      'Last-Modified': obj.lastModified,
      'accept-ranges': 'bytes',
    });
    return res.end();
  }

  if (req.method === 'GET') {
    if (!obj) {
      res.writeHead(404, { 'content-type': 'application/xml' });
      return res.end('<Error><Code>NoSuchKey</Code></Error>');
    }
    const range = req.headers.range;
    if (range && /^bytes=\d+-\d*$/.test(range)) {
      const [startStr, endStr] = range.replace('bytes=', '').split('-');
      const start = Number(startStr);
      const end = endStr ? Math.min(Number(endStr), obj.buf.length - 1) : obj.buf.length - 1;
      const slice = obj.buf.subarray(start, end + 1);
      res.writeHead(206, {
        'content-type': obj.type,
        'content-length': slice.length,
        'content-range': `bytes ${start}-${end}/${obj.buf.length}`,
        ETag: obj.etag,
        'Last-Modified': obj.lastModified,
        'accept-ranges': 'bytes',
      });
      return res.end(slice);
    }
    res.writeHead(200, {
      'content-type': obj.type,
      'content-length': obj.buf.length,
      ETag: obj.etag,
      'Last-Modified': obj.lastModified,
      'accept-ranges': 'bytes',
    });
    return res.end(obj.buf);
  }

  if (req.method === 'DELETE') {
    store.delete(key);
    const bDir = path.join(DATA_DIR, safeDiskSegment(bucket));
    const base = path.join(bDir, safeDiskSegment(key));
    fs.rmSync(`${base}.bin`, { force: true });
    fs.rmSync(`${base}.meta.json`, { force: true });
    res.writeHead(204);
    return res.end();
  }

  res.writeHead(200);
  res.end();
});

const port = Number(process.env.PORT ?? 9000);
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
server.listen(port, '127.0.0.1', () => console.log(`local-s3 listening on 127.0.0.1:${port} (loaded ${seededCount} media objects)`));
