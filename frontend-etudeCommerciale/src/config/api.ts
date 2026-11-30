import axios, { AxiosError } from "axios";

/**
 * Client HTTP unique de l'application.
 * L'URL de l'API vient de VITE_API_URL (définie sur Vercel par environnement).
 * En développement, le proxy Vite redirige /api vers http://localhost:5000.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export const AUTH_TOKEN_KEY = "authToken";

/** Format commun de toutes les réponses de l'API : { success, message?, data } */
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

interface ApiErrorBody {
  success?: false;
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Appelé quand la session expire : AuthContext s'y abonne pour se déconnecter proprement.
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  onUnauthorized = handler;
};

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const isAuthAttempt = /\/auth\/(login|register)$/.test(error.config?.url ?? "");
    // Un 401 sur une tentative de connexion = mauvais identifiants, pas une session expirée.
    if (error.response?.status === 401 && !isAuthAttempt && localStorage.getItem(AUTH_TOKEN_KEY)) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      onUnauthorized?.();
    }
    return Promise.reject(error);
  }
);

/** Extrait `data` d'une réponse { success, data }. */
export const unwrap = <T>(response: { data: ApiResponse<T> }): T => response.data.data;

/** Message d'erreur lisible pour l'utilisateur, quelle que soit la forme de l'erreur. */
export const getErrorMessage = (error: unknown, fallback = "Une erreur est survenue. Veuillez réessayer."): string => {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      return "Impossible de joindre le serveur. Vérifiez votre connexion internet.";
    }
    const body = error.response.data;
    const firstFieldError = body?.errors?.[0]?.message;
    return firstFieldError ?? body?.message ?? fallback;
  }
  return error instanceof Error && error.message ? error.message : fallback;
};

export default apiClient;
