import { Request, Response, NextFunction } from "express";
import ContactMessage, { ContactSubject } from "../models/ContactMessage";

export const createContactMessage = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { firstName, lastName, email, company, subject, message } = req.body as {
      firstName: string;
      lastName: string;
      email: string;
      company?: string;
      subject: ContactSubject;
      message: string;
    };

    const saved = await ContactMessage.create({
      firstName,
      lastName,
      email,
      subject,
      message,
      ...(company ? { company } : {}),
    });

    res.status(201).json({
      success: true,
      message: "Votre message a bien été enregistré. Notre équipe vous répondra par email.",
      data: { id: saved.id as string },
    });
  } catch (error) {
    next(error);
  }
};
