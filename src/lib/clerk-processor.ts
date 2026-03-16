export interface ClerkReport {
  name: string;
  factoryKg: number;
  fieldKg: number;
  varianceKg: number;
  variancePercent: number;
  loss: number;
  gain: number;
  leafQuality: string;
}

export const extractClerkName = (rawString: string): string => {
  if (!rawString || typeof rawString !== "string") return "Unknown";
  const parts = rawString.split("/");
  return parts[parts.length - 1].trim() || "Unknown";
};

export const processExcelData = (raw: any[]): ClerkReport[] => {
  const map = new Map<string, { factoryKg: number; fieldKg: number; varianceKg: number; loss: number; gain: number; leafQuality: string }>();

  raw.forEach((row) => {
    // Try common column name variations
    const clerkCol = row["Clerk Name"] || row["clerk name"] || row["CLERK NAME"] || row["Clerk"] || "";
    const clerkName = extractClerkName(String(clerkCol));

    const existing = map.get(clerkName) || {
      factoryKg: 0,
      fieldKg: 0,
      varianceKg: 0,
      loss: 0,
      gain: 0,
      leafQuality: row["Leaf Quality"] || row["leaf quality"] || row["LEAF QUALITY"] || "N/A",
    };

    map.set(clerkName, {
      factoryKg: existing.factoryKg + (Number(row["Factory Kg"] || row["factory kg"] || row["FACTORY KG"] || 0) || 0),
      fieldKg: existing.fieldKg + (Number(row["Field Kg"] || row["field kg"] || row["FIELD KG"] || 0) || 0),
      varianceKg: existing.varianceKg + (Number(row["Variance Kg"] || row["variance kg"] || row["VARIANCE KG"] || 0) || 0),
      loss: existing.loss + (Number(row["Loss"] || row["loss"] || row["LOSS"] || 0) || 0),
      gain: existing.gain + (Number(row["Gain"] || row["gain"] || row["GAIN"] || 0) || 0),
      leafQuality: existing.leafQuality,
    });
  });

  return Array.from(map.entries()).map(([name, c]) => ({
    name,
    factoryKg: c.factoryKg,
    fieldKg: c.fieldKg,
    varianceKg: c.varianceKg,
    variancePercent: c.fieldKg !== 0 ? (c.varianceKg / c.fieldKg) * 100 : 0,
    loss: c.loss,
    gain: c.gain,
    leafQuality: c.leafQuality,
  }));
};
