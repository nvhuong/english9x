/**
 * Rewrites localhost presigned S3 media URLs (`https://localhost:8443/e9x-media/...`) to a relative
 * path+query (`/e9x-media/...`) when browsing on localhost / 127.0.0.1 so media works identically across
 * `http://localhost:8080`, `http://localhost`, `https://localhost`, and `https://localhost:8443`
 * without CSP `'self'` mismatches or self-signed certificate blocks.
 */
export function normalizeMediaUrl(src: string): string {
  if (!src || typeof window === 'undefined') return src;
  const host = window.location?.hostname;
  if (host !== 'localhost' && host !== '127.0.0.1') return src;
  const m = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/e9x-media\/.*)$/i.exec(src);
  return m ? m[1]! : src;
}
