import React, { useState, useCallback, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Save,
  Download,
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  RotateCcw,
} from "lucide-react";
import Button from "../components/UI/Button";
import Modal from "../components/UI/Modal";
import { toast } from "react-hot-toast";

// Architecture modulaire - Composants Business Plan
import { BusinessPlanData } from "../components/BusinessPlan/types/BusinessPlanTypes";
import { BusinessPlanCalculations } from "../components/BusinessPlan/shared/CalculationUtils";
import {
  createEmptyBusinessPlan,
  loadDraft,
  saveDraft,
  clearDraft,
} from "../components/BusinessPlan/shared/draftStorage";
import Page1IdeeForm from "../components/BusinessPlan/forms/Page1IdeeForm";
import Page2MarcheForm from "../components/BusinessPlan/forms/Page2MarcheForm";
import Page3RessourcesForm from "../components/BusinessPlan/forms/Page3RessourcesForm";
import Page4CoutsForm from "../components/BusinessPlan/forms/Page4CoutsForm";
import Page5FinancementGlobalForm from "../components/BusinessPlan/forms/Page5FinancementGlobalForm";
import Page6PlanFinancementForm from "../components/BusinessPlan/forms/Page6PlanFinancementForm";
import Page7RemboursementCashflowForm from "../components/BusinessPlan/forms/Page7RemboursementCashflowForm";
import Page8CompteResultatForm from "../components/BusinessPlan/forms/Page8CompteResultatForm";

// Configuration des pages - Architecture modulaire
import {
  PAGES_CONFIG,
  TOTAL_PAGES,
} from "../components/BusinessPlan/config/PagesConfig";

const AUTOSAVE_DELAY_MS = 800;
const COMING_SOON = "Disponible prochainement";

const formatTime = (date: Date) =>
  date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

const BusinessPlanPage: React.FC = () => {
  const navigate = useNavigate();

  // Brouillon restauré depuis l'appareil (lu une seule fois, au montage).
  const [initialDraft] = useState(() => loadDraft(TOTAL_PAGES));

  const [currentPage, setCurrentPage] = useState(initialDraft?.currentPage ?? 1);
  const [formData, setFormData] = useState<BusinessPlanData>(
    () => initialDraft?.data ?? createEmptyBusinessPlan()
  );
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(
    initialDraft ? new Date(initialDraft.savedAt) : null
  );
  const [storageAvailable, setStorageAvailable] = useState(true);
  // Change à chaque « Recommencer » : force le remontage des étapes, qui gardent un état local.
  const [formKey, setFormKey] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    if (initialDraft) {
      toast.success(
        `Brouillon restauré (enregistré à ${formatTime(new Date(initialDraft.savedAt))})`,
        { id: "brouillon-restaure" }
      );
    }
  }, [initialDraft]);

  // Sauvegarde automatique sur l'appareil, après une courte pause de saisie.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedAt = saveDraft(formData, currentPage);
      setStorageAvailable(savedAt !== null);
      if (savedAt) setLastSavedAt(savedAt);
    }, AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [formData, currentPage]);

  const completedPages = useMemo(
    () =>
      PAGES_CONFIG.map((page) => page.id).filter(
        (pageId) => BusinessPlanCalculations.validatePage(pageId, formData).isValid
      ),
    [formData]
  );
  const isPageCompleted = (pageId: number) => completedPages.includes(pageId);

  // Gestionnaire de mise à jour des données
  const handleDataUpdate = useCallback((updates: Partial<BusinessPlanData>) => {
    setFormData((prev) => ({ ...prev, ...updates }));
  }, []);

  // La progression affichée provient de BusinessPlanCalculations.validatePage.
  const handlePageValidation = useCallback((_isValid: boolean) => {}, []);

  // Navigation entre pages
  const goToPage = (pageNumber: number) => {
    if (pageNumber >= 1 && pageNumber <= TOTAL_PAGES) {
      setCurrentPage(pageNumber);
    }
  };

  const nextPage = () => goToPage(currentPage + 1);
  const prevPage = () => goToPage(currentPage - 1);

  const progress = Math.round((completedPages.length / TOTAL_PAGES) * 100);

  // Sauvegarde immédiate (bouton « Sauvegarder »)
  const saveNow = () => {
    const savedAt = saveDraft(formData, currentPage);
    setStorageAvailable(savedAt !== null);
    if (savedAt) {
      setLastSavedAt(savedAt);
      toast.success("Brouillon enregistré sur cet appareil");
    } else {
      toast.error(
        "Impossible d'enregistrer sur cet appareil (stockage plein ou navigation privée)."
      );
    }
  };

  const restart = () => {
    clearDraft();
    setFormData(createEmptyBusinessPlan());
    setCurrentPage(1);
    setLastSavedAt(null);
    setFormKey((key) => key + 1);
    setShowResetConfirm(false);
    toast.success("Nouveau business plan : le brouillon précédent a été effacé.");
  };

  const formProps = {
    data: formData,
    onUpdate: handleDataUpdate,
    onValidate: handlePageValidation,
    isLoading: false,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FBE3DA] via-white to-[#FBE3DA]">
      {/* Header avec progression */}
      <div className="bg-white/95 backdrop-blur-md shadow-lg border-b border-[#751F20]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate("/")}
                className="p-2 rounded-lg text-[#751F20] hover:bg-[#751F20]/10 transition-all duration-200"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-[#751F20] via-[#8B2635] to-[#751F20] bg-clip-text text-transparent">
                  Business Plan - {formData.titre || "Nouveau projet"}
                </h1>
                <p className="text-sm text-gray-600">
                  Étape {currentPage} sur {TOTAL_PAGES} • {progress}% complété
                </p>
                <p className="text-xs text-gray-500" aria-live="polite">
                  {!storageAvailable
                    ? "⚠️ Sauvegarde impossible sur cet appareil"
                    : lastSavedAt
                    ? `Brouillon enregistré sur cet appareil à ${formatTime(lastSavedAt)}`
                    : "Brouillon non enregistré"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Fonctions pas encore disponibles : affichées comme telles, jamais simulées. */}
              <Button
                variant="outline"
                size="sm"
                disabled
                title={COMING_SOON}
                aria-label={`Assistant IA : ${COMING_SOON.toLowerCase()}`}
                className="border-gray-300 text-gray-400 cursor-not-allowed"
              >
                <HelpCircle className="w-4 h-4 mr-2" />
                Assistant IA
                <span className="ml-2 text-[10px] uppercase tracking-wide bg-gray-100 rounded px-1.5 py-0.5">
                  Bientôt
                </span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowResetConfirm(true)}
                className="border-[#751F20]/30 text-[#751F20] hover:bg-[#751F20]/10"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Recommencer
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={saveNow}
                className="border-[#751F20]/30 text-[#751F20] hover:bg-[#751F20]/10"
              >
                <Save className="w-4 h-4 mr-2" />
                Sauvegarder
              </Button>

              <Button
                size="sm"
                disabled
                title={COMING_SOON}
                aria-label={`Exporter en PDF : ${COMING_SOON.toLowerCase()}`}
                className="!bg-gray-300 !text-gray-600 cursor-not-allowed"
              >
                <Download className="w-4 h-4 mr-2" />
                Exporter PDF
                <span className="ml-2 text-[10px] uppercase tracking-wide bg-white/60 rounded px-1.5 py-0.5">
                  Bientôt
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar avec navigation */}
          <div className="lg:col-span-1">
            {/* Barre latérale fixe sur grand écran ; bloc normal (non superposé) sur mobile. */}
            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#751F20]/10 flex flex-col lg:fixed lg:left-8 lg:top-24 lg:bottom-4 lg:w-80 lg:z-40 lg:overflow-y-auto">
              <div className="flex items-center space-x-2 mb-6 flex-shrink-0 p-6 pb-0">
                <div className="w-2 h-8 bg-gradient-to-b from-[#751F20] to-[#8B2635] rounded-full"></div>
                <h3 className="font-bold text-gray-900">Navigation</h3>
              </div>

              <div className="px-6 pb-6">
                <nav className="space-y-3">
                {PAGES_CONFIG.map((page) => {
                  const isCompleted = isPageCompleted(page.id);
                  const isCurrent = currentPage === page.id;

                  return (
                    <motion.button
                      key={page.id}
                      onClick={() => goToPage(page.id)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-left transition-all duration-300 group ${
                        isCurrent
                          ? "bg-gradient-to-r from-[#751F20]/10 to-[#8B2635]/10 text-[#751F20] border-2 border-[#751F20]/20 shadow-md"
                          : "text-gray-600 hover:bg-gray-50 border-2 border-transparent hover:border-[#751F20]/10"
                      }`}
                    >
                      {/* Contenu principal */}
                      <div className="flex items-center space-x-3">
                        {/* Icône à gauche */}
                        <div
                          className={`flex-shrink-0 transition-colors ${
                            isCurrent
                              ? "text-[#751F20]"
                              : isCompleted
                              ? "text-[#751F20]"
                              : "text-gray-400 group-hover:text-[#751F20]"
                          }`}
                        >
                          <div className="w-5 h-5 bg-current rounded"></div>
                        </div>

                        {/* Contenu */}
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-sm font-semibold truncate transition-colors ${
                              isCurrent
                                ? "text-[#751F20]"
                                : "text-gray-700 group-hover:text-[#751F20]"
                            }`}
                          >
                            {page.title}
                          </p>
                        </div>
                      </div>

                      {/* Validation à droite */}
                      <div className="flex-shrink-0">
                        {isCompleted && (
                          <div className="w-6 h-6 rounded-full bg-gradient-to-r from-[#751F20] to-[#8B2635] flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
                </nav>
              </div>
            </div>
          </div>

          {/* Contenu principal */}
          <div className="lg:col-span-3 lg:ml-96 ml-0" key={formKey}>
            <AnimatePresence mode="wait">
              {currentPage === 1 ? (
                <Page1IdeeForm
                  {...formProps}
                />
              ) : currentPage === 2 ? (
                <Page2MarcheForm
                  {...formProps}
                />
              ) : currentPage === 3 ? (
                <Page3RessourcesForm
                  {...formProps}
                />
              ) : currentPage === 4 ? (
                <Page4CoutsForm
                  {...formProps}
                />
              ) : currentPage === 5 ? (
                <Page5FinancementGlobalForm
                  {...formProps}
                />
              ) : currentPage === 6 ? (
                <Page6PlanFinancementForm
                  {...formProps}
                />
              ) : currentPage === 7 ? (
                <Page7RemboursementCashflowForm
                  {...formProps}
                />
              ) : (
                <Page8CompteResultatForm
                  {...formProps}
                />
              )}
            </AnimatePresence>

            {/* Navigation entre pages */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between mt-8 bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-[#751F20]/10"
            >
              <Button
                variant="outline"
                onClick={prevPage}
                disabled={currentPage === 1}
                className="!border-[#751F20]/30 !text-[#751F20] hover:!bg-[#751F20]/10 hover:!border-[#751F20]/50 disabled:opacity-50 disabled:cursor-not-allowed !focus:ring-[#751F20]/20"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Précédent
              </Button>

              <div className="flex items-center space-x-4">
                <div className="text-sm text-gray-600 font-medium">
                  Étape {currentPage} sur {TOTAL_PAGES}
                </div>
                <div className="flex space-x-1">
                  {Array.from({ length: TOTAL_PAGES }, (_, i) => (
                    <div
                      key={i + 1}
                      className={`w-2 h-2 rounded-full transition-all duration-300 ${
                        i + 1 === currentPage
                          ? "bg-[#751F20] scale-125"
                          : i + 1 < currentPage
                          ? "bg-[#8B2635]"
                          : "bg-gray-300"
                      }`}
                    />
                  ))}
                </div>
              </div>

              <Button
                onClick={nextPage}
                disabled={currentPage === TOTAL_PAGES}
                className="!bg-gradient-to-r from-[#751F20] to-[#8B2635] hover:from-[#5a1618] hover:to-[#6b1e2a] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                Suivant
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Confirmation avant d'effacer le brouillon */}
      <Modal
        isOpen={showResetConfirm}
        onClose={() => setShowResetConfirm(false)}
        title="Recommencer un nouveau business plan ?"
      >
        <div className="space-y-4">
          <p className="text-gray-600">
            Le brouillon enregistré sur cet appareil sera définitivement effacé.
            Cette action est irréversible.
          </p>
          <div className="flex justify-end space-x-3">
            <Button variant="outline" onClick={() => setShowResetConfirm(false)}>
              Annuler
            </Button>
            <Button onClick={restart} className="!bg-[#751F20] hover:!bg-[#5a1618]">
              Effacer et recommencer
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default BusinessPlanPage;
