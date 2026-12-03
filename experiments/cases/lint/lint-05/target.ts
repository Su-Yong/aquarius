interface Lease {
  read(): string;
  close(): void;
}

/** The caller of open owns the lease. read may throw. Always close on exit. */
export function readText(open: () => Lease): string {
  const lease = open();
  const text = lease.read();
  lease.close();
  return text;
}
