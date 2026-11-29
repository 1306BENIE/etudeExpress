import { Router } from "express";
import { body, query } from "express-validator";
import { sendMessage, getChatHistory, clearChatHistory } from "../controllers/chatController";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validation";

const router = Router();

const messageValidation = [
  body("message")
    .isString()
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage("Le message doit contenir entre 1 et 2000 caractères"),
  body("studyId").optional().isMongoId().withMessage("ID d'étude invalide"),
];

const historyValidation = [
  query("studyId").optional().isMongoId().withMessage("ID d'étude invalide"),
];

// Le chat consomme l'API IA (payante) : il est réservé aux utilisateurs authentifiés.
router.post("/message", authenticate, validate(messageValidation), sendMessage);
router.get("/history", authenticate, validate(historyValidation), getChatHistory);
router.delete("/history", authenticate, clearChatHistory);

export default router;
