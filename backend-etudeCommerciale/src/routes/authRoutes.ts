import { Router } from "express";
import { body } from "express-validator";
import {
  register,
  login,
  getCurrentUser,
  updateProfile,
  changePassword,
} from "../controllers/authController";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validation";

const router = Router();

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;

// L'email est mis en minuscules sans être réécrit (les points Gmail sont conservés),
// pour que l'adresse enregistrée soit exactement celle saisie par l'utilisateur.
const emailRule = () =>
  body("email")
    .trim()
    .isEmail()
    .withMessage("Email invalide")
    .bail()
    .normalizeEmail({ all_lowercase: true, gmail_remove_dots: false, gmail_remove_subaddress: false })
    .isLength({ max: 254 })
    .withMessage("Email trop long");

const passwordRule = (field: string) =>
  body(field)
    .isString()
    .isLength({ min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })
    .withMessage(
      `Le mot de passe doit contenir entre ${PASSWORD_MIN_LENGTH} et ${PASSWORD_MAX_LENGTH} caractères`
    );

const nameRule = (field: string, label: string, optional = false) => {
  const chain = body(field);
  return (optional ? chain.optional() : chain)
    .isString()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage(`${label} doit contenir entre 2 et 50 caractères`);
};

const registerValidation = [
  nameRule("firstName", "Le prénom"),
  nameRule("lastName", "Le nom"),
  emailRule(),
  passwordRule("password"),
  body("userType")
    .isIn(["entrepreneur", "student", "investor"])
    .withMessage("Type d'utilisateur invalide"),
];

const loginValidation = [
  emailRule(),
  body("password").isString().notEmpty().withMessage("Mot de passe requis"),
];

const profileUpdateValidation = [
  nameRule("firstName", "Le prénom", true),
  nameRule("lastName", "Le nom", true),
  body("avatar")
    .optional()
    .isURL({ protocols: ["https"], require_protocol: true })
    .withMessage("L'avatar doit être une URL https valide"),
];

const changePasswordValidation = [
  body("currentPassword").isString().notEmpty().withMessage("Mot de passe actuel requis"),
  passwordRule("newPassword"),
];

router.post("/register", validate(registerValidation), register);
router.post("/login", validate(loginValidation), login);
router.get("/me", authenticate, getCurrentUser);
router.put("/profile", authenticate, validate(profileUpdateValidation), updateProfile);
router.put("/change-password", authenticate, validate(changePasswordValidation), changePassword);

export default router;
