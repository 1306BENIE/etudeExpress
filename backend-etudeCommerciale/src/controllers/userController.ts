import { Response, NextFunction } from "express";
import User from "../models/User";
import Study from "../models/Study";
import { AuthRequest } from "../middleware/auth";
import { createError } from "../middleware/errorHandler";

export const getUserStats = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);
    const userId = req.user._id;

    const [totalStudies, completedStudies, generatingStudies, recentStudies, timing] =
      await Promise.all([
        Study.countDocuments({ userId }),
        Study.countDocuments({ userId, status: "completed" }),
        Study.countDocuments({ userId, status: "generating" }),
        Study.find({ userId })
          .sort({ createdAt: -1 })
          .limit(5)
          .select("request.projectName status createdAt"),
        Study.aggregate<{ avg: number }>([
          { $match: { userId, status: "completed", generationTime: { $exists: true } } },
          { $group: { _id: null, avg: { $avg: "$generationTime" } } },
        ]),
      ]);

    res.json({
      success: true,
      data: {
        totalStudies,
        completedStudies,
        generatingStudies,
        recentStudies,
        avgGenerationTime: Math.round(timing[0]?.avg ?? 0),
        subscription: req.user.subscription,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadAvatar = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const { avatarUrl } = req.body as { avatarUrl: string };
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatar: avatarUrl } },
      { new: true, runValidators: true }
    );
    if (!user) throw createError("Utilisateur introuvable", 404);

    res.json({
      success: true,
      message: "Avatar mis à jour avec succès",
      data: { user: user.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};
