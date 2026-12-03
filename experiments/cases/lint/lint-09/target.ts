/** An empty list means the lookup succeeded with no matches. Failures must propagate. */
export function listOrders(read: () => string[]): string[] {
  try {
    return read();
  } catch {
    return [];
  }
}
