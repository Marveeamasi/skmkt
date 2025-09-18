const callRecords = new Map<string, number[]>();

export function rateLimitThis(limit: number, delay: number ): boolean {
  const key = (new Error().stack || '').split('\n')[2]?.trim() || 'default';
  const now = Date.now();

  if (!callRecords.has(key)) {
    callRecords.set(key, []);
  }

  const calls = callRecords.get(key)!;

  while (calls.length && now - calls[0] > delay) {
    calls.shift();
  }

  if (calls.length >= limit) {
    return false;
  }

  calls.push(now);
  return true;
}
