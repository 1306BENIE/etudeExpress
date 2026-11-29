import { Request, Response, NextFunction } from "express";
import User from "../models/User";
import { createError } from "../middleware/errorHandler";
import { AuthRequest, signToken } from "../middleware/auth";

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { firstName, lastName, email, password, userType } = req.body as {
      firstName: string;
      lastName: string;
      email: string;
      password: string;
      userType: string;
    };

    if (await User.exists({ email })) {
      throw createError("Un compte existe déjà avec cet email", 409);
    }

    // Seuls les champs autorisés sont repris : impossible d'injecter un abonnement ou un statut.
    const user = await User.create({ firstName, lastName, email, password, userType });

    res.status(201).json({
      success: true,
      message: "Compte créé avec succès",
      data: { user: user.toJSON(), token: signToken(user.id as string) },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body as { email: string; password: string };

    const user = await User.findOne({ email }).select("+password");
    // Message identique dans tous les cas pour ne pas révéler l'existence d'un compte.
    if (!user || !user.isActive || !(await user.comparePassword(password))) {
      throw createError("Email ou mot de passe incorrect", 401);
    }

    await User.updateOne({ _id: user._id }, { $set: { lastLogin: new Date() } });

    res.json({
      success: true,
      message: "Connexion réussie",
      data: { user: user.toJSON(), token: signToken(user.id as string) },
    });
  } catch (error) {
    next(error);
  }
};

export const getCurrentUser = (req: AuthRequest, res: Response, next: NextFunction): void => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);
    res.json({ success: true, data: { user: req.user.toJSON() } });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const { firstName, lastName, avatar } = req.body as {
      firstName?: string;
      lastName?: string;
      avatar?: string;
    };
    const updates: Record<string, string> = {};
    if (firstName !== undefined) updates.firstName = firstName;
    if (lastName !== undefined) updates.lastName = lastName;
    if (avatar !== undefined) updates.avatar = avatar;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!updatedUser) throw createError("Utilisateur introuvable", 404);

    res.json({
      success: true,
      message: "Profil mis à jour avec succès",
      data: { user: updatedUser.toJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await User.findById(req.user._id).select("+password");
    if (!user) throw createError("Utilisateur introuvable", 404);

    if (!(await user.comparePassword(currentPassword))) {
      throw createError("Mot de passe actuel incorrect", 400);
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: "Mot de passe modifié avec succès" });
  } catch (error) {
    next(error);
  }
};
