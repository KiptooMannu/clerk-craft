import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { ClerkReport } from "./clerk-processor";

export const generateReportPDF = (
  data: ClerkReport[],
  title: string,
  includeVariancePercent: boolean = true
) => {
  const doc = new jsPDF({ orientation: "landscape" });

  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`Generated on ${new Date().toLocaleDateString()} — ${data.length} clerks`, 14, 25);
  doc.setTextColor(0);

  const headers = [
    "Clerk Name",
    "Factory (Kg)",
    "Field (Kg)",
    "Variance (Kg)",
    ...(includeVariancePercent ? ["Var %"] : []),
    "Loss",
    "Gain",
    "Leaf Quality",
  ];

  const rows = data.map((d) => [
    d.name,
    d.factoryKg.toFixed(2),
    d.fieldKg.toFixed(2),
    d.varianceKg.toFixed(2),
    ...(includeVariancePercent ? [`${d.variancePercent.toFixed(2)}%`] : []),
    d.loss.toFixed(1),
    d.gain.toFixed(1),
    d.leafQuality,
  ]);

  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 30,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [250, 250, 250] },
  });

  return doc;
};

export const generatePerformancePDF = (
  gainLeaders: ClerkReport[],
  lossWatchlist: ClerkReport[],
  highVariance: ClerkReport[],
  leafQuality: ClerkReport[]
) => {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text("Performance Summary", 14, 18);
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 25);
  doc.setTextColor(0);

  let y = 32;

  const addSection = (title: string, items: ClerkReport[], metric: keyof ClerkReport, suffix = "") => {
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text(title, 14, y);
    y += 2;

    autoTable(doc, {
      head: [["#", "Clerk Name", "Value"]],
      body: items.map((item, i) => [
        String(i + 1),
        item.name,
        `${Number(item[metric]).toFixed(1)}${suffix}`,
      ]),
      startY: y,
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [37, 99, 235], textColor: 255 },
      margin: { left: 14 },
    });

    y = (doc as any).lastAutoTable.finalY + 12;
  };

  addSection("Gain Leaders", gainLeaders, "gain");
  addSection("Loss Watchlist", lossWatchlist, "loss");

  // Check if we need a new page
  if (y > 220) {
    doc.addPage();
    y = 20;
  }

  addSection("Highest Variance", highVariance, "variancePercent", "%");
  addSection("Leaf Quality (by Factory Kg)", leafQuality, "factoryKg", " kg");

  return doc;
};
