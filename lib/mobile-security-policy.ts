export function getRateLimitSecret(env: NodeJS.ProcessEnv = process.env): string | null {
  const secret = env.RATE_LIMIT_SECRET || env.SESSION_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) return null;
  return secret;
}
