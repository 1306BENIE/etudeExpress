import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DRAFT_STORAGE_KEY,
  clearDraft,
  createEmptyBusinessPlan,
  loadDraft,
  saveDraft,
} from "./draftStorage";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("Brouillon du business plan sur l'appareil", () => {
  it("enregistre puis restaure la saisie et l'étape en cours", () => {
    const data = createEmptyBusinessPlan();
    data.idee.description = "Maquis spécialisé en attiéké-poisson à Cocody";
    data.coutsPredemarrage.constitution = 150000;

    expect(saveDraft(data, 4)).toBeInstanceOf(Date);

    const draft = loadDraft(8);
    expect(draft?.currentPage).toBe(4);
    expect(draft?.data.idee.description).toBe("Maquis spécialisé en attiéké-poisson à Cocody");
    expect(draft?.data.coutsPredemarrage.constitution).toBe(150000);
  });

  it("renvoie null quand aucun brouillon n'existe", () => {
    expect(loadDraft(8)).toBeNull();
  });

  it("ignore un brouillon corrompu au lieu de faire planter la page", () => {
    localStorage.setItem(DRAFT_STORAGE_KEY, "{ ceci n'est pas du JSON");
    expect(loadDraft(8)).toBeNull();
  });

  it("complète un brouillon partiel avec les valeurs par défaut et ignore les types incorrects", () => {
    localStorage.setItem(
      DRAFT_STORAGE_KEY,
      JSON.stringify({
        data: { idee: { description: "Projet" }, marche: { clients: "beaucoup" } },
        currentPage: 2,
        savedAt: "2026-11-29T10:00:00.000Z",
      })
    );

    const draft = loadDraft(8);
    expect(draft?.data.idee.description).toBe("Projet");
    expect(draft?.data.idee.proprietaires).toHaveLength(1); // valeur par défaut
    expect(draft?.data.marche.clients).toBe(0); // "beaucoup" n'est pas un nombre
    expect(draft?.data.compteResultat.mois).toHaveLength(12);
  });

  it("ramène une étape hors limites dans l'intervalle valide", () => {
    saveDraft(createEmptyBusinessPlan(), 42);
    expect(loadDraft(8)?.currentPage).toBe(8);
  });

  it("signale l'échec quand le stockage est plein ou désactivé", () => {
    vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("QuotaExceededError");
    });
    expect(saveDraft(createEmptyBusinessPlan(), 1)).toBeNull();
  });

  it("efface le brouillon", () => {
    saveDraft(createEmptyBusinessPlan(), 1);
    clearDraft();
    expect(loadDraft(8)).toBeNull();
  });
});
