import { Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import ChatMessage from "../models/ChatMessage";
import Study from "../models/Study";
import { AuthRequest } from "../middleware/auth";
import { createError } from "../middleware/errorHandler";
import { aiService, ChatTurn } from "../services/aiService";

const HISTORY_CONTEXT_SIZE = 10;
const HISTORY_PAGE_SIZE = 100;

const readSessionId = (req: AuthRequest): string | undefined => {
  const value = req.header("x-session-id");
  return value && value.trim().length > 0 ? value.trim() : undefined;
};

export const sendMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);
    const userId = req.user._id;
    const { message, studyId } = req.body as { message: string; studyId?: string };
    const sessionId = readSessionId(req) ?? randomUUID();

    if (studyId && !(await Study.exists({ _id: studyId, userId }))) {
      throw createError("Étude introuvable", 404);
    }

    // Contexte : derniers échanges de CETTE conversation, de CET utilisateur uniquement.
    const previous = await ChatMessage.find({ userId, sessionId })
      .sort({ createdAt: -1 })
      .limit(HISTORY_CONTEXT_SIZE)
      .select("type content");
    const history: ChatTurn[] = previous.reverse().map((msg) => ({
      role: msg.type === "user" ? "user" : "assistant",
      content: msg.content,
    }));

    const startTime = Date.now();
    // Lève une erreur explicite si l'IA est indisponible : rien n'est enregistré dans ce cas.
    const aiResponse = await aiService.generateChatResponse(message, history);
    const responseTime = Date.now() - startTime;

    await ChatMessage.create({ userId, sessionId, type: "user", content: message, studyId });
    const botMessage = await ChatMessage.create({
      userId,
      sessionId,
      type: "bot",
      content: aiResponse.content,
      studyId,
      metadata: { intent: aiResponse.intent, aiModel: aiResponse.model, responseTime },
    });

    res.json({
      success: true,
      data: {
        sessionId,
        message: {
          id: botMessage.id as string,
          type: "bot",
          content: botMessage.content,
          timestamp: botMessage.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getChatHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const filter: Record<string, unknown> = { userId: req.user._id };
    const sessionId = readSessionId(req);
    if (sessionId) filter.sessionId = sessionId;
    if (typeof req.query.studyId === "string") filter.studyId = req.query.studyId;

    const messages = await ChatMessage.find(filter)
      .sort({ createdAt: 1 })
      .limit(HISTORY_PAGE_SIZE);

    res.json({
      success: true,
      data: {
        messages: messages.map((msg) => ({
          id: msg.id as string,
          sessionId: msg.sessionId,
          type: msg.type,
          content: msg.content,
          timestamp: msg.createdAt,
          studyId: msg.studyId,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const clearChatHistory = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) throw createError("Authentification requise", 401);

    const filter: Record<string, unknown> = { userId: req.user._id };
    const sessionId = readSessionId(req);
    if (sessionId) filter.sessionId = sessionId;

    const { deletedCount } = await ChatMessage.deleteMany(filter);

    res.json({
      success: true,
      message: "Historique supprimé avec succès",
      data: { deletedCount },
    });
  } catch (error) {
    next(error);
  }
};
