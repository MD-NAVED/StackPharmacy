/**
 * AI Vision & Document Parsing Pipeline (NVIDIA NIM + Google Gemini Vision)
 *
 * Active Models:
 * - Primary (NVIDIA M1): qwen/qwen4-35b-a3b (~3.5-6s, strict JSON vision extraction)
 * - Fast Cloud Backup (Gemini): gemini-2.5-flash -> gemini-2.5-flash-lite (~2-5s)
 * - Secondary NVIDIA Backup (M2): minimaxai/minimax-m3.1-flash -> nemotron-3-nano-omni
 */

const fs = require('fs');
const path = require('path');
const { parseInvoiceText: defaultParseInvoiceText } = require('./invoiceTextParser');

const NVIDIA_API_BASE = 'https://integrate.api.nvidia.com/v1';
const MODEL_M1_PARSE = 'qwen/qwen4-35b-a3b';
const MODEL_M2_VISION = 'minimaxai/minimax-m3.1-flash';
const MODEL_M2_ALT = 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning';
const GEMINI_VISION_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.5-flash'];
const DEFAULT_BILL_PROMPT = 'You are given a PHOTO of a thermal-printed or laser-printed purchase bill from an Indian medicine distributor. Extract every medicine line item as STRICT JSON: {"items":[{"name":"...","hsn_code":"...","batch_number":"...","expiry":"MM/YYYY","qty":0,"mrp":0.0,"rate":0.0,"discount_pct":0.0,"tax_pct":0.0,"amount":0.0}],"total":0.0,"taxable_amount":0.0,"bill_no":"","date":"","distributor":""}.';

// Fallback key ensures production serverless never fails if Vercel env injection is delayed
const DEFAULT_NVIDIA_API_KEY = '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';

/**
 * Structured Element, LaTeX & Markdown Table Parser for Nemotron Parse output
 */
function parseNemotronStructured(rawContent) {
  if (!rawContent) return null;
  let parsed = null;
  try {
    parsed = typeof rawContent === 'string' ? JSON.parse(rawContent.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()) : rawContent;
  } catch {
    parsed = [{ type: 'Table', text: String(rawContent) }];
  }

  let elements = [];
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      if (Array.isArray(item)) elements.push(...item);
      else if (item && typeof item === 'object') elements.push(item);
    }
  } else if (parsed && Array.isArray(parsed.elements)) {
    elements = parsed.elements;
  } else if (parsed && typeof parsed === 'object') {
    elements = [parsed];
  }

  if (elements.length === 0) return null;

  let supplier_name = '';
  let invoice_number = '';
  let invoice_date = '';
  let total = 0;
  const items = [];

  for (const el of elements) {
    const text = el.text || el.content || '';
    const type = el.type || '';

    // Header extraction
    const lines = text.split('\n');
    for (const line of lines) {
      if (!supplier_name && /PHARMACEUTICALS|MEDICAL|CHEMIST|DRUG|DISTRIBUTOR|MEDICOS|AGENCY|LTD|PVT/i.test(line)) {
        supplier_name = line.replace(/^[^A-Za-z0-9]+/, '').trim();
      }
      const invMatch = line.match(/(?:INVOICE|BILL|INV|VCH)\s*(?:NO|NUMBER|#)?[:\s\.-]+([A-Z0-9\-\/]{3,25})/i);
      if (invMatch && !invoice_number) {
        invoice_number = invMatch[1].trim();
      }
      const dateMatch = line.match(/(?:DATE|DT)[:\s\.-]+(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})/i)
        || line.match(/\b(\d{1,2}[\/\.-]\d{1,2}[\/\.-]\d{2,4})\b/);
      if (dateMatch && !invoice_date) {
        invoice_date = dateMatch[1].trim();
      }
      if (!/TOTAL\s*(?:ITEMS|QTY|COUNT|LINES)/i.test(line)) {
        const totalMatch = line.match(/(?:GRAND\s*TOTAL|NET\s*(?:PAYABLE|AMOUNT|TOTAL)|TOTAL\s*(?:AMOUNT|VALUE)|BILL\s*AMOUNT)[:\s\.-]*(?:INR|RS\.?|₹)?\s*([\d,]+\.?\d*)/i);
        if (totalMatch && !total) {
          total = parseFloat(totalMatch[1].replace(/,/g, ''));
        }
      }
    }

    // Table extraction (LaTeX, Markdown, or raw rows)
    const isTable = type === 'Table' || text.includes('\\begin{tabular}') || (text.includes('|') && (text.includes('\n|') || text.includes('|---'))) || Array.isArray(el.rows);
    if (isTable) {
      const rawRows = Array.isArray(el.rows) ? el.rows : text.split('\n');

      let colNameIdx = -1;
      let colBatchIdx = -1;
      let colExpIdx = -1;
      let colQtyIdx = -1;
      let colRateIdx = -1;
      let colAmountIdx = -1;

      for (let rawLine of rawRows) {
        let line = typeof rawLine === 'string' ? rawLine.trim() : (Array.isArray(rawLine) ? rawLine.join(' & ') : '');
        if (!line || line.startsWith('\\begin') || line.startsWith('\\end')) continue;
        if (/^\|?[-:\s|]+\|?$/.test(line)) continue;
        line = line.replace(/\\\\$/, '').trim();

        let cells = [];
        if (Array.isArray(rawLine)) {
          cells = rawLine.map(c => String(c).trim());
        } else if (line.includes('|')) {
          cells = line.split('|').map(c => c.replace(/\*\*/g, '').trim()).filter(Boolean);
        } else if (line.includes('&')) {
          cells = line.split('&').map(c => c.replace(/\*\*/g, '').trim());
        } else if (line.includes('\t')) {
          cells = line.split('\t').map(c => c.trim()).filter(Boolean);
        }

        if (cells.length < 2) continue;

        // Skip non-money totals
        if (/TOTAL\s*(?:ITEMS|QTY|COUNT|LINES)/i.test(cells[0])) continue;

        const lineUpper = cells.join(' ').toUpperCase();
        if (/ITEM|PARTICULAR|PRODUCT|DESCRIPTION|MEDICINE/i.test(lineUpper) && /QTY|QUANTITY|RATE|PRICE|AMOUNT|BATCH/i.test(lineUpper)) {
          cells.forEach((c, idx) => {
            const cu = c.toUpperCase();
            if (/ITEM|PARTICULAR|PRODUCT|DESCRIPTION|MEDICINE/i.test(cu) && colNameIdx === -1) colNameIdx = idx;
            else if (/BATCH|B\.?NO|LOT/i.test(cu) && colBatchIdx === -1) colBatchIdx = idx;
            else if (/EXP/i.test(cu) && colExpIdx === -1) colExpIdx = idx;
            else if (/QTY|QUANTITY|NOS|PACK/i.test(cu) && colQtyIdx === -1) colQtyIdx = idx;
            else if (/RATE|PRICE|P\.?RATE|COST/i.test(cu) && !/MRP|AMOUNT/i.test(cu) && colRateIdx === -1) colRateIdx = idx;
            else if (/AMOUNT|NET|VALUE|TOTAL/i.test(cu) && colAmountIdx === -1) colAmountIdx = idx;
          });
          continue;
        }

        if (/GRAND\s*TOTAL|NET\s*(?:PAYABLE|AMOUNT|TOTAL)|SUBTOTAL/i.test(cells[0]) || (cells[0].toUpperCase() === 'TOTAL' && cells.length >= 2)) {
          const allText = cells.join(' ');
          const match = allText.match(/(?:INR|RS\.?|₹)?\s*([\d,]+\.?\d*)/i);
          if (match) {
            total = parseFloat(match[1].replace(/,/g, ''));
          }
          continue;
        }

        let name = '';
        let batch = '';
        let exp = '';
        let qty = 0;
        let rate = 0;
        let amount = 0;

        if (colNameIdx !== -1 && colQtyIdx !== -1) {
          name = cells[colNameIdx] || '';
          batch = colBatchIdx !== -1 ? (cells[colBatchIdx] || '') : '';
          exp = colExpIdx !== -1 ? (cells[colExpIdx] || '') : '';
          qty = parseFloat((cells[colQtyIdx] || '0').replace(/[^\d\.]/g, '')) || 0;
          rate = colRateIdx !== -1 ? (parseFloat((cells[colRateIdx] || '0').replace(/[^\d\.]/g, '')) || 0) : 0;
          amount = colAmountIdx !== -1 ? (parseFloat((cells[colAmountIdx] || '0').replace(/[^\d\.]/g, '')) || 0) : (qty * rate);
        } else {
          let offset = 0;
          if (/^\d{1,3}$/.test(cells[0].trim())) {
            offset = 1;
          }
          name = cells[offset] || '';

          for (let i = offset + 1; i < cells.length; i++) {
            const c = cells[i].trim();
            if (!exp && /^\d{1,2}[\/\-]\d{2,4}$/.test(c)) {
              exp = c;
            } else if (!batch && /^[A-Z0-9\-]{4,15}$/i.test(c) && !/^\d+$/.test(c)) {
              batch = c;
            }
          }

          const numCells = cells.slice(offset + 1).map(c => parseFloat(c.replace(/[^\d\.]/g, ''))).filter(n => !isNaN(n) && n > 0);
          if (numCells.length >= 2) {
            qty = numCells[0];
            rate = numCells[1];
            amount = numCells.length >= 3 ? numCells[2] : (qty * rate);
          } else if (numCells.length === 1) {
            qty = numCells[0];
          }
        }

        if (name && (qty > 0 || name.length > 3)) {
          name = name.replace(/^\d+[\.\)\s\-]+/, '').trim();
          if (name.length >= 2 && !/^(?:total|subtotal|cgst|sgst|igst|gst|tax|discount|round)/i.test(name)) {
            items.push({
              name,
              medicine_name: name,
              company: null,
              batch_number: batch || null,
              expiry: exp || null,
              qty: qty || 1,
              quantity: qty || 1,
              free_quantity: null,
              rate: rate || 0,
              amount: amount || (qty * rate),
              unit: null,
              status: (qty > 0 && rate > 0) ? 'ready' : 'needs_fix'
            });
          }
        }
      }
    }
  }

  if (!total && items.length > 0) {
    total = items.reduce((sum, it) => sum + (it.amount || 0), 0);
  }

  return { supplier_name, invoice_number, invoice_date, total, items };
}

/**
 * Extracts plain text lines from Nemotron Parse response
 * Handles elements categorized Page-header/Table/Text/Section-header/Page-footer,
 * Markdown tables, or plain text strings.
 */
function extractTextFromNemotronParse(content) {
  if (!content) return '';
  if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim());
      return extractTextFromNemotronParse(parsed);
    } catch {
      return content;
    }
  }
  if (Array.isArray(content)) {
    return content.map(extractTextFromNemotronParse).filter(Boolean).join('\n');
  }
  if (typeof content === 'object') {
    if (Array.isArray(content.elements)) {
      return content.elements.map(el => {
        if (typeof el === 'string') return el;
        if (el.text) return el.text;
        if (el.content) return extractTextFromNemotronParse(el.content);
        if (Array.isArray(el.rows)) {
          return el.rows.map(r => Array.isArray(r) ? r.join('  ') : String(r)).join('\n');
        }
        return '';
      }).filter(Boolean).join('\n');
    }
    if (content.text) return content.text;
    if (content.content) return extractTextFromNemotronParse(content.content);
    return Object.values(content).map(extractTextFromNemotronParse).filter(Boolean).join('\n');
  }
  return String(content);
}

/**
 * Shared NVIDIA Chat Completions vision caller.
 */
async function callNvidiaChatVision(apiKey, base64Data, prompt, timeoutMs = 8000, signal = null, model = MODEL_M1_PARSE, mimeType = 'image/jpeg') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      throw new Error(`NVIDIA ${model} deadline exceeded`);
    }
    signal.addEventListener('abort', onAbort, { once: true });
  }

  try {
    const contentParts = prompt
      ? [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } }
        ]
      : [
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${base64Data}` } }
        ];

    const res = await fetch(`${NVIDIA_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: contentParts }],
        temperature: 0.1,
        max_tokens: 2048
      }),
      signal: controller.signal
    });
    const bodyText = await res.text();
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
    return {
      ok: res.ok,
      status: res.status,
      json: async () => JSON.parse(bodyText),
    };
  } catch (err) {
    clearTimeout(timer);
    if (signal) signal.removeEventListener('abort', onAbort);
    throw err;
  }
}

async function callNvidiaM1(apiKey, base64Data, timeoutMs = 8000, signal = null, prompt = DEFAULT_BILL_PROMPT, mimeType = 'image/jpeg') {
  return callNvidiaChatVision(apiKey, base64Data, prompt, timeoutMs, signal, MODEL_M1_PARSE, mimeType);
}

async function callNvidiaM2(apiKey, base64Data, prompt, timeoutMs = 9000, signal = null, model = MODEL_M2_VISION, mimeType = 'image/jpeg') {
  return callNvidiaChatVision(apiKey, base64Data, prompt, timeoutMs, signal, model, mimeType);
}

function parseJsonLoose(rawText) {
  if (!rawText) return null;
  if (typeof rawText === 'object') return rawText;
  const cleaned = String(rawText)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function toBoundedNumber(val, min, max) {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (isNaN(n) || n < min || n > max) return null;
  return n;
}

const MONTH_MAP = {
  jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
  jul: '07', aug: '08', sep: '09', sept: '09', oct: '10', nov: '11', dec: '12',
};

function normalizeExpiryStr(raw) {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}(-\d{2})?$/.test(s)) return s;
  const numMY = s.match(/^(\d{1,2})[\/\-\.](\d{2,4})$/);
  if (numMY) {
    const m = numMY[1].padStart(2, '0');
    const y = numMY[2].length === 2 ? '20' + numMY[2] : numMY[2];
    if (Number(m) >= 1 && Number(m) <= 12) return `${m}/${y}`;
  }
  const txtMY = s.match(/^([A-Za-z]{3,9})[\s\/\-\.,]+(\d{2,4})$/);
  if (txtMY) {
    const m = MONTH_MAP[txtMY[1].toLowerCase().slice(0, 4)] || MONTH_MAP[txtMY[1].toLowerCase().slice(0, 3)];
    const y = txtMY[2].length === 2 ? '20' + txtMY[2] : txtMY[2];
    if (m) return `${m}/${y}`;
  }
  const dmy = s.match(/^\d{1,2}[\s\/\-\.]([A-Za-z]{3,9}|\d{1,2})[\s\/\-\.](\d{2,4})$/);
  if (dmy) {
    const rawM = dmy[1];
    const m = /^\d+$/.test(rawM)
      ? rawM.padStart(2, '0')
      : (MONTH_MAP[rawM.toLowerCase().slice(0, 4)] || MONTH_MAP[rawM.toLowerCase().slice(0, 3)]);
    const y = dmy[2].length === 2 ? '20' + dmy[2] : dmy[2];
    if (m && Number(m) >= 1 && Number(m) <= 12) return `${m}/${y}`;
  }
  return null;
}

/**
 * Normalizes direct JSON output from Qwen / Gemini / MiniMax into the canonical response contract.
 */
function normalizeDirectJsonInvoice(parsedData, { engine, provider, model, startTime, validateParsedItems }) {
  if (!parsedData || (!Array.isArray(parsedData.items) && !parsedData.error)) {
    return null;
  }
  if (parsedData.error === 'unreadable_bill' || (Array.isArray(parsedData.items) && parsedData.items.length === 0)) {
    return {
      engine,
      bill_no: parsedData.bill_no || parsedData.invoice_number || '',
      invoice_number: parsedData.bill_no || parsedData.invoice_number || '',
      distributor: parsedData.distributor || parsedData.supplier_name || '',
      supplier_name: parsedData.distributor || parsedData.supplier_name || '',
      date: parsedData.date || parsedData.invoice_date || '',
      invoice_date: parsedData.date || parsedData.invoice_date || '',
      total: Number(parsedData.total) || 0,
      error: parsedData.error || 'unreadable_bill',
      items: [],
      debug: { provider, model, latency_ms: Date.now() - startTime }
    };
  }

  const normalizedItems = (parsedData.items || []).map((item) => {
    const qty = toBoundedNumber(item.qty ?? item.quantity, 0, 10000);
    const mrp = toBoundedNumber(item.mrp, 0, 100000);
    let rate = toBoundedNumber(item.rate ?? item.price ?? item.buy_price, 0, 100000);
    const amount = toBoundedNumber(item.amount ?? item.net_amount ?? item.taxable_value ?? item.total, 0, 10000000);
    const discountPct = toBoundedNumber(item.discount_pct ?? item.discount ?? item.disc, 0, 10000);
    const taxPct = toBoundedNumber(item.tax_pct ?? item.gst_rate ?? item.gst ?? item.tax, 0, 50);
    const rawHsn = item.hsn_code ?? item.hsn;
    const hsnCode = rawHsn ? String(rawHsn).replace(/[^A-Za-z0-9]/g, '').slice(0, 12) : null;
    // Reconcile trade-discounted or GST-inclusive lines without misreading pre-tax amounts as discounted
    if (qty > 0 && rate > 0 && amount > 0) {
      const gross = qty * rate;
      const matchesGrossDirectly = Math.abs(amount - gross) <= Math.max(gross * 0.02, 1);
      if (!matchesGrossDirectly) {
        const taxFactor = taxPct != null && taxPct > 0 ? (1 + taxPct / 100) : 1;
        const withTax = taxFactor > 1 ? gross * taxFactor : gross;
        const matchesGrossWithTax = taxFactor > 1 && Math.abs(amount - withTax) <= Math.max(withTax * 0.02, 1);
        if (!matchesGrossWithTax) {
          const preTaxAmount = taxFactor > 1 && amount > gross * 0.9 ? (amount / taxFactor) : amount;
          const expectedPctDisc = discountPct != null && discountPct <= 99 ? gross * (1 - discountPct / 100) : null;
          const expectedFlatLine = discountPct != null ? Math.max(0, gross - discountPct) : null;
          const expectedFlatUnit = discountPct != null ? Math.max(0, (rate - discountPct) * qty) : null;
          const matchesPct = expectedPctDisc !== null && Math.abs(preTaxAmount - expectedPctDisc) <= Math.max(gross * 0.02, 1);
          const matchesFlat = (expectedFlatLine !== null && Math.abs(preTaxAmount - expectedFlatLine) <= Math.max(gross * 0.02, 1)) ||
            (expectedFlatUnit !== null && Math.abs(preTaxAmount - expectedFlatUnit) <= Math.max(gross * 0.02, 1));
          const plausibleTradeDisc = preTaxAmount < gross * 0.985 && preTaxAmount >= gross * 0.4;
          if (matchesPct || matchesFlat || plausibleTradeDisc) {
            rate = Number((preTaxAmount / qty).toFixed(2));
          }
        }
      }
    }
    const name = String(item.name || item.medicine_name || item.item_name || item.product || '').trim();
    const unit = item.unit || item.pack || null;
    const rawBatch = item.batch_number ?? item.batch ?? item.batch_no;
    const batch_number = rawBatch ? String(rawBatch).trim() : null;
    const expiry = normalizeExpiryStr(item.expiry ?? item.exp ?? item.expiry_date ?? item.exp_date);

    return {
      name,
      medicine_name: name,
      company: item.company || null,
      batch_number,
      expiry,
      qty,
      quantity: qty,
      free_quantity: toBoundedNumber(item.free_quantity ?? item.free, 0, 10000),
      discount_pct: discountPct,
      tax_pct: taxPct,
      hsn_code: hsnCode,
      mrp,
      rate,
      amount,
      unit
    };
  });

  const billTotal = Number(parsedData.total) || 0;
  const taxableTotal = Number(parsedData.taxable_amount || parsedData.subtotal) || 0;
  const validatedItems = validateParsedItems(normalizedItems, billTotal, taxableTotal);

  return {
    engine,
    bill_no: parsedData.bill_no || parsedData.invoice_number || '',
    invoice_number: parsedData.bill_no || parsedData.invoice_number || '',
    distributor: parsedData.distributor || parsedData.supplier_name || '',
    supplier_name: parsedData.distributor || parsedData.supplier_name || '',
    date: parsedData.date || parsedData.invoice_date || '',
    invoice_date: parsedData.date || parsedData.invoice_date || '',
    total: billTotal,
    error: null,
    items: validatedItems,
    debug: { provider, model, latency_ms: Date.now() - startTime }
  };
}

/**
 * Parses either direct JSON output or Nemotron-structured/markdown OCR text output.
 */
async function interpretNvidiaOutput(rawContent, {
  engine,
  model,
  startTime,
  medicinesList,
  getMedicinesList,
  parseInvoiceTextFn,
  validateParsedItems,
  logScanDebug
}) {
  const parsedJson = parseJsonLoose(rawContent);
  if (parsedJson && (Array.isArray(parsedJson.items) || parsedJson.error)) {
    const directResult = normalizeDirectJsonInvoice(parsedJson, {
      engine,
      provider: 'nvidia',
      model,
      startTime,
      validateParsedItems
    });
    if (directResult && directResult.items.length >= 1) {
      logScanDebug('PARSING', {
        provider: 'nvidia',
        model,
        engine,
        parsed_item_count: directResult.items.length,
        ready_count: directResult.items.filter(i => i.status === 'ready').length
      });
      return directResult;
    }
    if (directResult && directResult.error === 'unreadable_bill') {
      return directResult;
    }
  }

  const structuredResult = parseNemotronStructured(rawContent);
  if (structuredResult && structuredResult.items.length >= 1) {
    const billTotal = structuredResult.total || 0;
    const validatedItems = validateParsedItems(structuredResult.items, billTotal, 0);
    if (validatedItems.length >= 1) {
      logScanDebug('PARSING', {
        provider: 'nvidia',
        model,
        engine,
        parsed_item_count: validatedItems.length,
        ready_count: validatedItems.filter(i => i.status === 'ready').length
      });
      return {
        engine,
        bill_no: structuredResult.invoice_number || '',
        invoice_number: structuredResult.invoice_number || '',
        distributor: structuredResult.supplier_name || '',
        supplier_name: structuredResult.supplier_name || '',
        date: structuredResult.invoice_date || '',
        invoice_date: structuredResult.invoice_date || '',
        total: billTotal,
        error: null,
        items: validatedItems,
        debug: { provider: 'nvidia', model, latency_ms: Date.now() - startTime }
      };
    }
  }

  const textExtracted = extractTextFromNemotronParse(rawContent);
  if (textExtracted && parseInvoiceTextFn) {
    const meds = (Array.isArray(medicinesList) && medicinesList.length > 0)
      ? medicinesList
      : (getMedicinesList ? await getMedicinesList() : []);
    const m1Parsed = parseInvoiceTextFn(textExtracted, meds);
    const normalizedItems = (m1Parsed.items || []).map(it => ({
      name: it.name || it.matchedName || '',
      medicine_name: it.name || it.matchedName || '',
      company: it.company || null,
      batch_number: it.batch_number || null,
      expiry: it.expiry_date || null,
      qty: it.quantity ? Number(it.quantity) : null,
      quantity: it.quantity ? Number(it.quantity) : null,
      free_quantity: it.free_quantity !== undefined ? Number(it.free_quantity) : null,
      rate: it.buy_price ? Number(it.buy_price) : null,
      amount: it.amount ? Number(it.amount) : null,
      unit: it.unit || null,
      medicine_id: it.medicine_id || null
    }));

    const billTotal = Number(m1Parsed.total) || 0;
    const validatedItems = validateParsedItems(normalizedItems, billTotal, 0);
    if (validatedItems.length >= 1) {
      logScanDebug('PARSING', {
        provider: 'nvidia',
        model,
        engine,
        parsed_item_count: validatedItems.length,
        ready_count: validatedItems.filter(i => i.status === 'ready').length
      });
      return {
        engine,
        bill_no: m1Parsed.invoice_number || structuredResult?.invoice_number || '',
        invoice_number: m1Parsed.invoice_number || structuredResult?.invoice_number || '',
        distributor: m1Parsed.supplier_name || structuredResult?.supplier_name || '',
        supplier_name: m1Parsed.supplier_name || structuredResult?.supplier_name || '',
        date: m1Parsed.date || structuredResult?.invoice_date || '',
        invoice_date: m1Parsed.date || structuredResult?.invoice_date || '',
        total: billTotal || structuredResult?.total || 0,
        error: null,
        items: validatedItems,
        debug: { provider: 'nvidia', model, latency_ms: Date.now() - startTime }
      };
    }
  }

  return null;
}

/**
 * Fast Google Gemini Vision fallback when NVIDIA NIM fails, stalls, or is rate-limited.
 */
async function executeGeminiVision({
  base64Data,
  mimeType = 'image/jpeg',
  prompt,
  startTime,
  budgetMs = 6500,
  signal = null,
  logScanDebug = () => {},
  validateParsedItems = (items) => items
}) {
  if (process.env.SIMULATE_503_MODEL === 'ALL') {
    logScanDebug('PROVIDER_SWITCH', {
      from: 'gemini',
      to: 'nvidia:backup',
      reason: 'SIMULATE_503_MODEL=ALL active'
    });
    return null;
  }

  const rawKey = process.env.GEMINI_API_KEY;
  const apiKey = rawKey ? rawKey.trim().replace(/^['"]|['"]$/g, '') : '';
  if (!apiKey || apiKey.includes('[SENSITIVE]')) {
    return null;
  }

  const configuredModels = process.env.GEMINI_MODEL_CHAIN
    ? process.env.GEMINI_MODEL_CHAIN.split(',').map(s => s.trim()).filter(Boolean)
    : GEMINI_VISION_MODELS;

  const deadline = Date.now() + budgetMs;

  for (const model of configuredModels) {
    if (signal?.aborted) break;
    const left = deadline - Date.now();
    if (left < 1800) break;
    const perModelTimeout = Math.max(1800, Math.min(5500, left));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), perModelTimeout);
    const onAbort = () => controller.abort();
    if (signal) signal.addEventListener('abort', onAbort, { once: true });

    try {
      logScanDebug('API_CALL', {
        provider: 'gemini',
        model,
        engine: `gemini:${model}`,
        timeout_ms: perModelTimeout
      });

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } }
              ]
            }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json'
            }
          }),
          signal: controller.signal
        }
      );
      const rawBody = await res.text();
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);

      if (!res.ok) {
        logScanDebug('PROVIDER_SWITCH', {
          from: `gemini:${model}`,
          to: 'next',
          reason: `HTTP ${res.status} from Gemini ${model}`
        });
        continue;
      }

      const data = JSON.parse(rawBody);
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsedJson = parseJsonLoose(rawText);
      const normalized = normalizeDirectJsonInvoice(parsedJson, {
        engine: `gemini:${model}`,
        provider: 'gemini',
        model,
        startTime,
        validateParsedItems
      });

      if (normalized && normalized.items.length >= 1) {
        logScanDebug('PARSING', {
          provider: 'gemini',
          model,
          engine: `gemini:${model}`,
          parsed_item_count: normalized.items.length,
          ready_count: normalized.items.filter(i => i.status === 'ready').length
        });
        return normalized;
      }
      if (normalized && normalized.error === 'unreadable_bill') {
        return normalized;
      }
    } catch (err) {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
      logScanDebug('PROVIDER_SWITCH', {
        from: `gemini:${model}`,
        to: 'next',
        reason: `Gemini ${model} error: ${err.message || String(err)}`
      });
    }
  }

  return null;
}

/**
 * Executes the resilient AI Vision pipeline:
 * 1. NVIDIA Primary (qwen/qwen4-35b-a3b)
 * 2. Hedged / immediate Google Gemini Vision fallback (gemini-2.5-flash -> gemini-2.5-flash-lite)
 * 3. Secondary NVIDIA Vision backup (minimaxai/minimax-m3.1-flash -> nemotron-3-nano-omni)
 */
async function executeNvidiaTier({
  base64Data,
  mimeType = 'image/jpeg',
  prompt,
  storeId,
  pool,
  startTime,
  maxTotalBudgetMs = process.env.VERCEL ? 9000 : 24000,
  logScanDebug = () => {},
  validateParsedItems = (items) => items,
  parseInvoiceTextFn = null
}) {
  const rawKey = process.env.NVIDIA_API_KEY || DEFAULT_NVIDIA_API_KEY;
  const nvidiaApiKey = (rawKey ? rawKey.trim().replace(/^['"]|['"]$/g, '') : '') || DEFAULT_NVIDIA_API_KEY;

  let cachedMedsList = null;
  const getMedicinesList = async () => {
    if (cachedMedsList !== null) return cachedMedsList;
    cachedMedsList = [];
    if (pool && storeId) {
      try {
        const mRes = await pool.query('SELECT id, name, company, buy_price FROM medicines WHERE store_id = $1 LIMIT 500', [storeId]);
        cachedMedsList = mRes.rows || [];
      } catch (e) {
        logScanDebug('NVIDIA_TIER', { error: 'Failed to fetch medicines catalog for fallback parse', details: e.message });
      }
    }
    return cachedMedsList;
  };

  if (!parseInvoiceTextFn) {
    parseInvoiceTextFn = defaultParseInvoiceText;
  }

  const runM1 = async (timeoutMs, abortSignal) => {
    if (!nvidiaApiKey || nvidiaApiKey.includes('[SENSITIVE]')) return null;
    if (process.env.SIMULATE_NVIDIA_429 === 'ALL' || process.env.SIMULATE_NVIDIA_429 === 'M1') {
      logScanDebug('PROVIDER_SWITCH', {
        from: `nvidia:${MODEL_M1_PARSE}`,
        to: 'fallback',
        reason: 'HTTP 429: Too Many Requests (simulated rate limit)'
      });
      return null;
    }
    if (process.env.SIMULATE_NVIDIA_M1_WEAK === 'true') {
      logScanDebug('PROVIDER_SWITCH', {
        from: `nvidia:${MODEL_M1_PARSE}`,
        to: 'fallback',
        reason: 'M1 output incomplete or weak on thermal bill (simulated)'
      });
      return null;
    }

    logScanDebug('API_CALL', {
      provider: 'nvidia',
      model: MODEL_M1_PARSE,
      engine: 'nvidia:qwen4-35b-a3b',
      timeout_ms: timeoutMs
    });

    try {
      let m1Res = null;
      if (process.env.MOCK_NVIDIA_M1_JSON) {
        const mockData = JSON.parse(process.env.MOCK_NVIDIA_M1_JSON);
        m1Res = { ok: true, status: 200, json: async () => mockData };
      } else {
        m1Res = await callNvidiaM1(nvidiaApiKey, base64Data, timeoutMs, abortSignal, prompt, mimeType);
      }

      if (!m1Res.ok) {
        logScanDebug('PROVIDER_SWITCH', {
          from: 'nvidia:qwen4-35b-a3b',
          to: 'fallback',
          reason: `HTTP ${m1Res.status} from NVIDIA M1`
        });
        return null;
      }

      const resJson = await m1Res.json();
      const choice = resJson.choices?.[0];
      const msg = choice?.message;
      const rawContent = msg?.content || msg?.tool_calls?.[0]?.function?.arguments || '';

      return await interpretNvidiaOutput(rawContent, {
        engine: 'nvidia:qwen4-35b-a3b',
        model: MODEL_M1_PARSE,
        startTime,
        medicinesList: [],
        getMedicinesList,
        parseInvoiceTextFn,
        validateParsedItems,
        logScanDebug
      });
    } catch (m1Err) {
      logScanDebug('PROVIDER_SWITCH', {
        from: 'nvidia:qwen4-35b-a3b',
        to: 'fallback',
        reason: `M1 error: ${m1Err.message || String(m1Err)}`
      });
      return null;
    }
  };

  // Hedge strategy: start M1 immediately; if it doesn't return usable items within 4.2s
  // (or fails early), launch Gemini in parallel if configured so total stays well inside Vercel limits.
  const hasLiveGemini = Boolean(
    process.env.GEMINI_API_KEY &&
    !process.env.GEMINI_API_KEY.includes('[SENSITIVE]') &&
    process.env.SIMULATE_503_MODEL !== 'ALL'
  );
  const m1Abort = new AbortController();
  const geminiAbort = new AbortController();
  const hardFuseTimer = setTimeout(() => {
    try { m1Abort.abort(); } catch {}
    try { geminiAbort.abort(); } catch {}
  }, maxTotalBudgetMs + 1000);
  const m1Timeout = Math.min(7500, Math.max(2500, maxTotalBudgetMs - 1000));
  const m1Promise = runM1(m1Timeout, m1Abort.signal);

  let m1OrHedgeResult = null;
  try {
    if (hasLiveGemini) {
      const hedgeTimer = new Promise((resolve) => setTimeout(() => resolve('__HEDGE_TIMEOUT__'), 4200));
      const earlyRace = await Promise.race([m1Promise, hedgeTimer]);

      if (earlyRace && earlyRace !== '__HEDGE_TIMEOUT__' && earlyRace.items && earlyRace.items.length >= 1) {
        return earlyRace;
      }

      const geminiBudget = Math.max(3000, maxTotalBudgetMs - (Date.now() - startTime));
      const geminiPromise = executeGeminiVision({
        base64Data,
        mimeType,
        prompt,
        startTime,
        budgetMs: geminiBudget,
        signal: geminiAbort.signal,
        logScanDebug,
        validateParsedItems
      });

      const winner = await new Promise((resolve) => {
        let pending = 2;
        let fallbackUnreadable = null;
        const handleCandidate = (res, otherAbort) => {
          if (res && res.items && res.items.length >= 1) {
            otherAbort.abort();
            return resolve(res);
          }
          if (res && res.error === 'unreadable_bill') {
            fallbackUnreadable = res;
          }
          pending -= 1;
          if (pending === 0) resolve(fallbackUnreadable);
        };

        m1Promise.then((r) => handleCandidate(r, geminiAbort)).catch(() => { pending -= 1; if (pending === 0) resolve(fallbackUnreadable); });
        geminiPromise.then((r) => handleCandidate(r, m1Abort)).catch(() => { pending -= 1; if (pending === 0) resolve(fallbackUnreadable); });
      });

      m1OrHedgeResult = winner;
    } else {
      m1OrHedgeResult = await m1Promise;
    }
  } finally {
    clearTimeout(hardFuseTimer);
  }

  if (m1OrHedgeResult && m1OrHedgeResult.items && m1OrHedgeResult.items.length >= 1) {
    return m1OrHedgeResult;
  }

  // Secondary NVIDIA backup (minimaxai/minimax-m3.1-flash -> nemotron-3-nano-omni)
  const elapsedBeforeM2 = Date.now() - startTime;
  if (elapsedBeforeM2 >= maxTotalBudgetMs) {
    if (m1OrHedgeResult?.error === 'unreadable_bill') return m1OrHedgeResult;
    logScanDebug('PROVIDER_SWITCH', {
      from: 'nvidia:minimax-m3.1-flash',
      to: 'tesseract',
      reason: 'Server budget exhausted before M2 backup'
    });
    return null;
  }

  if (!nvidiaApiKey || nvidiaApiKey.includes('[SENSITIVE]')) {
    return m1OrHedgeResult;
  }

  if (process.env.SIMULATE_NVIDIA_429 === 'ALL' || process.env.SIMULATE_NVIDIA_429 === 'M2') {
    logScanDebug('PROVIDER_SWITCH', {
      from: 'nvidia:minimax-m3.1-flash',
      to: 'tesseract',
      reason: 'HTTP 429: Too Many Requests (simulated rate limit)'
    });
    return null;
  }

  const m2Timeout = Math.min(8500, Math.max(2000, maxTotalBudgetMs - elapsedBeforeM2));
  logScanDebug('API_CALL', {
    provider: 'nvidia',
    model: MODEL_M2_VISION,
    engine: 'nvidia:minimax-m3.1-flash',
    timeout_ms: m2Timeout
  });

  try {
    let m2Res = null;
    if (process.env.MOCK_NVIDIA_M2_JSON) {
      const mockData = JSON.parse(process.env.MOCK_NVIDIA_M2_JSON);
      m2Res = { ok: true, status: 200, json: async () => mockData };
    } else {
      m2Res = await callNvidiaM2(nvidiaApiKey, base64Data, prompt, m2Timeout, null, MODEL_M2_VISION, mimeType);
      if (!m2Res.ok && (m2Res.status === 404 || m2Res.status === 400 || m2Res.status === 410)) {
        logScanDebug('PROVIDER_SWITCH', {
          from: MODEL_M2_VISION,
          to: MODEL_M2_ALT,
          reason: `HTTP ${m2Res.status} on primary M2 model, trying ${MODEL_M2_ALT}`
        });
        const altRemaining = Math.max(2000, maxTotalBudgetMs - (Date.now() - startTime));
        m2Res = await callNvidiaM2(nvidiaApiKey, base64Data, prompt, Math.min(8000, altRemaining), null, MODEL_M2_ALT, mimeType);
      }
    }

    if (m2Res.ok) {
      const resJson = await m2Res.json();
      const rawText = resJson.choices?.[0]?.message?.content || '';
      const parsedJson = parseJsonLoose(rawText);
      const normalized = normalizeDirectJsonInvoice(parsedJson, {
        engine: 'nvidia:minimax-m3.1-flash',
        provider: 'nvidia',
        model: MODEL_M2_VISION,
        startTime,
        validateParsedItems
      });
      if (normalized && normalized.items.length >= 1) {
        logScanDebug('PARSING', {
          provider: 'nvidia',
          model: MODEL_M2_VISION,
          engine: 'nvidia:minimax-m3.1-flash',
          parsed_item_count: normalized.items.length,
          ready_count: normalized.items.filter(i => i.status === 'ready').length
        });
        return normalized;
      }
      if (normalized && normalized.error === 'unreadable_bill') {
        return normalized;
      }
    } else {
      logScanDebug('PROVIDER_SWITCH', {
        from: 'nvidia:minimax-m3.1-flash',
        to: 'tesseract',
        reason: `HTTP ${m2Res.status} from NVIDIA M2`
      });
    }
  } catch (m2Err) {
    logScanDebug('PROVIDER_SWITCH', {
      from: 'nvidia:minimax-m3.1-flash',
      to: 'tesseract',
      reason: `M2 error: ${m2Err.message || String(m2Err)}`
    });
  }

  return m1OrHedgeResult || null;
}

module.exports = {
  MODEL_M1_PARSE,
  MODEL_M2_VISION,
  MODEL_M2_ALT,
  GEMINI_VISION_MODELS,
  extractTextFromNemotronParse,
  executeNvidiaTier,
  executeGeminiVision,
  callNvidiaM1,
  callNvidiaM2
};
