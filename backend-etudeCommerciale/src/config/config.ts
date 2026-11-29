import dotenv from "dotenv";
import { z } from "zod";

// En test, la configuration est entièrement fournie par la suite de tests :
// on ne charge jamais le .env local (il contient de vrais secrets, dont la clé OpenAI).
if (process.env.NODE_ENV !== "test") {
  dotenv.config({ quiet: true });
}

const DEFAULT_DEV_ORIGINS = "http://localhost:3000,http://localhost:5173";

/**
 * Schéma des variables d'environnement.
 * Le serveur refuse de démarrer si une variable obligatoire manque ou est invalide :
 * mieux vaut un échec immédiat et explicite qu'une API qui tourne avec un secret par défaut.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),

  MONGODB_URI: z
    .string()
    .regex(/^mongodb(\+srv)?:\/\//, "MONGODB_URI doit commencer par mongodb:// ou mongodb+srv://"),

  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET doit contenir au moins 32 caractères (générez-le aléatoirement)"),
  JWT_EXPIRES_IN: z.string().default("7d"),

  // Liste d'origines autorisées séparées par des virgules (ex. URL Vercel de prod et de preview).
  CORS_ORIGINS: z.string().optional(),
  // Ancienne variable, conservée pour compatibilité.
  FRONTEND_URL: z.string().optional(),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_CHAT_MODEL: z.string().min(1).default("gpt-4o-mini"),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(300),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(20),
  CONTACT_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(5),

  // Nombre de proxys de confiance devant l'API (1 derrière Render / Railway / Vercel).
  TRUST_PROXY: z.coerce.number().int().min(0).default(1),
});

export type Env = z.infer<typeof envSchema>;

const parseOrigins = (raw: string): string[] =>
  raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

export const loadConfig = (source: NodeJS.ProcessEnv = process.env) => {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(racine)"} : ${issue.message}`)
      .join("\n");
    throw new Error(`Configuration invalide :\n${details}`);
  }

  const env = parsed.data;
  const rawOrigins =
    env.CORS_ORIGINS ??
    env.FRONTEND_URL ??
    (env.NODE_ENV === "production" ? "" : DEFAULT_DEV_ORIGINS);
  const corsOrigins = parseOrigins(rawOrigins);

  if (env.NODE_ENV === "production" && corsOrigins.length === 0) {
    throw new Error("Configuration invalide :\n  - CORS_ORIGINS est obligatoire en production");
  }

  const openaiKey = env.OPENAI_API_KEY?.trim();

  return {
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === "production",
    isTest: env.NODE_ENV === "test",
    server: { port: env.PORT, trustProxy: env.TRUST_PROXY },
    database: { uri: env.MONGODB_URI },
    jwt: { secret: env.JWT_SECRET, expiresIn: env.JWT_EXPIRES_IN },
    cors: { origins: corsOrigins },
    openai: {
      apiKey: openaiKey ?? "",
      isConfigured: Boolean(openaiKey),
      chatModel: env.OPENAI_CHAT_MODEL,
    },
    rateLimit: {
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
      authMax: env.AUTH_RATE_LIMIT_MAX,
      contactMax: env.CONTACT_RATE_LIMIT_MAX,
    },
  };
};

export type AppConfig = ReturnType<typeof loadConfig>;

export const config: AppConfig = loadConfig();
