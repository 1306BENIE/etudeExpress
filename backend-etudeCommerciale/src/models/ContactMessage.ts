import mongoose, { Document, Schema } from "mongoose";

export const CONTACT_SUBJECTS = ["demo", "pricing", "technical", "partnership", "other"] as const;
export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

export const CONTACT_STATUSES = ["nouveau", "en_cours", "traite", "archive"] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface IContactMessage extends Document {
  firstName: string;
  lastName: string;
  email: string;
  company?: string;
  subject: ContactSubject;
  message: string;
  status: ContactStatus;
  createdAt: Date;
  updatedAt: Date;
}

const contactMessageSchema = new Schema<IContactMessage>(
  {
    firstName: { type: String, required: true, trim: true, maxlength: 50 },
    lastName: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    company: { type: String, trim: true, maxlength: 100 },
    subject: { type: String, enum: CONTACT_SUBJECTS, required: true },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    // Statut de traitement, géré depuis le back-office (phase 4).
    status: { type: String, enum: CONTACT_STATUSES, default: "nouveau", index: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  }
);

contactMessageSchema.index({ createdAt: -1 });

export default mongoose.model<IContactMessage>("ContactMessage", contactMessageSchema);
