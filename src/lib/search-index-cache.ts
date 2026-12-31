/** Parse an HTTP If-None-Match header and report whether it matches `etag`. */
export function matchesIfNoneMatch(header: string | null, etag: string): boolean {
  if (!header) return false;
  const target = etag.replace(/^W\//, "");
  for (const raw of header.split(",")) {
    const candidate = raw.trim();
    if (!candidate) continue;
    if (candidate === "*") return true;
    if (candidate.replace(/^W\//, "") === target) return true;
  }
  return false;
}
