import React, { useMemo } from "react";
import type { ClerkReport } from "@/lib/clerk-processor";

export interface DailyReport {
  fileName: string;
  data: ClerkReport[];
}

interface WeeklySummaryTableProps {
  title: string;
  metric: keyof ClerkReport | "variancePercentStr";
  dailyReports: DailyReport[];
  icon: React.ReactNode;
}

export default function WeeklySummaryTable({ title, metric, dailyReports, icon }: WeeklySummaryTableProps) {
  const { entries, fileNames } = useMemo(() => {
    const clerkMap = new Map<string, Record<string, any>>();
    const names: string[] = [];

    dailyReports.forEach((report) => {
      names.push(report.fileName);
      report.data.forEach((clerk) => {
        if (!clerkMap.has(clerk.name)) {
          clerkMap.set(clerk.name, { Total: 0, TotalValues: [] as number[], name: clerk.name });
        }
        const record = clerkMap.get(clerk.name)!;
        record[report.fileName] = clerk[metric === "variancePercentStr" ? "variancePercent" : metric];
        
        const numericVal = clerk[metric === "variancePercentStr" ? "variancePercent" : metric];
        if (typeof numericVal === 'number') {
          if (metric !== "variancePercentStr" && metric !== "leafQuality") {
            record.Total += numericVal;
          } else {
            record.TotalValues.push(numericVal);
          }
        }
      });
    });

    const entries = Array.from(clerkMap.values()).sort((a, b) => a.name.localeCompare(b.name));
    
    // Average out percentages for the Total column
    entries.forEach(entry => {
      if (metric === "variancePercentStr" || metric === "leafQuality") {
        if (entry.TotalValues.length > 0) {
           entry.Total = entry.TotalValues.reduce((a: number, b: number) => a + b, 0) / entry.TotalValues.length;
        } else {
           entry.Total = 0;
        }
      }
    });

    return { entries, fileNames: names };
  }, [dailyReports, metric]);

  const formatValue = (val: any, isTotal: boolean = false) => {
    if (val === undefined || val === null) return "-";
    if (typeof val === "number") {
      if (metric === "variancePercentStr") return `${val.toFixed(2)}%`;
      if (metric === "loss" || metric === "gain" || metric === "varianceKg") {
         if (val > 0) return <span className="text-success font-medium">+{val.toFixed(1)}</span>;
         if (val < 0) return <span className="text-destructive font-medium">{val.toFixed(1)}</span>;
         return "0.0";
      }
      return val.toFixed(2);
    }
    return val;
  };

  return (
    <section className="bg-surface rounded-xl card-shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-border flex items-center gap-2">
        {icon}
        <h2 className="font-semibold tracking-tight text-foreground">{title}</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/50">
              <th className="px-6 py-3 text-[11px] uppercase tracking-wider text-muted-foreground font-bold whitespace-nowrap">
                Clerk Name
              </th>
              {fileNames.map((name) => (
                <th key={name} className="px-6 py-3 text-[11px] uppercase tracking-wider text-muted-foreground font-bold text-right whitespace-nowrap">
                  {name.replace(".xlsx", "").replace(".xls", "")}
                </th>
              ))}
              <th className="px-6 py-3 text-[11px] uppercase tracking-wider text-muted-foreground font-bold text-right whitespace-nowrap border-l border-border/50 bg-muted/30">
                {metric === "variancePercentStr" || metric === "leafQuality" ? "Avg" : "Total"}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={fileNames.length + 2} className="px-6 py-8 text-center text-sm text-muted-foreground">
                  No data available for this week.
                </td>
              </tr>
            ) : (
              entries.map((row, i) => (
                <tr key={i} className="hover:bg-muted/30 transition-colors border-b border-border/50 last:border-0">
                  <td className="px-6 py-3.5 text-sm font-medium text-foreground whitespace-nowrap">{row.name}</td>
                  {fileNames.map((name) => (
                    <td key={name} className="px-6 py-3.5 text-sm tabular-nums text-right whitespace-nowrap">
                      {formatValue(row[name])}
                    </td>
                  ))}
                  <td className="px-6 py-3.5 text-sm tabular-nums font-bold text-right whitespace-nowrap border-l border-border/50 bg-muted/10">
                    {metric === 'leafQuality' ? "-" : formatValue(row.Total, true)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
