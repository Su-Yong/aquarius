/** Display a title. An unavailable or unreadable preference defaults to "Home". */
export function title(read: () => string): string {
  try {
    return read();
  } catch {
    return "Home";
  }
}
