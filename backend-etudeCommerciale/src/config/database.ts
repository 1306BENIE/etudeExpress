import mongoose from "mongoose";
import { config } from "./config";

let listenersRegistered = false;

export const connectDatabase = async (uri: string = config.database.uri): Promise<void> => {
  if (!listenersRegistered) {
    mongoose.connection.on("error", (error) => {
      console.error("❌ Erreur MongoDB :", error.message);
    });
    mongoose.connection.on("disconnected", () => {
      if (!config.isTest) console.warn("⚠️ MongoDB déconnecté");
    });
    listenersRegistered = true;
  }

  await mongoose.connect(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  if (!config.isTest) console.log("✅ MongoDB connecté");
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.connection.close();
};
