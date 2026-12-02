/**
 * Shared India GST calculation helpers matching server/index.js exactly
 * (MRP Tax-Inclusive vs Tax-Exclusive, plus paise-accurate CGST/SGST split).
 */

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const round4 = (n) => Math.round((Number(n) || 0) * 10000) / 10000;

export function splitCgstSgst(gstAmount) {
  const g = round2(gstAmount);
  const cgst = round2(g / 2);
  const sgst = round2(g - cgst);
  return { cgst, sgst };
}

export function computeSaleLine({ catalogPrice, qty, gstRate, gstEnabled, gstInclusive }) {
  const q = Number(qty) || 0;
  const price = Number(catalogPrice) || 0;
  const rate = gstEnabled ? Math.max(0, Number(gstRate) || 0) : 0;
  if (!gstEnabled || rate <= 0 || q <= 0) {
    const lineTaxable = round2(q * price);
    return { unitPrice: round4(price), appliedRate: rate, lineTaxable, lineGst: 0, lineGross: lineTaxable };
  }
  if (gstInclusive) {
    const lineGross = round2(q * price);
    const lineTaxable = round2(lineGross / (1 + rate / 100));
    const lineGst = round2(lineGross - lineTaxable);
    const unitPrice = round4(lineTaxable / q);
    return { unitPrice, appliedRate: rate, lineTaxable, lineGst, lineGross };
  }
  const lineTaxable = round2(q * price);
  const lineGst = round2((lineTaxable * rate) / 100);
  const lineGross = round2(lineTaxable + lineGst);
  return { unitPrice: round4(price), appliedRate: rate, lineTaxable, lineGst, lineGross };
}
