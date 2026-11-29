import { loadConfig } from "../src/config/config";

const base = {
  NODE_ENV: "production",
  MONGODB_URI: "mongodb+srv://cluster.exemple.net/etudeexpress",
  JWT_SECRET: "x".repeat(48),
  CORS_ORIGINS: "https://etude-express.vercel.app/",
} as NodeJS.ProcessEnv;

describe("Validation de la configuration au démarrage", () => {
  it("accepte une configuration de production complète et normalise les origines", () => {
    const config = loadConfig(base);
    expect(config.isProduction).toBe(true);
    expect(config.cors.origins).toEqual(["https://etude-express.vercel.app"]);
    expect(config.openai.isConfigured).toBe(false);
  });

  it("refuse un JWT_SECRET trop court", () => {
    expect(() => loadConfig({ ...base, JWT_SECRET: "trop-court" })).toThrow(/JWT_SECRET/);
  });

  it("refuse l'absence de JWT_SECRET (plus de secret par défaut)", () => {
    const { JWT_SECRET: _omit, ...withoutSecret } = base;
    expect(() => loadConfig(withoutSecret)).toThrow(/JWT_SECRET/);
  });

  it("refuse une URI MongoDB invalide", () => {
    expect(() => loadConfig({ ...base, MONGODB_URI: "postgres://x" })).toThrow(/MONGODB_URI/);
  });

  it("exige CORS_ORIGINS en production", () => {
    const { CORS_ORIGINS: _omit, ...withoutCors } = base;
    expect(() => loadConfig(withoutCors)).toThrow(/CORS_ORIGINS/);
  });

  it("autorise les origines locales par défaut en développement", () => {
    const { CORS_ORIGINS: _omit, ...dev } = { ...base, NODE_ENV: "development" } as NodeJS.ProcessEnv;
    expect(loadConfig(dev).cors.origins).toContain("http://localhost:3000");
  });
});
