import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),
  DATABASE_URL: z.string().min(1),
  // 32 random bytes, base64. Generate with: openssl rand -base64 32
  PHI_ENCRYPTION_KEY: z.string().min(40),
  SESSION_IDLE_MINUTES: z.coerce.number().int().min(5).max(120).default(30),
  SESSION_MAX_HOURS: z.coerce.number().int().min(1).max(24).default(12),
  // "<provider>/<model>": google/gemini-4-neon or anthropic/claude-opus-5-5
  AI_MODEL: z.string().default("google/gemini-4-neon"),
  GEMINI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  STORAGE_DRIVER: z.enum(["local", "s3", "db"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default("./.data/uploads"),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  FAX_DRIVER: z.enum(["outbox", "http"]).default("outbox"),
  FAX_API_URL: z.string().optional(),
  FAX_API_KEY: z.string().optional(),
  FAX_FROM_NUMBER: z.string().optional(),
  ALLOW_SIGNUP: z.enum(["true", "false"]).default("true"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  // Vercel preview deployments get a unique URL; use it unless APP_URL is set explicitly.
  const source = { ...process.env };
  if (!source.APP_URL && source.VERCEL_URL) source.APP_URL = `https://${source.VERCEL_URL}`;
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Invalid or missing environment variables: ${fields}`);
  }
  if (parsed.data.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    const local = ["localhost", "127.0.0.1"].includes(new URL(parsed.data.APP_URL).hostname);
    if (!parsed.data.APP_URL.startsWith("https://") && !local) throw new Error("APP_URL must be https in production");
    if (parsed.data.STORAGE_DRIVER === "local") throw new Error("Use STORAGE_DRIVER=s3 or db in production");
  }
  cached = parsed.data;
  return cached;
}
