import OpenAI from "openai";
import { config } from "../config/config";
import { createError } from "../middleware/errorHandler";

let client: OpenAI | null = null;

const getClient = (): OpenAI => {
  if (!config.openai.isConfigured) {
    throw createError("L'assistant IA n'est pas disponible pour le moment.", 503);
  }
  client ??= new OpenAI({ apiKey: config.openai.apiKey });
  return client;
};

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AIResponse {
  content: string;
  intent: string;
  model: string;
}

const SYSTEM_PROMPT = [
  "Tu es l'assistant d'EtudeExpress, une plateforme qui aide les entrepreneurs ivoiriens",
  "à réaliser leur étude commerciale selon le modèle de la CCI de Côte d'Ivoire.",
  "Réponds en français, de façon professionnelle, concrète et accessible.",
  "Les montants sont en FCFA. Si tu n'es pas sûr d'un chiffre ou d'une règle,",
  "dis-le clairement plutôt que d'inventer.",
].join(" ");

const detectIntent = (message: string): string => {
  const text = message.toLowerCase();
  if (/(prix|coût|cout|tarif)/.test(text)) return "pricing";
  if (/(concurren|compétition|competition)/.test(text)) return "competition";
  if (/(marché|marche|taille)/.test(text)) return "market_analysis";
  if (/(aide|comment)/.test(text)) return "help";
  return "general";
};

export const aiService = {
  isAvailable: (): boolean => config.openai.isConfigured,

  /**
   * Génère une réponse de chat. Lève une erreur explicite (503 / 502) si l'IA est
   * indisponible : aucune réponse de substitution n'est fabriquée.
   */
  async generateChatResponse(message: string, history: ChatTurn[] = []): Promise<AIResponse> {
    const openai = getClient();

    try {
      const completion = await openai.chat.completions.create({
        model: config.openai.chatModel,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...history,
          { role: "user", content: message },
        ],
        temperature: 0.5,
        max_tokens: 700,
      });

      const content = completion.choices[0]?.message?.content?.trim();
      if (!content) {
        throw new Error("Réponse vide du modèle");
      }

      return { content, intent: detectIntent(message), model: completion.model };
    } catch (error) {
      console.error("Erreur du service IA :", error instanceof Error ? error.message : error);
      throw createError(
        "L'assistant IA n'a pas pu répondre. Veuillez réessayer dans quelques instants.",
        502
      );
    }
  },
};
