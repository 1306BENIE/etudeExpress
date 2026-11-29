import { Router } from "express";
import { body } from "express-validator";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validation";
import { getUserStats, uploadAvatar } from "../controllers/userController";

const router = Router();

// Pas de route de changement d'abonnement en libre-service : un utilisateur ne doit jamais
// pouvoir s'attribuer une offre payante. Le changement d'offre passera par le paiement
// (phase 6) ou par le back-office (phase 4).

const avatarValidation = [
  body("avatarUrl")
    .isURL({ protocols: ["https"], require_protocol: true })
    .withMessage("L'avatar doit être une URL https valide"),
];

router.get("/stats", authenticate, getUserStats);
router.post("/avatar", authenticate, validate(avatarValidation), uploadAvatar);

export default router;
