import React, { useState, useCallback } from "react";
import * as XLSX from "xlsx";
import { Download, Upload, FileSpreadsheet, TrendingUp, TrendingDown, Activity, Leaf, Check, FileDown } from "lucide-react";
import { processExcelData, type ClerkReport } from "@/lib/clerk-processor";
import DataTable from "@/components/DataTable";
import PerformanceCard from "@/components/PerformanceCard";
import WeeklySummaryTable, { type DailyReport } from "@/components/WeeklySummaryTable";
import { toast } from "sonner";
import { generateReportPDF, generatePerformancePDF } from "@/lib/pdf-generator";

const Index = () => {
  const [data, setData] = useState<ClerkReport[]>([]);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFileUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    if (files.length === 1) {
      setFileName(files[0].name);
    } else {
      setFileName(`${files.length} files`);
    }

    const allRawData: any[] = [];
    const newDailyReports: DailyReport[] = [];
    let processedCount = 0;

    Array.from(files).forEach((file: any) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const bstr = evt.target?.result;
          const wb = XLSX.read(bstr, { type: "binary" });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rawData = XLSX.utils.sheet_to_json(ws) as any[];

          allRawData.push(...rawData);

          const dailyProcessed = processExcelData(rawData);
          newDailyReports.push({
            fileName: file.name,
            data: dailyProcessed
          });
        } catch {
          toast.error(`Invalid file format for ${file.name}.`);
        }

        processedCount++;
        if (processedCount === files.length) {
          if (allRawData.length === 0) {
            toast.error("The uploaded files contain no data rows.");
            setIsProcessing(false);
            return;
          }

          const processed = processExcelData(allRawData);
          setData(processed);
          
          newDailyReports.sort((a, b) => a.fileName.localeCompare(b.fileName));
          setDailyReports(newDailyReports);
          
          toast.success(`Processed ${allRawData.length} rows into ${processed.length} clerk records.`);
          setIsProcessing(false);
        }
      };
      reader.readAsBinaryString(file);
    });
  }, []);

  const exportToExcel = useCallback(() => {
    const ws = XLSX.utils.json_to_sheet(
      data.map((d) => ({
        "Clerk Name": d.name,
        "Factory Kg": d.factoryKg,
        "Field Kg": d.fieldKg,
        "Variance Kg": d.varianceKg,
        "Variance %": Number(d.variancePercent.toFixed(2)),
        Loss: d.loss,
        Gain: d.gain,
        "Leaf Quality": d.leafQuality,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Clerk Report");
    XLSX.writeFile(wb, "Processed_Clerk_Report.xlsx");
    toast.success("Report exported successfully.");
  }, [data]);

  const gainLeaders = [...data].sort((a, b) => b.gain - a.gain).slice(0, 5);
  const lossWatchlist = [...data].sort((a, b) => b.loss - a.loss).slice(0, 5);
  const highVariance = [...data].sort((a, b) => Math.abs(b.variancePercent) - Math.abs(a.variancePercent)).slice(0, 5);
  const leafQualityList = [...data].sort((a, b) => a.leafQuality.localeCompare(b.leafQuality)).slice(0, 5);

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Clerk Performance Processor</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {data.length > 0
                ? `${data.length} clerks from "${fileName}"`
                : "Upload Excel logs to generate aggregated reports."}
            </p>
          </div>

          <div className="flex gap-3">
            <label className="flex items-center gap-2 px-4 py-2 bg-surface card-shadow border border-border rounded-lg cursor-pointer hover:bg-muted transition-all text-sm font-medium text-foreground">
              <Upload size={16} />
              {isProcessing ? "Processing…" : "Upload XLSX"}
              <input
                type="file"
                className="hidden"
                multiple
                onChange={handleFileUpload}
                accept=".xlsx,.xls"
                disabled={isProcessing}
              />
            </label>
            {data.length > 0 && (
              <button
                onClick={exportToExcel}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-all text-sm font-medium"
              >
                <Download size={16} />
                Export Report
              </button>
            )}
          </div>
        </header>

        {data.length > 0 ? (
          <div className="space-y-10">
            {/* Report 1: Full aggregated report */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span />
                <button
                  onClick={() => {
                    generateReportPDF(data, "Aggregated Clerk Report", true).save("Report_1_Aggregated.pdf");
                    toast.success("Report 1 PDF downloaded.");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-surface card-shadow rounded-md transition-colors"
                >
                  <FileDown size={14} />
                  Download PDF
                </button>
              </div>
              <DataTable
                data={data}
                title="Report 1 — Aggregated Clerk Report"
                icon={<FileSpreadsheet size={18} className="text-muted-foreground" />}
                showVariancePercent={true}
              />
            </div>

            {/* Report 2: Summary report */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span />
                <button
                  onClick={() => {
                    generateReportPDF(data, "Clerk Summary", false).save("Report_2_Summary.pdf");
                    toast.success("Report 2 PDF downloaded.");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-surface card-shadow rounded-md transition-colors"
                >
                  <FileDown size={14} />
                  Download PDF
                </button>
              </div>
              <DataTable
                data={data}
                title="Report 2 — Clerk Summary"
                icon={<Check size={18} className="text-muted-foreground" />}
                showVariancePercent={false}
              />
            </div>

            {/* Performance Summaries */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-semibold tracking-tight text-foreground">Performance Summary</h2>
                <button
                  onClick={() => {
                    generatePerformancePDF(gainLeaders, lossWatchlist, highVariance, leafQualityList).save("Performance_Summary.pdf");
                    toast.success("Performance Summary PDF downloaded.");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-surface card-shadow rounded-md transition-colors"
                >
                  <FileDown size={14} />
                  Download PDF
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <PerformanceCard
                  title="Gain Leaders"
                  icon={<TrendingUp className="text-success" size={18} />}
                  data={gainLeaders}
                  metric="gain"
                  color="text-success"
                />
                <PerformanceCard
                  title="Loss Watchlist"
                  icon={<TrendingDown className="text-destructive" size={18} />}
                  data={lossWatchlist}
                  metric="loss"
                  color="text-destructive"
                />
                <PerformanceCard
                  title="Highest Variance"
                  icon={<Activity className="text-primary" size={18} />}
                  data={highVariance}
                  metric="variancePercent"
                  suffix="%"
                  color="text-primary"
                />
                <PerformanceCard
                  title="Leaf Quality"
                  icon={<Leaf className="text-success" size={18} />}
                  data={leafQualityList}
                  metric="factoryKg"
                  suffix=" kg"
                  color="text-muted-foreground"
                />
              </div>
            </div>

            {/* Weekly Summary Tables (Only show if multiple files) */}
            {dailyReports.length > 1 && (
              <div className="space-y-10 pt-8 border-t border-border mt-10">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-foreground mb-6">Weekly Progress Reports</h2>
                </div>

                <WeeklySummaryTable
                  title="Table 1 — Gain / Loss Summary"
                  metric="varianceKg"
                  dailyReports={dailyReports}
                  icon={<TrendingUp size={18} className="text-muted-foreground" />}
                />

                <WeeklySummaryTable
                  title="Table 2 — Factory Kg Summary"
                  metric="factoryKg"
                  dailyReports={dailyReports}
                  icon={<Activity size={18} className="text-muted-foreground" />}
                />

                <WeeklySummaryTable
                  title="Table 3 — Variance % Summary"
                  metric="variancePercentStr"
                  dailyReports={dailyReports}
                  icon={<Activity size={18} className="text-muted-foreground" />}
                />
              </div>
            )}
          </div>
        ) : (
          /* Empty State */
          <div className="h-72 border-2 border-dashed border-border rounded-2xl flex flex-col items-center justify-center text-muted-foreground">
            <FileSpreadsheet size={48} strokeWidth={1} className="mb-4 opacity-20" />
            <p className="text-sm">No data processed. Upload an Excel file to begin.</p>
            <p className="text-xs mt-1 text-muted-foreground/60">Supports .xlsx files with Clerk Name, Factory Kg, Field Kg columns</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
