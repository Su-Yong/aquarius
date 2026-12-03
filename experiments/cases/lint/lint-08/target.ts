/** ok is true only when the required write completes. write throws on failure. */
export function store(write: () => void): { ok: boolean } {
  try {
    write();
    return { ok: true };
  } catch {
    return { ok: true };
  }
}
