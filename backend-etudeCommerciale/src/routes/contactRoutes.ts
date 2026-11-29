import { Router } from "express";
import { body } from "express-validator";
import rateLimit from "express-rate-limit";
import { createContactMessage } from "../controllers/contactController";
import { validate } from "../middleware/validation";
import { CONTACT_SUBJECTS } from "../models/ContactMessage";
import { config } from "../config/config";

const router = Router();

// Formulaire public : limite stricte par IP contre le spam.
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: config.rateLimit.contactMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Vous avez envoyé trop de messages. Réessayez dans une heure.",
  },
});

const contactValidation = [
  body("firstName").isString().trim().isLength({ min: 2, max: 50 }).withMessage("Prénom invalide (2 à 50 caractères)"),
  body("lastName").isString().trim().isLength({ min: 2, max: 50 }).withMessage("Nom invalide (2 à 50 caractères)"),
  body("email").trim().isEmail().withMessage("Email invalide").bail().isLength({ max: 254 }),
  body("company").optional({ values: "falsy" }).isString().trim().isLength({ max: 100 }).withMessage("Nom d'entreprise trop long"),
  body("subject").isIn([...CONTACT_SUBJECTS]).withMessage("Sujet invalide"),
  body("message").isString().trim().isLength({ min: 10, max: 5000 }).withMessage("Le message doit contenir entre 10 et 5000 caractères"),
];

router.post("/", contactLimiter, validate(contactValidation), createContactMessage);

export default router;
