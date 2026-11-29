import { Request, Response, NextFunction } from "express";
import { config } from "../config/config";

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

interface NormalizedError {
  statusCode: number;
  message: string;
  isOperational: boolean;
}

const normalize = (err: AppError & { code?: number; errors?: Record<string, { message: string }> }): NormalizedError => {
  if (err.isOperational && err.statusCode) {
    return { statusCode: err.statusCode, message: err.message, isOperational: true };
  }

  switch (err.name) {
    case "CastError":
      return { statusCode: 404, message: "Ressource introuvable", isOperational: true };
    case "ValidationError": {
      const message = Object.values(err.errors ?? {})
        .map((detail) => detail.message)
        .join(", ");
      return { statusCode: 400, message: message || "Données invalides", isOperational: true };
    }
    case "JsonWebTokenError":
      return { statusCode: 401, message: "Token invalide", isOperational: true };
    case "TokenExpiredError":
      return { statusCode: 401, message: "Token expiré", isOperational: true };
    default:
      break;
  }

  if (err.name === "MongoServerError" && err.code === 11000) {
    return { statusCode: 409, message: "Cette ressource existe déjà", isOperational: true };
  }

  // Erreur de parsing JSON du corps de la requête (express.json)
  if ((err as { type?: string }).type === "entity.parse.failed") {
    return { statusCode: 400, message: "Corps de requête JSON invalide", isOperational: true };
  }
  if ((err as { type?: string }).type === "entity.too.large") {
    return { statusCode: 413, message: "Requête trop volumineuse", isOperational: true };
  }

  return {
    statusCode: err.statusCode ?? 500,
    message: err.message || "Erreur serveur interne",
    isOperational: false,
  };
};

export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  // Express identifie un gestionnaire d'erreurs par ses 4 paramètres.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void => {
  const { statusCode, message, isOperational } = normalize(err);

  if (!isOperational) {
    console.error("Erreur non gérée :", err);
  } else if (statusCode >= 500 && !config.isTest) {
    console.warn(`[${statusCode}] ${message}`);
  }

  // En production, une erreur inattendue ne doit jamais exposer ses détails techniques.
  const safeMessage =
    !isOperational && config.isProduction ? "Erreur serveur interne" : message;

  res.status(statusCode).json({
    success: false,
    message: safeMessage,
    ...(config.env === "development" && !isOperational ? { stack: err.stack } : {}),
  });
};

export const createError = (message: string, statusCode: number): AppError => {
  const error: AppError = new Error(message);
  error.statusCode = statusCode;
  error.isOperational = true;
  return error;
};
