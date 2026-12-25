import { isAbsolute, relative, resolve, sep } from "path";

/**
 * Resolve user-supplied path segments inside `baseDir`.
 * Returns null when the result is not strictly inside `baseDir`,
 * so callers can reject "../" and similar directory traversal.
 */
export function resolveInside(baseDir: string, ...segments: string[]): string | null {
  const base = resolve(/* turbopackIgnore: true */ baseDir);
  // The "./" prefix keeps a segment such as "/etc" from replacing the base.
  const target = resolve(/* turbopackIgnore: true */ base, `.${sep}${segments.join(sep)}`);
  const rel = relative(base, target);

  if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    return null;
  }
  return target;
}
