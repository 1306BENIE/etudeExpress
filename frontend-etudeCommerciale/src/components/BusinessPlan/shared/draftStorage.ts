import { BusinessPlanData, MOIS_ANNEE } from "../types/BusinessPlanTypes";

/**
 * Brouillon du business plan conservé sur l'appareil (localStorage).
 *
 * C'est une vraie sauvegarde locale : elle survit au rafraîchissement et à la fermeture
 * du navigateur, et protège la saisie quand la connexion internet est instable.
 * La sauvegarde sur le serveur (compte utilisateur, multi-appareils) arrive en phase 1.
 *
 * La clé est versionnée : si la structure des données change, on incrémente la version
 * plutôt que de charger un brouillon incompatible.
 */
export const DRAFT_STORAGE_KEY = "etudeexpress:business-plan:brouillon:v1";

export interface BusinessPlanDraft {
  data: BusinessPlanData;
  currentPage: number;
  savedAt: string; // ISO 8601
}

export const createEmptyBusinessPlan = (): BusinessPlanData => ({
  id: "",
  titre: "",
  secteur: "",
  localisation: "",
  statut: "brouillon",
  idee: {
    description: "",
    specificite: "",
    proprietaires: [{ nom: "", fonction: "", experience: "" }],
  },
  marche: {
    produit: "",
    prix: "",
    fournitures: "",
    promotion: "",
    clients: 0,
    place: "",
    concurrents: "",
  },
  ressources: {
    equipements: "",
    machines: [{ nom: "", prix: 0, description: "" }],
    enregistrement: "",
    employes: { nombre: 0, couts: 0, details: "" },
  },
  coutsPredemarrage: {
    constitution: 0,
    autorisationLicence: 0,
    formation: 0,
    informationsProjet: 0,
    planAffaires: 0,
    autres: [{ description: "", montant: 0 }],
    total: 0,
  },
  financementGlobal: {
    depensesAvantDemarrage: 0,
    immobilisations: { terrain: 0, construction: 0, materiel: 0, outillage: 0, vehicules: 0, total: 0 },
    fondsRoulement3Mois: {
      salaires: 0,
      prelevementEntrepreneur: 0,
      coutsMarketing: 0,
      matieresPremières: 0,
      total: 0,
    },
    coutTotalProjet: 0,
    apportPersonnel: 0,
    besoinFinancement: 0,
  },
  planFinancement: {
    apportPersonnel: 0,
    sourcesExternes: [{ source: "", montant: 0 }],
    total: 0,
  },
  remboursementCashflow: {
    planRemboursement: {
      montantEmprunt: 0,
      dureeAnnees: 0,
      dureeMois: 0,
      tauxInteret: 0,
      tauxMensuel: 0,
      remboursementMensuel: 0,
      interetTotal: 0,
      paiementTotal: 0,
    },
    cashflowMensuel: {
      ventesEstimees: 0,
      coutVentes: 0,
      chargesFixes: 0,
      resultatBrut: 0,
      resultatNet: 0,
      cashflowNet: 0,
    },
  },
  compteResultat: {
    mois: MOIS_ANNEE.map((mois) => ({
      mois,
      totalVentes: 0,
      coutVentes: { achatMatieresPremières: 0, autresCouts: 0, mainOeuvre: 0, total: 0 },
      resultatBrut: 0,
      chargesFixes: {
        loyer: 0,
        electricite: 0,
        eau: 0,
        telephone: 0,
        transport: 0,
        salaires: 0,
        autres: 0,
        total: 0,
      },
      resultatNet: 0,
    })),
  },
});

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Fusionne un brouillon enregistré dans la structure vierge : un champ absent du brouillon
 * reprend sa valeur par défaut, un champ de type incorrect est ignoré.
 */
const mergeWithDefaults = (defaults: unknown, saved: unknown): unknown => {
  if (isPlainObject(defaults)) {
    if (!isPlainObject(saved)) return defaults;
    const result: Record<string, unknown> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      if (key in saved) result[key] = mergeWithDefaults(defaults[key], saved[key]);
    }
    return result;
  }
  if (Array.isArray(defaults)) return Array.isArray(saved) ? saved : defaults;
  return typeof saved === typeof defaults ? saved : defaults;
};

const clampPage = (page: unknown, totalPages: number): number =>
  typeof page === "number" && Number.isInteger(page) ? Math.min(Math.max(page, 1), totalPages) : 1;

export const loadDraft = (totalPages: number): BusinessPlanDraft | null => {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed) || !isPlainObject(parsed.data)) return null;

    return {
      data: mergeWithDefaults(createEmptyBusinessPlan(), parsed.data) as BusinessPlanData,
      currentPage: clampPage(parsed.currentPage, totalPages),
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : new Date().toISOString(),
    };
  } catch {
    // Brouillon illisible (JSON corrompu) ou stockage inaccessible (navigation privée).
    return null;
  }
};

/** Enregistre le brouillon. Renvoie la date d'enregistrement, ou null si le stockage a échoué. */
export const saveDraft = (data: BusinessPlanData, currentPage: number): Date | null => {
  try {
    const savedAt = new Date();
    const draft: BusinessPlanDraft = { data, currentPage, savedAt: savedAt.toISOString() };
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    return savedAt;
  } catch {
    // Stockage plein ou désactivé.
    return null;
  }
};

export const clearDraft = (): void => {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Rien à faire : le stockage est déjà inaccessible.
  }
};
