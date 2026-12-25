export type ByteRange = { start: number; end: number };

/**
 * Parse an HTTP Range header (RFC 9110) for a resource of `size` bytes.
 * - a range to serve (206)
 * - "unsatisfiable" when it lies outside the resource (416)
 * - null when the header should be ignored and the whole file sent (200):
 *   missing, malformed, or asking for several ranges at once
 */
export function parseByteRange(header: string | null, size: number): ByteRange | "unsatisfiable" | null {
  const match = header?.trim().match(/^bytes=\s*(\d*)-(\d*)$/i);
  if (!match) return null;

  const [, first, last] = match;
  if (!first && !last) return null;

  if (!first) {
    // "bytes=-N" means the last N bytes
    const length = Number(last);
    if (length === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(size - length, 0), end: size - 1 };
  }

  const start = Number(first);
  if (last && Number(last) < start) return null;
  if (start >= size) return "unsatisfiable";
  return { start, end: last ? Math.min(Number(last), size - 1) : size - 1 };
}
