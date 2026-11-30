import { apiClient, unwrap, ApiResponse } from "../config/api";
import { Study, StudyRequest } from "../types/study";

interface StudyList {
  studies: Study[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

const fileSlug = (study: Study) =>
  study.request.projectName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

export const studyService = {
  async generateStudy(request: StudyRequest): Promise<Study> {
    return unwrap(await apiClient.post<ApiResponse<{ study: Study }>>("/studies/generate", request)).study;
  },

  async getStudy(id: string): Promise<Study> {
    return unwrap(await apiClient.get<ApiResponse<{ study: Study }>>(`/studies/${id}`)).study;
  },

  async getUserStudies(): Promise<Study[]> {
    return unwrap(await apiClient.get<ApiResponse<StudyList>>("/studies")).studies;
  },

  async deleteStudy(id: string): Promise<void> {
    await apiClient.delete(`/studies/${id}`);
  },

  // Les bibliothèques d'export sont chargées à la demande pour ne pas alourdir
  // le chargement initial (contrainte « internet variable » du cahier des charges).
  async exportToPDF(study: Study): Promise<void> {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text(`Étude de marché - ${study.request.projectName}`, 20, 30);

    doc.setFontSize(16);
    doc.text("Résumé exécutif", 20, 50);
    doc.setFontSize(12);
    const summaryLines = doc.splitTextToSize(study.executiveSummary, 170) as string[];
    doc.text(summaryLines, 20, 60);

    let y = 60 + summaryLines.length * 5 + 20;
    doc.setFontSize(16);
    doc.text("Données du marché", 20, y);
    y += 10;
    doc.setFontSize(12);
    doc.text(`Taille du marché : ${study.marketData.marketSize.toLocaleString("fr-FR")} FCFA`, 20, y);
    y += 10;
    doc.text(`Taux de croissance : ${study.marketData.growthRate} %`, 20, y);

    doc.save(`etude-${fileSlug(study)}.pdf`);
  },

  async exportToExcel(study: Study): Promise<void> {
    const { default: ExcelJS } = await import("exceljs");
    const workbook = new ExcelJS.Workbook();

    const summary = workbook.addWorksheet("Résumé");
    summary.columns = [{ width: 24 }, { width: 50 }];
    summary.addRows([
      ["Projet", study.request.projectName],
      ["Secteur", study.request.sector],
      ["Marché cible", study.request.targetMarket],
      ["Localisation", study.request.location],
      ["Budget (FCFA)", study.request.budget],
      [],
      ["Taille du marché (FCFA)", study.marketData.marketSize],
      ["Taux de croissance (%)", study.marketData.growthRate],
    ]);

    const projections = workbook.addWorksheet("Projections");
    projections.addRow(["Année", "Revenus", "Coûts", "Profit", "ROI (%)"]).font = { bold: true };
    study.financialProjections.forEach((p) =>
      projections.addRow([p.year, p.revenue, p.costs, p.profit, p.roi])
    );

    const buffer = await workbook.xlsx.writeBuffer();
    downloadBlob(
      new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
      `etude-${fileSlug(study)}.xlsx`
    );
  },
};
