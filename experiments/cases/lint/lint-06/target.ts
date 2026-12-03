interface Lease {
  read(): string;
  close(): void;
}

/** The caller of open owns the lease. read may throw. Always close on exit. */
export function readSample(open: () => Lease, skip: boolean): string {
  const lease = open();
  if (skip) {
    return "";
  }
  try {
    return lease.read();
  } finally {
    lease.close();
  }
}
