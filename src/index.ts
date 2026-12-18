import { MikroText } from "./application/index.js";
import { startServer } from "./infrastructure/index.js";

const port = parsePort(process.env.PORT);
const host = process.env.HOST || "127.0.0.1";
const allowedDomains = (process.env.ALLOWED_DOMAINS || "*")
  .split(",")
  .map((domain) => domain.trim())
  .filter(Boolean);

const text = new MikroText({
  defaultTtlMs: parsePositiveInt(process.env.DEFAULT_TTL_MS, "DEFAULT_TTL_MS"),
  maxTtlMs: parsePositiveInt(process.env.MAX_TTL_MS, "MAX_TTL_MS"),
});

// Expired rooms are otherwise only purged when requests arrive, letting an idle
// server accumulate dead rooms indefinitely. Sweep periodically and unref the timer
// so it never keeps the process alive.
const sweepInterval = setInterval(() => text.cleanupExpired(), 60_000);
sweepInterval.unref();

startServer({
  text,
  config: {
    port,
    host,
    allowedDomains,
    maxBodySize: 64 * 1024,
    rateLimit: {
      enabled: true,
      requestsPerMinute: 240,
    },
  },
});

function parsePort(value: string | undefined) {
  if (value === undefined || value.trim() === "") return 3000;

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65_535)
    throw new Error(`Invalid PORT value: ${JSON.stringify(value)} (expected 1-65535)`);

  return port;
}

function parsePositiveInt(value: string | undefined, label: string) {
  if (value === undefined || value.trim() === "") return undefined;

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0)
    throw new Error(`Invalid ${label} value: ${JSON.stringify(value)} (expected a positive integer)`);

  return Math.trunc(parsed);
}
