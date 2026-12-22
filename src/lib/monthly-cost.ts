export type CostInput = {
  rent: number;
  maintenanceCharge?: number | null;
  electricityNote?: string | null;
  foodIncluded?: boolean;
  foodCharge?: number | null;
  deposit?: number | null;
  oneTimeCharge?: number | null;
};

export type MonthlyCost = {
  rent: number;
  maintenance: number;
  fixedElectricity: number;
  electricityLabel: string;
  electricityVaries: boolean;
  food: number;
  total: number;
  /** Total plus first deposit and one-time charges. Null when deposit is unknown. */
  moveInCash: number | null;
};

function amountFromNote(note: string) {
  const match = note.match(/₹\s?([\d,]+)/);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(value) ? value : null;
}

export function electricityCost(note: string | null | undefined) {
  if (!note || /included/i.test(note)) {
    return { fixed: 0, varies: false, label: "Included in rent" };
  }
  const amount = amountFromNote(note);
  if (/fixed/i.test(note)) {
    return {
      fixed: amount ?? 0,
      varies: amount == null,
      label: amount != null ? `Fixed ₹${amount.toLocaleString("en-IN")}/month` : "Fixed monthly, amount not stated",
    };
  }
  return {
    fixed: 0,
    varies: true,
    label: amount != null ? `As per meter (₹${amount}/unit)` : "As per meter",
  };
}

export function monthlyCost(input: CostInput): MonthlyCost {
  const maintenance = input.maintenanceCharge ?? 0;
  const electricity = electricityCost(input.electricityNote);
  const food = !input.foodIncluded && input.foodCharge ? input.foodCharge : 0;
  const total = input.rent + maintenance + electricity.fixed;
  const moveInCash =
    input.deposit == null ? null : total + input.deposit + (input.oneTimeCharge ?? 0);
  return {
    rent: input.rent,
    maintenance,
    fixedElectricity: electricity.fixed,
    electricityLabel: electricity.label,
    electricityVaries: electricity.varies,
    food,
    total,
    moveInCash,
  };
}

export function depositRefundText(days: number | null | undefined, terms: string | null | undefined) {
  const parts: string[] = [];
  if (days != null) {
    parts.push(days === 0 ? "Returned on the day you move out" : `Returned within ${days} days after you move out`);
  }
  if (terms?.trim()) parts.push(terms.trim());
  return parts.length ? parts.join(". ") : "Ask the owner when the deposit is returned and what can be deducted.";
}
