import { ReactNode } from "react";
import type { ClerkReport } from "@/lib/clerk-processor";

interface PerformanceCardProps {
  title: string;
  icon: ReactNode;
  data: ClerkReport[];
  metric: keyof ClerkReport;
  color: string;
  suffix?: string;
}

export default function PerformanceCard({ title, icon, data, metric, color, suffix = "" }: PerformanceCardProps) {
  return (
    <div className="bg-surface rounded-xl card-shadow overflow-hidden">
      <div className="px-4 py-3 border-b border-border flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-semibold tracking-tight text-foreground">{title}</h3>
      </div>
      <div className="p-2">
        {data.length === 0 && (
          <p className="text-xs text-muted-foreground p-2">No data available.</p>
        )}
        {data.map((item, i) => (
          <div key={i} className="flex justify-between items-center p-2 rounded-md hover:bg-muted transition-colors">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-muted-foreground w-4">{i + 1}</span>
              <span className="text-xs font-medium text-foreground">{item.name}</span>
            </div>
            <span className={`text-xs font-bold tabular-nums ${color}`}>
              {Number(item[metric]).toFixed(1)}{suffix}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
