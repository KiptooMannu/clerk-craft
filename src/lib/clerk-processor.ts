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
  if (!rawString || typeof rawString !== "string") return "";
  const parts = rawString.split("/");
  return parts[parts.length - 1].trim() || "";
};

/** Parse a number that may have commas, parentheses for negatives, or % signs */
const parseNum = (val: any): number => {
  if (val == null || val === "") return 0;
  let s = String(val).replace(/%/g, "").replace(/,/g, "").trim();
  // Handle parenthesized negatives: (112.60) -> -112.60
  const parenMatch = s.match(/^\((.+)\)$/);
  if (parenMatch) s = "-" + parenMatch[1];
  const n = parseFloat(s);
  return isNaN(n) ? 0 : n;
};

/** Find a value from a row by trying multiple possible column name variations */
const getCol = (row: any, candidates: string[]): any => {
  for (const c of candidates) {
    if (row[c] !== undefined && row[c] !== null) return row[c];
  }
  // Try case-insensitive match
  const keys = Object.keys(row);
  for (const c of candidates) {
    const found = keys.find((k) => k.toLowerCase().trim() === c.toLowerCase().trim());
    if (found && row[found] !== undefined) return row[found];
  }
  return undefined;
};

export const processExcelData = (raw: any[]): ClerkReport[] => {
  const map = new Map<string, { factoryKg: number; fieldKg: number; varianceKg: number; kgPerCrateValues: number[] }>();

  // Log first row keys for debugging
  if (raw.length > 0) {
    console.log("Excel columns detected:", Object.keys(raw[0]));
  }

  raw.forEach((row) => {
    // Get the clerk/vehicle column
    const clerkCol = getCol(row, [
      "Vehicle/Driver/Clerk",
      "vehicle/driver/clerk",
      "Clerk Name",
      "clerk name",
      "Clerk",
    ]);

    const clerkStr = String(clerkCol || "").trim();

    // Skip summary rows, empty rows, and sub-total rows
    if (!clerkStr || clerkStr.toLowerCase().includes("sub-total") || clerkStr.toLowerCase().includes("today's summary") || clerkStr.toLowerCase() === "undefined") {
      return;
    }

    const clerkName = extractClerkName(clerkStr);
    if (!clerkName) return;

    const fieldKg = parseNum(getCol(row, ["Field Kgs", "Field Kg", "field kgs", "FIELD KGS"]));
    const factoryKg = parseNum(getCol(row, ["Factory Kgs", "Factory Kg", "factory kgs", "FACTORY KGS"]));
    const varianceKg = parseNum(getCol(row, ["Var Kgs", "Variance Kg", "var kgs", "VAR KGS"]));
    const kgPerCrate = parseNum(getCol(row, ["Kgs/Crate", "Kg/Crate", "kgs/crate", "KGS/CRATE"]));

    // Skip rows with no meaningful data (empty runs)
    if (fieldKg === 0 && factoryKg === 0) return;

    const existing = map.get(clerkName) || {
      factoryKg: 0,
      fieldKg: 0,
      varianceKg: 0,
      kgPerCrateValues: [] as number[],
    };

    map.set(clerkName, {
      factoryKg: existing.factoryKg + factoryKg,
      fieldKg: existing.fieldKg + fieldKg,
      varianceKg: existing.varianceKg + varianceKg,
      kgPerCrateValues: [...existing.kgPerCrateValues, ...(kgPerCrate > 0 ? [kgPerCrate] : [])],
    });
  });

  return Array.from(map.entries()).map(([name, c]) => {
    const variancePercent = c.fieldKg !== 0 ? (c.varianceKg / c.fieldKg) * 100 : 0;
    const gain = c.varianceKg > 0 ? c.varianceKg : 0;
    const loss = c.varianceKg < 0 ? Math.abs(c.varianceKg) : 0;
    // LC% = (avg Kg/Crate / 20) * 100
    const avgKgPerCrate = c.kgPerCrateValues.length > 0
      ? c.kgPerCrateValues.reduce((a, b) => a + b, 0) / c.kgPerCrateValues.length
      : 0;
    const leafQuality = avgKgPerCrate > 0 ? (avgKgPerCrate / 20) * 100 : 0;

    return {
      name,
      factoryKg: c.factoryKg,
      fieldKg: c.fieldKg,
      varianceKg: c.varianceKg,
      variancePercent,
      loss,
      gain,
      leafQuality: leafQuality > 0 ? `${leafQuality.toFixed(1)}%` : "N/A",
    };
  });
};
