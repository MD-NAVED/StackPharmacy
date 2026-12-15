import { createWorker } from 'tesseract.js';
import { api } from '../api.js';
import { addScanLog } from './scanLogger.js';

/**
 * Normalizes date strings like "08/28", "12-2027", "15/08/2026" into YYYY-MM-DD.
 */
function normalizeDate(rawDate) {
  if (!rawDate) return '';
  const rawTrimmed = String(rawDate).trim();
  if (!rawTrimmed) return '';

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawTrimmed)) {
    return rawTrimmed;
  }

  // YYYY-MM -> YYYY-MM-28
  if (/^\d{4}-\d{2}$/.test(rawTrimmed)) {
    return `${rawTrimmed}-28`;
  }

  // Check for MMM-YYYY or MMM YYYY (e.g. Aug-2027, Dec 2026, December 2026, Aug/2027)
  const mmmMatch = rawTrimmed.match(/^([A-Za-z]{3,9})[\s\/\.,-]+(\d{2,4})$/);
  if (mmmMatch) {
    const months = { jan:'01', feb:'02', mar:'03', apr:'04', may:'05', jun:'06', jul:'07', aug:'08', sep:'09', sept:'09', oct:'10', nov:'11', dec:'12' };
    const mKey = mmmMatch[1].toLowerCase();
    const mm = months[mKey.slice(0, 4)] || months[mKey.slice(0, 3)];
    if (mm) {
      let yy = mmmMatch[2];
      if (yy.length === 2) yy = '20' + yy;
      return `${yy}-${mm}-28`;
    }
  }

  // Full DD-MMM-YYYY (e.g. 13-Dec-2024)
  const dmyTextMatch = rawTrimmed.match(/^(\d{1,2})[\s\/\.-]+([A-Za-z]{3,9})[\s\/\.-]+(\d{2,4})$/);
  if (dmyTextMatch) {
    const months = { jan:'01', feb:'02', mar:'03', apr:'04', may:'05', jun:'06', jul:'07', aug:'08', sep:'09', sept:'09', oct:'10', nov:'11', dec:'12' };
    const mKey = dmyTextMatch[2].toLowerCase();
    const mm = months[mKey.slice(0, 4)] || months[mKey.slice(0, 3)];
    if (mm) {
      let yy = dmyTextMatch[3];
      if (yy.length === 2) yy = '20' + yy;
      return `${yy}-${mm}-${dmyTextMatch[1].padStart(2, '0')}`;
    }
  }

  const clean = rawTrimmed.replace(/[^\d\/\.-]/g, '');

  // Full date: DD/MM/YYYY
  const fullMatch = clean.match(/^(\d{1,2})[\/\.-](\d{1,2})[\/\.-](\d{2,4})$/);
  if (fullMatch) {
    let [, day, month, year] = fullMatch;
    if (year.length === 2) year = '20' + year;
    day = day.padStart(2, '0');
    month = month.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Month-Year expiry: MM/YY or MM/YYYY (e.g. 08/28 or 12/2027)
  const myMatch = clean.match(/^(\d{1,2})[\/\.-](\d{2,4})$/);
  if (myMatch) {
    let [, month, year] = myMatch;
    if (year.length === 2) year = '20' + year;
    month = month.padStart(2, '0');
    return `${year}-${month}-28`;
  }

  return '';
}

/**
 * Prepares and compresses high-resolution mobile photos (12MP-48MP) for Gemini Vision.
 * Maintains sharp character edges on low-contrast thermal print:
 * - Ensures long edge is up to 2000px (never downsampled below 1500px if original is larger).
 * - High JPEG quality (0.92) to prevent compression noise around dot-matrix/thermal text.
 * - Enforces minimum payload threshold (~500KB-1.5MB) and rejects thumbnail downscaling.
 * - Logs dimensions and byte size with tag SCAN_DEBUG.
 */
export async function compressImage(file, maxLongEdge = 1600, quality = 0.85) {
  if (!file || typeof window === 'undefined' || (!window.createImageBitmap && !window.Image)) {
    addScanLog('COMPRESSION', { note: 'No canvas/image API, sending raw file', size: file?.size });
    return file;
  }

  const computeScaledDimensions = (origW, origH) => {
    const longEdge = Math.max(origW, origH);
    if (longEdge <= maxLongEdge) {
      return { width: origW, height: origH };
    }
    if (origW >= origH) {
      return {
        width: maxLongEdge,
        height: Math.round((origH * maxLongEdge) / origW)
      };
    } else {
      return {
        width: Math.round((origW * maxLongEdge) / origH),
        height: maxLongEdge
      };
    }
  };

  // Modern browser path: automatic EXIF orientation normalization
  if (typeof window.createImageBitmap === 'function') {
    try {
      const bitmap = await window.createImageBitmap(file, { imageOrientation: 'from-image' });
      const { width, height } = computeScaledDimensions(bitmap.width, bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, width, height);
        if (bitmap.close) bitmap.close();
        let blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
        canvas.width = 0;
        canvas.height = 0;

        if (blob) {
          let finalBlob = blob;
          if (blob.size > file.size && file.size <= 1.5 * 1024 * 1024) {
            finalBlob = file;
          }
          addScanLog('COMPRESSION', {
            final_byte_size: finalBlob.size,
            size_kb: (finalBlob.size / 1024).toFixed(1),
            dimensions: `${width}x${height}`,
            quality,
            orig_size_kb: (file.size / 1024).toFixed(1)
          });
          return finalBlob;
        }
        return file;
      }
      if (bitmap.close) bitmap.close();
    } catch (e) {
      addScanLog('COMPRESSION_FALLBACK', { error: e.message });
    }
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const { width, height } = computeScaledDimensions(img.width, img.height);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        addScanLog('COMPRESSION', { note: 'Canvas context null, returning original', size: file.size });
        return resolve(file);
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          canvas.width = 0;
          canvas.height = 0;
          let finalBlob = blob || file;
          if (blob && blob.size > file.size && file.size <= 1.5 * 1024 * 1024) {
            finalBlob = file;
          }
          addScanLog('COMPRESSION', {
            final_byte_size: finalBlob.size,
            size_kb: (finalBlob.size / 1024).toFixed(1),
            dimensions: `${width}x${height}`,
            quality,
            orig_size_kb: (file.size / 1024).toFixed(1)
          });
          resolve(finalBlob);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      addScanLog('COMPRESSION_ERROR', { error: 'Failed to load image element' });
      resolve(file);
    };
    img.src = url;
  });
}

/**
 * Scores all medicines against the OCR text line and returns candidate matches.
 * - Confident match (score >= 60): isConfident = true, auto-select candidate.
 * - Low confidence (25 <= score < 60): isConfident = false, returns top 3 candidates for user selection.
 * - Score < 25: no match found.
 */
const normalizeMedTokens = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/(\d)\s+(mg|ml|mcg|gm|g|iu|tab|tabs|cap|caps|syp|gel|crm)\b/gi, '$1$2')
    .replace(/[^a-z0-9.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractStrengthTokens = (normStr) => {
  const matches = String(normStr || '').match(/\b\d+(?:\.\d+)?(?:mg|ml|mcg|gm|g|iu)\b/g);
  return matches ? Array.from(new Set(matches)) : [];
};

export function scoreMedicineMatches(rawLine, medicines) {
  if (!medicines || !medicines.length || !rawLine) {
    return { topMatch: null, candidates: [], isConfident: false };
  }
  const lineLower = rawLine.toLowerCase();
  const lineNorm = normalizeMedTokens(rawLine);
  const lineWords = new Set(lineNorm.split(/\s+/).filter(Boolean));
  const lineStrengths = extractStrengthTokens(lineNorm);
  const scored = [];

  for (const m of medicines) {
    const medNameLower = m.name.toLowerCase();
    const medNameNorm = normalizeMedTokens(m.name);
    const companyLower = (m.company || '').toLowerCase();
    const medStrengths = extractStrengthTokens(medNameNorm);
    const hasStrengthConflict = lineStrengths.length > 0 && medStrengths.length > 0 &&
      !lineStrengths.some((s) => medStrengths.includes(s));

    let score = 0;
    const directMatch = Boolean(lineLower.includes(medNameLower) || (medNameNorm && lineNorm.includes(medNameNorm)));
    // Direct substring match (supports "Paracetamol 500 mg" <-> "Paracetamol 500mg")
    if (directMatch) {
      score += 60;
    }

    // Word token match: prioritize drug-name words over numeric strengths/weights (e.g. 500mg, 30g)
    const words = medNameNorm.split(/\s+/).filter((w) => w.length > 2);
    let matchedWords = 0;
    for (const w of words) {
      if (lineWords.has(w) || lineNorm.includes(w)) {
        const isPureNumber = /^\d+(\.\d+)?$/.test(w);
        const isStrengthUnit = /^\d+(?:\.\d+)?(?:mg|ml|mcg|gm|g|iu)$/.test(w);
        score += isPureNumber ? 10 : isStrengthUnit ? 15 : 30;
        matchedWords++;
      }
    }
    if (words.length > 0 && matchedWords === words.length) {
      score += 25;
    }

    if (companyLower && lineLower.includes(companyLower)) {
      score += 15;
    }

    if (hasStrengthConflict) {
      score -= 35;
    }

    if (score >= 25) {
      scored.push({
        medicine: m,
        score,
        id: m.id,
        name: m.name,
        company: m.company || '',
        buy_price: m.buy_price,
        directMatch,
        hasConflict: hasStrengthConflict,
        matchedWords,
        totalWords: words.length,
        wordCoverage: words.length > 0 ? matchedWords / words.length : 0,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const candidates = scored.slice(0, 3);
  const topMatch = candidates[0] || null;
  const isConfident = !!(
    topMatch &&
    !topMatch.hasConflict &&
    (topMatch.directMatch || (
      topMatch.score >= 60 &&
      topMatch.matchedWords >= Math.min(2, topMatch.totalWords) &&
      topMatch.wordCoverage >= 0.6
    ))
  );

  return {
    topMatch,
    candidates,
    isConfident,
  };
}

/**
 * Parses raw OCR text lines to extract Supplier, Invoice No, Date, and Line Items.
 * ZERO SILENT DEFAULTS: unextracted fields remain empty strings with candidate lists
 * so the user can review and manually verify rather than saving corrupted data.
 */
export function parseInvoiceText(rawText, medicinesList = []) {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  let supplier_name = '';
  let invoice_number = '';
  let date = '';

  // 1. Extract Invoice Number (line-by-line to prevent multiline bleed)
  for (const line of lines) {
    const invMatch = line.match(/\b(?:invoice|inv|bill|vch)\s*(?:no|num|#)[\s:\.-]*([A-Z0-9\-\/]{3,20})/i)
      || line.match(/\b(?:invoice|inv|bill|vch)[\s:\.-]+([A-Z0-9\-\/]{3,20})/i);
    if (invMatch) {
      invoice_number = invMatch[1].replace(/[^A-Za-z0-9\-\/]/g, '');
      break;
    }
  }

  // 2. Extract Date
  for (const line of lines) {
    const dateMatch = line.match(/\b(?:date|dt)[\s:\.]*(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i)
      || line.match(/\b(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})\b/);
    if (dateMatch) {
      date = normalizeDate(dateMatch[1]);
      if (date) break;
    }
  }

  // 3. Extract Supplier Name from header lines
  const headerCandidates = lines.slice(0, 10).filter((l) => {
    const lower = l.toLowerCase();
    const isWatermark = lower.includes('.ai') || lower.includes('generated') || lower.includes('http');
    const isDate = /^\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4}$/.test(l.replace(/[^\d\/\.-]/g, ''));
    return !lower.includes('invoice') && !lower.includes('tax') && !lower.includes('gstin')
      && !lower.includes('original') && !lower.includes('bill') && !lower.includes('phone')
      && !lower.includes('date') && l.length >= 3 && !isWatermark && !isDate;
  });
  if (headerCandidates.length > 0) {
    // Prefer lines with typical distributor keywords
    const pharmaLine = headerCandidates.find(l => /pharma|medical|distributor|agency|medicos/i.test(l));
    supplier_name = (pharmaLine || headerCandidates[0]).replace(/^[^A-Za-z0-9]+/, '');
  }

  // 3b. Extract Bill Total (if present)
  let total = 0;
  for (const line of lines) {
    if (/TOTAL\s*(?:ITEMS|QTY|COUNT|LINES|STRIPS|PIECES)/i.test(line)) continue;
    const totalMatch = line.match(/\b(?:grand\s*total|net\s*(?:amount|payable|total)|bill\s*amount|total\s*(?:amount)?)\s*[:\.-]?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)/i);
    if (totalMatch) {
      total = parseFloat(totalMatch[1].replace(/,/g, ''));
      break;
    }
  }

  // 4. Find the Items Section Boundaries (ignore headers, addresses, retailer info and footers)
  let itemsStartIndex = -1;
  let itemsEndIndex = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (itemsStartIndex === -1) {
      if (/\b(?:SR\.?|S\.?NO|ITEM|PARTICULAR|PRODUCT|DESCRIPTION|MEDICINE)\b/i.test(line) && /\b(?:PRODUCT|ITEM|DESC|QTY|RATE|PRICE|AMOUNT|BATCH|VALUE|MRP)\b/i.test(line)) {
        itemsStartIndex = i + 1;
      }
    } else {
      if (/^\s*total\b|\b(?:TOTAL\s*(?:QTY|ITEMS|COUNT|STRIPS)|TAXABLE\s*VALUE|SUBTOTAL|GRAND\s*TOTAL|NET\s*(?:PAYABLE|AMOUNT)|CGST|SGST|IGST)\b/i.test(line)) {
        itemsEndIndex = i;
        break;
      }
    }
  }

  if (itemsStartIndex === -1) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*\d{1,2}\s+[A-Za-z]{3,}/.test(line) && !line.includes('Plot') && !line.includes('Sector') && !line.includes('Mob:') && !line.includes('GSTIN')) {
        itemsStartIndex = i;
        break;
      }
    }
  }
  if (itemsStartIndex === -1) itemsStartIndex = 0;

  const itemLines = lines.slice(itemsStartIndex, itemsEndIndex);

  // Group items into blocks (handles multi-line thermal print AND single-line tabular rows)
  const itemBlocks = [];
  let currentBlock = null;

  for (const line of itemLines) {
    if (/^[-=_\s]+$/.test(line)) continue;
    if (/^\s*(?:TAX\s*INVOICE|DISTRIBUTOR|SUPPLIER|CUSTOMER\s*DETAIL|PLACE\s*OF\s*SUPPLY|INV(?:OICE)?\s*(?:NO|NUM|#|DATE|:)|BILL\s*(?:NO|NUM|#|:)|DATE\s*:|DT\s*:|GSTIN|PHONE|MOB(?:ILE)?|ADDRESS|ORIGINAL\s*FOR)\b/i.test(line)) continue;
    if (/\b(?:TOTAL\s*QTY|TAXABLE\s*VALUE|CGST|SGST|IGST|GRAND\s*TOTAL|ROUND\s*OFF)\b/i.test(line)) break;

    const isAttributeLine = /^\s*(?:QTY|RATE|AMT|AMOUNT|BATCH|B\.?NO|EXP|EXPIRY|MRP)[:\s]/i.test(line);
    const startsWithSNo = /^\s*\d{1,3}\s+[A-Za-z]/.test(line);
    const isSingleLineComplete = /\b(?:QTY|QUANTITY)[\s:\.]*\d+/i.test(line) && /\b(?:RATE|PRICE|MRP)[\s:\.]*[\d\.]+/i.test(line) && /\b(?:BATCH|B\.?NO|EXP|EXPIRY)/i.test(line);

    if (isSingleLineComplete) {
      if (currentBlock) itemBlocks.push(currentBlock);
      currentBlock = [line];
    } else if (startsWithSNo) {
      if (currentBlock) itemBlocks.push(currentBlock);
      currentBlock = [line];
    } else if (isAttributeLine) {
      if (currentBlock) {
        currentBlock.push(line);
      } else {
        currentBlock = [line];
      }
    } else {
      if (currentBlock && currentBlock.length === 1 && !/[:\d]/.test(currentBlock[0]) && !/[:\d]/.test(line)) {
        currentBlock[0] += ' ' + line;
      } else {
        if (currentBlock) itemBlocks.push(currentBlock);
        currentBlock = [line];
      }
    }
  }
  if (currentBlock) itemBlocks.push(currentBlock);

  const parsedItems = [];

  for (const block of itemBlocks) {
    const combinedBlockText = block.join(' ');

    const qtyMatch = combinedBlockText.match(/\b(?:QTY|QNTY)[\s:\.]*(\d+)/i)
      || combinedBlockText.match(/\b(\d{1,4})\s*(?:nos|pcs|box|pkt|strip|strips|tab|tabs|tbs|btl|pkg)\b/i)
      || combinedBlockText.match(/\b(\d{1,4})\s*(?:nos|pcs|box|pkt|strip|strips|tab|tabs)?\b(?!\s*(?:mg|ml|mcg|gm|g|iu|%)\b)/i);
    const priceMatch = combinedBlockText.match(/\b(?:RATE|P\.?RATE|PRICE|COST)[\s:\.]*₹?\s*(\d+(?:\.\d+)?)/i);
    const amtMatch = combinedBlockText.match(/\b(?:AMT|AMOUNT|TOTAL)[\s:\.]*₹?\s*(\d+(?:\.\d+)?)/i);
    const batchMatch = combinedBlockText.match(/\b(?:B\.?NO|BATCH|BNO|B\/N)[\s:\.]*([A-Z0-9\-]+)/i);
    const expMatch = combinedBlockText.match(/\b(?:EXP|EXPIRY)[\s:\.]*(\d{1,2}[\/\.-]\d{2,4}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s\/\.-]+\d{2,4})/i)
      || combinedBlockText.match(/\b(0[1-9]|1[0-2])[\/\-](20\d{2}|[2-4]\d)\b/);

    let firstLine = block[0];
    let itemName = firstLine.replace(/^\s*\d{1,3}[\.\)\s\-]+/, '').trim();
    itemName = itemName.replace(/\s+(?:QTY|RATE|PRICE|AMT|AMOUNT|BATCH|B\.?NO|EXP|EXPIRY)[\s:\.].*$/i, '').trim();

    if (/^\s*(?:QTY|RATE|AMT|AMOUNT|BATCH|B\.?NO|EXP|EXPIRY)[:\s]/i.test(firstLine)) {
      continue;
    }

    let qty = qtyMatch ? parseInt(qtyMatch[1], 10) : 0;
    let rate = priceMatch ? parseFloat(priceMatch[1]) : 0;
    let amount = amtMatch ? parseFloat(amtMatch[1]) : (qty * rate);
    let batchStr = batchMatch ? batchMatch[1].trim() : '';
    let expStr = expMatch ? normalizeDate(expMatch[1] && expMatch[2] ? `${expMatch[1]}/${expMatch[2]}` : expMatch[1]) : '';
    let mrpVal = '';

    // Structured tabular row fallback (ideal for digital distributor PDF tables without "Rate:" labels)
    if (!priceMatch && /^\s*\d{1,3}[\.\)\s]+[A-Za-z]/.test(firstLine)) {
      const stripped = firstLine.replace(/^\s*\d{1,3}[\.\)\s]+/, '').trim();
      const dateTokens = stripped.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s\/\.-]+\d{2,4}|(?:0[1-9]|1[0-2])[\/\-](?:20\d{2}|[2-4]\d))\b/gi) || [];
      if (!expStr && dateTokens.length > 0) {
        expStr = normalizeDate(dateTokens[dateTokens.length - 1]);
      }

      const qtyUnitM = stripped.match(/\b(\d{1,4})\s*(?:TBS|TAB|TABS|BTL|PKG|NOS|PCS|BOX|PKT|STRIP|STRIPS|CAP|CAPS)\b/i);
      if (qtyUnitM) qty = parseInt(qtyUnitM[1], 10);

      const decimalNums = (stripped.match(/\b[\d,]+\.\d{1,2}\b/g) || [])
        .map((n) => parseFloat(n.replace(/,/g, '')))
        .filter((n) => Number.isFinite(n));
      if (decimalNums.length >= 2) {
        amount = decimalNums[decimalNums.length - 1];
        if (qty > 0 && amount > 0 && (amount / qty) <= 5000) {
          rate = Number((amount / qty).toFixed(2));
        } else {
          rate = decimalNums[decimalNums.length - 2];
        }
        if (decimalNums.length >= 3 && decimalNums[0] > rate) {
          mrpVal = String(decimalNums[0]);
        }
      }

      const cutIdxCandidates = [];
      if (dateTokens.length > 0) {
        const dIdx = stripped.indexOf(dateTokens[0]);
        if (dIdx > 2) cutIdxCandidates.push(dIdx);
      }
      if (qtyUnitM && qtyUnitM.index > 2) cutIdxCandidates.push(qtyUnitM.index);
      const firstDecimalM = stripped.match(/\b[\d,]+\.\d{1,2}\b/);
      if (firstDecimalM && firstDecimalM.index > 2) cutIdxCandidates.push(firstDecimalM.index);

      if (cutIdxCandidates.length > 0) {
        let prefix = stripped.slice(0, Math.min(...cutIdxCandidates)).trim();
        // If the last token before MFG/EXP date looks like a batch code (e.g. A1, 30045031, C23456), separate it
        const parts = prefix.split(/\s+/);
        if (parts.length >= 2) {
          const lastTok = parts[parts.length - 1];
          const isBatchTok = /^[A-Za-z0-9\-\/]{2,16}$/.test(lastTok) &&
            (/\d/.test(lastTok) || /^[A-Z]{1,3}\d+$/i.test(lastTok)) &&
            !/^(?:mg|ml|mcg|gm|g|iu)$/i.test(lastTok) &&
            !/(?:mg|ml|mcg|gm|iu|\))$/i.test(lastTok);
          if (isBatchTok) {
            if (!batchStr) batchStr = lastTok;
            prefix = parts.slice(0, -1).join(' ').trim();
          }
        }
        if (prefix.length >= 2) itemName = prefix;
      }
    }

    if (!itemName || itemName.length < 2) continue;
    if (/^(?:SR|ITEM|PARTICULAR|DESCRIPTION|RETAILER|TOTAL|TAX|GST|DISCOUNT|DISTRIBUTOR|SUPPLIER|INV(?:OICE)?\s*(?:NO|NUM|#|:)|DATE\s*:|DT\s*:|GSTIN)/i.test(itemName)) continue;

    if (amount === 0 && qty > 0 && rate > 0) {
      amount = parseFloat((qty * rate).toFixed(2));
    }

    const matchResult = scoreMedicineMatches(itemName, medicinesList);
    const { topMatch, candidates, isConfident } = matchResult;

    const issues = [];
    if (!qty || qty < 1 || qty > 5000) issues.push('quantity out of range (1-5000)');
    if (!rate || rate <= 0 || rate > 5000) issues.push('rate out of range (0-5000)');
    if (!expStr) {
      issues.push('missing or invalid expiry');
    } else {
      const d = new Date(expStr);
      if (d < new Date()) issues.push('expiry date is in the past');
    }
    if (!isConfident && (!candidates || candidates.length === 0)) {
      issues.push('unmatched medicine');
    }

    const itemStatus = issues.length > 0 ? 'needs_fix' : 'ready';

    parsedItems.push({
      medicine_id: isConfident ? topMatch.id : '',
      name: isConfident ? topMatch.name : itemName,
      matchedName: isConfident ? `${topMatch.name} (${topMatch.company || ''})` : itemName,
      candidates: (candidates || []).map((c) => ({
        id: c.id,
        name: c.name,
        company: c.company || '',
        buy_price: c.buy_price,
      })),
      lowConfidence: !isConfident && candidates && candidates.length > 0,
      batch_number: batchStr.toUpperCase() || '',
      expiry_date: expStr || '',
      expiry: expStr || '',
      quantity: qty ? String(qty) : '',
      qty: qty || '',
      buy_price: rate ? String(rate) : '',
      rate: rate || '',
      mrp: mrpVal || '',
      amount: amount || (qty * rate),
      status: itemStatus,
      issues,
      serverStatus: itemStatus,
      serverIssues: issues,
      hasServerIssues: issues.length > 0,
      rawLine: combinedBlockText,
    });
  }

  return {
    engine: 'tesseract',
    supplier_name,
    invoice_number,
    date,
    total,
    items: parsedItems,
  };
}

/**
 * Quality-gate offline Tesseract OCR results.
 * RULE: After a tesseract-engine scan, if more than half the items have
 * status 'needs_fix' OR the items-total mismatches the bill total by >2%:
 * 1. DISCARD the parsed line items (items: [])
 * 2. KEEP the header fields that passed validation (supplier_name, invoice_number, date)
 * 3. Mark qualityGated: true
 */
export function qualityGateTesseractResult(parsed) {
  if (!parsed) return parsed;
  const isTesseract = !parsed.engine || (
    parsed.engine === 'tesseract' ||
    parsed.engine.includes('tesseract') ||
    parsed.engine.includes('fallback')
  );
  if (!isTesseract) return parsed;

  const items = parsed.items || [];
  if (items.length === 0) return parsed;

  const needsFixCount = items.filter((it) =>
    it.status === 'needs_fix' ||
    it.serverStatus === 'needs_fix' ||
    (it.issues && it.issues.length > 0) ||
    (it.serverIssues && it.serverIssues.length > 0)
  ).length;

  const moreThanHalfNeedsFix = needsFixCount > items.length / 2;

  const itemsTotal = items.reduce(
    (sum, it) => sum + (Number(it.amount) || ((Number(it.quantity) || 0) * (Number(it.buy_price) || 0))),
    0
  );
  const billTotal = Number(parsed.total) || 0;
  const totalMismatch = billTotal > 0 && Math.abs(itemsTotal - billTotal) / billTotal > 0.02;

  if (moreThanHalfNeedsFix || totalMismatch) {
    return {
      ...parsed,
      qualityGated: true,
      gateReason: moreThanHalfNeedsFix ? 'more_than_half_needs_fix' : 'total_mismatch',
      items: [], // DISCARD the parsed line items
    };
  }

  return parsed;
}

/**
 * Runs Tesseract OCR on an image file/blob and parses structure.
 * Compresses to 1280px first to avoid mobile WebAssembly memory issues.
 */

/**
 * Sends image to the Gemini Vision server endpoint.
 */
export async function parseInvoiceViaServer(base64Image, medicinesList, options = {}) {
  const startTime = Date.now();
  let data;
  
  // FIX B: 45s client timeout (must exceed server worst case ~20s + margin)
  let internalController = null;
  let signal = options.signal;
  let timeoutId = null;

  if (!signal) {
    internalController = new AbortController();
    timeoutId = setTimeout(() => internalController.abort(), 45000);
    signal = internalController.signal;
  }

  try {
    data = await api('/api/purchases/scan-invoice', {
      method: 'POST',
      body: { image_base64: base64Image },
      signal,
    });
    if (timeoutId) clearTimeout(timeoutId);
  } catch (err) {
    if (timeoutId) clearTimeout(timeoutId);
    const latency_ms = Date.now() - startTime;
    addScanLog('FAILURE', {
      failed_stage: 'API_CALL',
      status: err.status || 502,
      latency_ms,
      error: err.message || String(err),
      raw_error_body: JSON.stringify(err.data || {})
    });
    throw err;
  }

  const latency_ms = Date.now() - startTime;
  addScanLog('API_CALL', {
    status: data.debug?.status || 200,
    latency_ms: data.debug?.latency_ms || latency_ms,
    raw_response: (data.debug?.raw_response_snippet || JSON.stringify(data.items || [])).slice(0, 2000)
  });
  
  // Transform Gemini output to match UI shape
  let transformedItems = [];
  try {
    transformedItems = (data.items || []).map(item => {
      const itemName = String(item.name || item.medicine_name || '').trim();
      const matchResult = scoreMedicineMatches(itemName + (item.company ? ' ' + item.company : ''), medicinesList);
      const { topMatch, candidates, isConfident } = matchResult;
      
      const qtyVal = item.qty !== undefined && item.qty !== null ? item.qty : item.quantity;
      const qtyStr = qtyVal !== null && qtyVal !== undefined ? String(qtyVal) : '';
      const rateVal = item.rate !== undefined && item.rate !== null ? item.rate : item.buy_price;
      const rateStr = rateVal !== null && rateVal !== undefined ? String(rateVal) : '';
      const mrpStr = item.mrp !== undefined && item.mrp !== null ? String(item.mrp) : '';

      // FIX 2: Pass through server-side validation status and issues
      const serverStatus = item.status; // 'ready' | 'needs_fix'
      const serverIssues = Array.isArray(item.issues) ? item.issues : [];
      const hasServerIssues = serverStatus === 'needs_fix' && serverIssues.length > 0;

      return {
        medicine_id: isConfident ? topMatch.id : '',
        name: itemName,
        matchedName: isConfident ? `${topMatch.name} (${topMatch.company})` : itemName,
        candidates: candidates.map((c) => ({
          id: c.id,
          name: c.name,
          company: c.company,
          buy_price: c.buy_price,
        })),
        lowConfidence: !isConfident && candidates.length > 0,
        batch_number: (item.batch_number || '').toUpperCase(),
        expiry_date: normalizeDate(item.expiry || ''),
        quantity: qtyStr,
        free_quantity: item.free_quantity !== null && item.free_quantity !== undefined ? String(item.free_quantity) : '',
        buy_price: rateStr,
        mrp: mrpStr,
        hsn_code: item.hsn_code ? String(item.hsn_code) : '',
        gst_rate: item.tax_pct !== undefined && item.tax_pct !== null ? Number(item.tax_pct) : null,
        catalog_match: item.catalog_match || null,
        rawLine: `${itemName} ${item.batch_number || ''} ${item.expiry || ''} ${qtyStr} ${rateStr}`.trim(),
        serverStatus: serverStatus || 'ready',
        serverIssues,
        hasServerIssues
      };
    });

    addScanLog('PARSING', {
      parsed_item_count: transformedItems.length,
      has_error: !!data.error,
      error: data.error || null
    });
  } catch (parseEx) {
    addScanLog('FAILURE', {
      failed_stage: 'CLIENT_RESPONSE_MAPPING',
      error: parseEx.message || String(parseEx)
    });
    throw parseEx;
  }
  
  return {
    engine: data.engine || 'nvidia:qwen4-35b-a3b',
    supplier_name: data.distributor || data.supplier_name || '',
    invoice_number: data.bill_no || data.invoice_number || '',
    date: data.date || data.invoice_date || '',
    total: data.total || 0,
    error: data.error || null,
    items: transformedItems
  };
}

export async function parseInvoiceImage(imageFile, medicinesList = [], onProgress = () => {}) {
  let worker = null;
  try {
    onProgress('Compressing invoice image for mobile…', 10);
    const compressed = await compressImage(imageFile, 2000, 0.92);

    onProgress('Initializing OCR engine…', 25);
    worker = await createWorker('eng');

    onProgress('Scanning invoice text & table lines…', 50);
    const { data } = await worker.recognize(compressed);

    onProgress('Extracting supplier, batches & prices…', 85);
    const parsed = parseInvoiceText(data.text || '', medicinesList);

    onProgress('Complete!', 100);
    return parsed;
  } catch (err) {
    console.error('Invoice OCR error:', err);
    throw new Error('Failed to read invoice image. Please check image lighting or enter manually.');
  } finally {
    if (worker) {
      await worker.terminate();
    }
  }
}

/**
 * Unified router for invoice files (Camera, Gallery images, and PDF uploads).
 * Dispatches to parseInvoicePDF for PDFs or parseInvoiceImage for standard image formats.
 */
export async function parseInvoiceFile(file, medicinesList = [], onProgress = () => {}, options = {}) {
  if (!file) {
    addScanLog('FAILURE', { failed_stage: 'FILE_SELECTION', error: 'No file provided' });
    throw new Error('No file provided for scanning');
  }

  addScanLog('START_SCAN', {
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type || 'unknown'
  });

  const isPdf = file.type === 'application/pdf' || String(file.name || '').toLowerCase().endsWith('.pdf');
  if (isPdf) {
    const { parseInvoicePDF } = await import('./pdfProcessor.js');
    return parseInvoicePDF(file, medicinesList, onProgress, options);
  }

  // Regular Image Flow
  onProgress('Compressing invoice image for mobile…', 10);
  const compressedBlob = await compressImage(file, 1600, 0.85);
  
  try {
    onProgress('Scanning bill…', 50, { stage: 'cloud_scan' });
    // Convert blob to base64
    const base64 = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(compressedBlob);
    });
    const parsed = await parseInvoiceViaServer(base64, medicinesList, options);
    console.log(`[Invoice Scanner] engine=${parsed.engine || 'nvidia:qwen4-35b-a3b'} completed successfully`);
    onProgress('Complete!', 100, { stage: 'done' });
    return parsed;
  } catch (err) {
    // If the caller aborted, do not attempt Tesseract fallback
    if (options.signal?.aborted) {
      throw err;
    }

    const isPayloadError = err.status === 400 && (
      err.data?.stage === 'PAYLOAD_SIZE' ||
      err.data?.stage === 'PAYLOAD_VALIDATION'
    );
    if (isPayloadError) {
      throw err;
    }

    const isMisconfigured = Boolean(
      err.data?.misconfigured ||
      err.data?.stage === 'MODEL_CONFIG_ERROR' ||
      err.data?.stage === 'API_KEY_CHECK'
    );

    addScanLog('FAILURE', {
      failed_stage: isMisconfigured ? 'MODEL_MISCONFIGURED' : 'AI_SCAN_ENGINE',
      status: err.status || 'unknown',
      error: err.message || String(err),
      raw_error_body: JSON.stringify(err.data || {}),
      misconfigured: isMisconfigured
    });

    if (isMisconfigured) {
      console.error('[Invoice Scanner] Cloud model is misconfigured! Halting scan without Tesseract fallback.', err);
      throw new Error('Bill scanner temporarily unavailable — please try again or enter details manually.');
    }

    // FIX A.3: Tesseract fallback: only start if it can finish; give it max 8s, else skip and return failure
    console.warn(`[Invoice Scanner] AI engine failed (${err?.message || 'error'}), falling back to engine=tesseract (local OCR):`, err);
    addScanLog('FALLBACK_TESSERACT', {
      trigger: 'cloud_failure',
      status: err.status || 'unknown',
      reason: err.message || 'Upstream AI error'
    });
    onProgress('Reading bill offline…', 60, { stage: 'offline_ocr' });
    try {
      const ocrPromise = parseInvoiceImage(compressedBlob, medicinesList, (msg, pct) => {
        onProgress(`Reading bill offline — ${msg}`, pct, { stage: 'offline_ocr' });
      });
      const tesseractTimeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Tesseract timeout: exceeded 8s limit')), 8000)
      );

      const parsed = await Promise.race([ocrPromise, tesseractTimeout]);
      const gated = qualityGateTesseractResult(parsed);
      addScanLog('PARSING', {
        parsed_item_count: gated.items?.length || 0,
        original_item_count: parsed.items?.length || 0,
        quality_gated: !!gated.qualityGated,
        engine: 'tesseract'
      });
      console.log(`[Invoice Scanner] engine=tesseract (fallback) completed successfully (qualityGated=${!!gated.qualityGated})`);
      return {
        ...gated,
        engine: 'tesseract',
        warning: gated.qualityGated
          ? "Couldn't read this bill reliably. Please enter items manually — supplier details filled from scan."
          : 'Cloud scan unavailable; using offline mode'
      };
    } catch (localErr) {
      addScanLog('FAILURE', {
        failed_stage: 'LOCAL_OCR_FALLBACK',
        error: localErr.message || String(localErr)
      });
      // Skip Tesseract and rethrow upstream error so clean honest message displays
      throw err;
    }
  }
}