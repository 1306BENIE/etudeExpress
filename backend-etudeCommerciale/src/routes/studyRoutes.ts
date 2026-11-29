import { Router } from "express";
import { param } from "express-validator";
import {
  generateStudy,
  getUserStudies,
  getStudy,
  deleteStudy,
  getStudyStats,
} from "../controllers/studyController";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validation";

const router = Router();

const idValidation = [param("id").isMongoId().withMessage("Identifiant d'étude invalide")];

router.post("/generate", authenticate, generateStudy);
router.get("/", authenticate, getUserStudies);
router.get("/stats", authenticate, getStudyStats);
router.get("/:id", authenticate, validate(idValidation), getStudy);
router.delete("/:id", authenticate, validate(idValidation), deleteStudy);

export default router;
