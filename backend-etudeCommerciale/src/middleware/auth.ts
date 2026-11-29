import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import User, { IUser } from "../models/User";
import { config } from "../config/config";

export interface AuthRequest extends Request {
  user?: IUser;
}

interface TokenPayload {
  userId: string;
}

const extractToken = (req: Request): string | null => {
  const header = req.header("Authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
};

const resolveUser = async (token: string): Promise<IUser | null> => {
  const decoded = jwt.verify(token, config.jwt.secret, { algorithms: ["HS256"] });
  if (typeof decoded !== "object" || typeof (decoded as TokenPayload).userId !== "string") {
    return null;
  }
  const user = await User.findById((decoded as TokenPayload).userId).select("-password");
  return user && user.isActive ? user : null;
};

export const signToken = (userId: string): string =>
  jwt.sign({ userId }, config.jwt.secret, {
    algorithm: "HS256",
    expiresIn: config.jwt.expiresIn as NonNullable<jwt.SignOptions["expiresIn"]>,
  });

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ success: false, message: "Authentification requise" });
    return;
  }

  try {
    const user = await resolveUser(token);
    if (!user) {
      res.status(401).json({ success: false, message: "Token invalide ou utilisateur inactif" });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Token invalide ou expiré" });
  }
};
