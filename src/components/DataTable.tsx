import type { ClerkReport } from "@/lib/clerk-processor";

interface DataTableProps {
  data: ClerkReport[];
  title: string;
  icon: React.ReactNode;
  showVariancePercent?: boolean;
}

export default function DataTable({ data, title, icon, showVariancePercent = true }: DataTableProps) {
  const columns = [
    { key: "name", label: "Clerk Name", align: "left" as const },
    { key: "factoryKg", label: "Factory (Kg)", align: "right" as const },
    { key: "fieldKg", label: "Field (Kg)", align: "right" as const },
    { key: "varianceKg", label: "Variance (Kg)", align: "right" as const },
    ...(showVariancePercent ? [{ key: "variancePercent", label: "Var %", align: "right" as const }] : []),
    { key: "loss", label: "Loss", align: "right" as const },
    { key: "gain", label: "Gain", align: "right" as const },
    { key: "leafQuality", label: "Leaf Quality", align: "left" as const },
  ];

  return (
    <section className="bg-surface rounded-xl card-shadow overflow-hidden">
      <div className="px-6 py-4 border-b border-border flex items-center gap-2">
        {icon}
        <h2 className="font-semibold tracking-tight text-foreground">{title}</h2>
        <span className="ml-auto text-[10px] uppercase tracking-wider text-muted-foreground font-bold">
          {data.length} clerks
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-muted/50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-6 py-3 text-[11px] uppercase tracking-wider text-muted-foreground font-bold ${
                    col.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((clerk, i) => (
              <tr key={i} className="hover:bg-muted/30 transition-colors border-b border-border/50 last:border-0">
                <td className="px-6 py-3.5 text-sm font-medium text-foreground">{clerk.name}</td>
                <td className="px-6 py-3.5 text-sm tabular-nums text-muted-foreground text-right">{clerk.factoryKg.toFixed(2)}</td>
                <td className="px-6 py-3.5 text-sm tabular-nums text-muted-foreground text-right">{clerk.fieldKg.toFixed(2)}</td>
                <td className="px-6 py-3.5 text-sm tabular-nums text-muted-foreground text-right">{clerk.varianceKg.toFixed(2)}</td>
                {showVariancePercent && (
                  <td className="px-6 py-3.5 text-sm tabular-nums text-muted-foreground text-right">{clerk.variancePercent.toFixed(2)}%</td>
                )}
                <td className="px-6 py-3.5 text-sm tabular-nums text-destructive text-right font-medium">
                  {clerk.loss > 0 ? `-${clerk.loss.toFixed(1)}` : "0.0"}
                </td>
                <td className="px-6 py-3.5 text-sm tabular-nums text-success text-right font-medium">
                  {clerk.gain > 0 ? `+${clerk.gain.toFixed(1)}` : "0.0"}
                </td>
                <td className="px-6 py-3.5 text-sm text-muted-foreground">{clerk.leafQuality}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
