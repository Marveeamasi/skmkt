const callRecords = new Map<string, number[]>();

export function rateLimitThis(limit: number, delay: number, key: string = 'default'): void {
  const now = Date.now();

  if (!callRecords.has(key)) {
    callRecords.set(key, []);
  }

  const calls = callRecords.get(key)!;

  while (calls.length && now - calls[0] > delay) {
    calls.shift();
  }

  if (calls.length >= limit) {
    throw new Error('Rate limit exceeded. Please try again later.');
  }

  calls.push(now);
}