const DATABASE_CONNECTION_ERROR_NAMES = new Set([
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoServerSelectionError",
  "MongooseServerSelectionError",
  "MongoPoolClearedError",
  "MongoTopologyClosedError",
  "MongoNotConnectedError",
  "MongoServerClosedError",
  "MongoSocketClosedError",
  "MongoSocketReadTimeoutError",
  "MongoWaitQueueTimeoutError",
]);

export function isDatabaseConnectionError(error: unknown): boolean {
  const pending: unknown[] = [error];
  const seen = new Set<object>();

  while (pending.length) {
    const current = pending.pop();
    if (!current || typeof current !== "object" || seen.has(current)) continue;
    seen.add(current);

    const item = current as { name?: unknown; cause?: unknown; reason?: unknown };
    if (
      typeof item.name === "string" &&
      DATABASE_CONNECTION_ERROR_NAMES.has(item.name)
    ) {
      return true;
    }

    pending.push(item.cause, item.reason);
  }

  return false;
}
