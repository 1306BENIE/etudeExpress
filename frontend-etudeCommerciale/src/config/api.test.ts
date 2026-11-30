import { describe, expect, it } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getErrorMessage, unwrap } from "./api";

const httpError = (status: number, data: unknown) =>
  new AxiosError("Erreur HTTP", "ERR_BAD_RESPONSE", undefined, undefined, {
    status,
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
    data,
  });

describe("Contrat d'API { success, message?, data }", () => {
  it("unwrap renvoie le contenu de data", () => {
    const response = { data: { success: true, data: { user: { id: "1" }, token: "jwt" } } };
    expect(unwrap(response)).toEqual({ user: { id: "1" }, token: "jwt" });
  });
});

describe("Messages d'erreur affichés à l'utilisateur", () => {
  it("affiche le premier message de validation renvoyé par l'API", () => {
    const error = httpError(400, {
      success: false,
      message: "Données invalides",
      errors: [{ field: "password", message: "Le mot de passe doit contenir entre 8 et 128 caractères" }],
    });
    expect(getErrorMessage(error)).toBe("Le mot de passe doit contenir entre 8 et 128 caractères");
  });

  it("affiche le message métier de l'API", () => {
    expect(getErrorMessage(httpError(409, { success: false, message: "Un compte existe déjà avec cet email" }))).toBe(
      "Un compte existe déjà avec cet email"
    );
  });

  it("explique clairement une coupure réseau", () => {
    const networkError = new AxiosError("Network Error", "ERR_NETWORK");
    expect(getErrorMessage(networkError)).toMatch(/connexion internet/);
  });

  it("utilise le message de repli si l'API ne donne rien", () => {
    expect(getErrorMessage(httpError(500, ""), "Échec de l'envoi")).toBe("Échec de l'envoi");
  });
});
