import { config } from "./config/config";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { createApp } from "./app";

const startServer = async () => {
  await connectDatabase();

  const app = createApp();
  const server = app.listen(config.server.port, () => {
    console.log(`🚀 API EtudeExpress démarrée sur le port ${config.server.port} (${config.env})`);
  });

  const shutdown = (signal: string) => {
    console.log(`🛑 ${signal} reçu, arrêt propre en cours...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    // Filet de sécurité si des connexions restent ouvertes.
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

startServer().catch((error: unknown) => {
  console.error("❌ Échec du démarrage du serveur :", error instanceof Error ? error.message : error);
  process.exit(1);
});
