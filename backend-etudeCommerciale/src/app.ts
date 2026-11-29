import express from "express";
import cors, { CorsOptions } from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import rateLimit from "express-rate-limit";
import { config } from "./config/config";
import { errorHandler, createError } from "./middleware/errorHandler";
import { notFound } from "./middleware/notFound";
import authRoutes from "./routes/authRoutes";
import studyRoutes from "./routes/studyRoutes";
import chatRoutes from "./routes/chatRoutes";
import userRoutes from "./routes/userRoutes";
import contactRoutes from "./routes/contactRoutes";

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // Requêtes sans en-tête Origin (curl, health checks, serveur à serveur) : autorisées,
    // le contrôle d'accès reste assuré par l'authentification.
    if (!origin || config.cors.origins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(createError("Origine non autorisée", 403));
  },
  credentials: true,
};

export const createApp = () => {
  const app = express();

  // Derrière Render / Railway, l'IP réelle du client est dans X-Forwarded-For :
  // indispensable pour que la limitation de débit vise le bon client.
  app.set("trust proxy", config.server.trustProxy);
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(compression());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));

  if (!config.isTest) {
    app.use(morgan(config.isProduction ? "combined" : "dev"));
  }

  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "OK",
      timestamp: new Date().toISOString(),
      service: "EtudeExpress API",
    });
  });

  const globalLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit: config.rateLimit.maxRequests,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { success: false, message: "Trop de requêtes, veuillez réessayer plus tard." },
  });

  // Limite stricte sur l'authentification (attaques par force brute).
  const authLimiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    limit: config.rateLimit.authMax,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Trop de tentatives de connexion. Réessayez dans quelques minutes.",
    },
  });

  app.use("/api", globalLimiter);
  app.use("/api/auth/login", authLimiter);
  app.use("/api/auth/register", authLimiter);

  app.use("/api/auth", authRoutes);
  app.use("/api/studies", studyRoutes);
  app.use("/api/chat", chatRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/contact", contactRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
