import { Response, NextFunction } from "express";
import Study from "../models/Study";
import { AuthRequest } from "../middleware/auth";
import { createError } from "../middleware/errorHandler";

const MAX_PAGE_SIZE = 50;

/**
 * Génération d'étude de marché par IA : désactivée.
 *
 * L'ancienne implémentation ne reprenait que deux chiffres de la réponse du modèle et
 * complétait l'étude (concurrents, tendances, projections, recommandations…) avec des
 * données fabriquées à partir de modèles codés en dur. Elle sera reconstruite en phase 5
 * avec des réponses structurées et vérifiables. D'ici là, on refuse explicitement plutôt
 * que de présenter des données fictives comme une analyse.
 */
export const generateStudy = (_req: AuthRequest, _res: Response, next: NextFunction): void => {
  next(
    createError(
      "La génération d'études par IA est temporairement indisponible. Elle sera de retour prochainement.",
      503
    )
  );
};

export const getUserStudies = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Number.parseInt(String(req.query.limit ?? "10"), 10) || 10)
    );

    const [studies, total] = await Promise.all([
      Study.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Study.countDocuments({ userId: req.user._id }),
    ]);

    res.json({
      success: true,
      data: {
        studies,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getStudy = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const study = await Study.findOne({ _id: req.params.id, userId: req.user._id });
    if (!study) throw createError("Étude introuvable", 404);

    res.json({ success: true, data: { study } });
  } catch (error) {
    next(error);
  }
};

export const deleteStudy = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const study = await Study.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!study) throw createError("Étude introuvable", 404);

    // Le compteur d'utilisation n'est volontairement PAS décrémenté : une génération
    // consommée reste consommée. Le décrémenter permettait de contourner le quota
    // (générer, supprimer, recommencer) et de consommer l'API IA sans limite.

    res.json({ success: true, message: "Étude supprimée avec succès" });
  } catch (error) {
    next(error);
  }
};

export const getStudyStats = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);
    const userId = req.user._id;

    const [totalStudies, completedStudies, generatingStudies, sectorStats] = await Promise.all([
      Study.countDocuments({ userId }),
      Study.countDocuments({ userId, status: "completed" }),
      Study.countDocuments({ userId, status: "generating" }),
      Study.aggregate([
        { $match: { userId, status: "completed" } },
        { $group: { _id: "$request.sector", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    res.json({
      success: true,
      data: { totalStudies, completedStudies, generatingStudies, sectorStats },
    });
  } catch (error) {
    next(error);
  }
};
