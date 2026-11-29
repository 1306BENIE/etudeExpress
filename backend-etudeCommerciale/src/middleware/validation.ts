import { Request, Response, NextFunction } from "express";
import { validationResult, ValidationChain } from "express-validator";

export const handleValidationErrors = (req: Request, res: Response, next: NextFunction): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: "Données invalides",
      errors: errors.array().map((error) => ({
        field: error.type === "field" ? error.path : "unknown",
        message: String(error.msg),
      })),
    });
    return;
  }

  next();
};

export const validate = (validations: ValidationChain[]) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    await Promise.all(validations.map((validation) => validation.run(req)));
    handleValidationErrors(req, res, next);
  };
};
