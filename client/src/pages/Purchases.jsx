import MobileReviewList, { canAutoCreateLine } from '../components/MobileReviewList.jsx';
import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Box, Typography, Button, Paper, Snackbar, Alert, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Autocomplete, IconButton,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip, Divider,
  useMediaQuery, Tooltip, CircularProgress, LinearProgress, Stack, Skeleton,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import UndoIcon from '@mui/icons-material/Undo';
import EditIcon from '@mui/icons-material/Edit';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DocumentScannerIcon from '@mui/icons-material/DocumentScanner';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { api, getCachedData } from '../api';
import { useAuth } from '../auth';
import { tierAllows, userTier } from '../tiers';
import UpgradeDialog from '../components/UpgradeDialog';
import DateRangeFilter from '../components/DateRangeFilter';
import { fmt, fmtDate, fmtDateTime, todayStr, MEDICINE_TYPES, GST_RATES } from '../utils';
import { parseInvoiceFile } from '../utils/invoiceParser';
import { shareOrDownloadScanLogs } from '../utils/scanLogger';

const defaultExpiry = () => `${new Date().getFullYear() + 1}-12-31`;
const defaultBatch = () => `BATCH-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`;
const EMPTY_LINE = { medicine_id: null, batch_number: defaultBatch(), expiry_date: defaultExpiry(), quantity: '', buy_price: '' };
const EMPTY_HEAD = { supplier_name: '', invoice_number: '', date: '' };

function guessMedicineType(name) {
  const s = String(name || '').toLowerCase();
  if (/\b(syrup|syp|susp|solution|liquid)\b|\b\d+\s*ml\b/i.test(s)) return 'Syrup';
  if (/\b(cream|oint|ointment|gel|lotion)\b/i.test(s)) return 'Ointment';
  if (/\bcap(?:sule|s)?\b/i.test(s)) return 'Capsule';
  if (/\b(inj|injection|vial)\b/i.test(s)) return 'Injection';
  if (/\bdrop(?:s)?\b/i.test(s)) return 'Drops';
  if (/\b(powder|sachet)\b/i.test(s)) return 'Powder';
  if (/\b(mask|glove|gloves|bandage|strip|syringe|gauze|kit|spray|soap|wash|shampoo)\b/i.test(s)) return 'Other';
  return 'Tablet';
}

function resolveAutoMrp(billMrp, catalogMrp, buyPrice) {
  const buy = Number(buyPrice) || 0;
  const billVal = Number(billMrp);
  if (billVal > 0 && billVal >= buy) return String(billVal);
  const catVal = Number(catalogMrp);
  if (catVal > 0 && catVal >= buy) return String(catVal);
  return '';
}

function buildAutoLineFields(item, cm) {
  const cleanName = String(cm?.name || item.auto_name || item.name || item.matchedName || '').trim();
  const autoSell = (item.sell_price !== '' && item.sell_price != null)
    ? String(item.sell_price)
    : resolveAutoMrp(item.mrp, cm?.mrp, item.buy_price);
  return {
    auto_name: cleanName,
    auto_company: String(item.auto_company || cm?.company || '').trim(),
    auto_type: item.auto_type || cm?.type || guessMedicineType(cleanName),
    auto_salt: String(item.auto_salt || cm?.salt || '').trim(),
    auto_hsn: String(item.auto_hsn || item.hsn_code || cm?.hsn_code || '').trim(),
    auto_gst: item.auto_gst != null
      ? Number(item.auto_gst)
      : (item.gst_rate != null ? Number(item.gst_rate) : (cm?.gst_rate != null ? Number(cm.gst_rate) : 12)),
    auto_barcode: String(item.auto_barcode || cm?.barcode || '').trim(),
    sell_price: autoSell,
  };
}

/** Mobile view: one card per purchase so nothing needs sideways scrolling. */
function PurchaseCard({ row, isOwner, onOpen }) {
  const reversed = row.status === 'reversed';
  return (
    <Paper sx={{ p: 2, mb: 1.5, opacity: reversed ? 0.75 : 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{row.invoice_number}</Typography>
            {reversed && <Chip size="small" color="error" label="Reversed" />}
          </Box>
          <Typography variant="caption" color="text.secondary">{row.supplier_name || 'No supplier name'}</Typography>
        </Box>
        <Typography sx={{
          fontWeight: 800, color: reversed ? 'text.disabled' : 'primary.main', whiteSpace: 'nowrap',
          textDecoration: reversed ? 'line-through' : 'none',
        }}>
          {fmt(row.total)}
        </Typography>
      </Box>
      <Divider sx={{ my: 1.2 }} />
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        <Chip size="small" variant="outlined" label={`${row.item_count} item${row.item_count === 1 ? '' : 's'}`} />
        <Typography variant="caption" color="text.secondary">{fmtDateTime(row.created_at)}</Typography>
        <Typography variant="caption" color="text.secondary">· by {row.created_by}</Typography>
        <Button size="small" onClick={() => onOpen(row)} sx={{ ml: 'auto' }}>Details</Button>
      </Box>
    </Paper>
  );
}

export default function Purchases({ initialLines, initialOpen, initialScannedNotice, initialHead, disablePortal } = {}) {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const isMobile = useMediaQuery('(max-width:900px)');
  const [rows, setRows] = useState(() => getCachedData('/api/purchases') || []);
  const [loading, setLoading] = useState(() => !(getCachedData('/api/purchases')?.length > 0));
  const [range, setRange] = useState({ from: '', to: '' });
  const [medicines, setMedicines] = useState(() => getCachedData('/api/medicines') || []);
  const [open, setOpen] = useState(initialOpen !== undefined ? initialOpen : false);
  const [busy, setBusy] = useState(false);
  const [snack, setSnack] = useState(null);
  const [head, setHead] = useState(initialHead !== undefined ? initialHead : { supplier_name: '', invoice_number: '', date: todayStr() });
  const [lines, setLines] = useState(initialLines !== undefined ? initialLines : [{ ...EMPTY_LINE }]);
  const [detailId, setDetailId] = useState(null);       // purchase being viewed
  const [detail, setDetail] = useState(null);           // loaded detail payload
  const [reverseMode, setReverseMode] = useState(false);
  const [reverseReason, setReverseReason] = useState('');
  const [detailError, setDetailError] = useState('');

  // Edit purchase
  const [editMode, setEditMode] = useState(false);
  const [editHead, setEditHead] = useState({ ...EMPTY_HEAD });
  const [editLines, setEditLines] = useState([{ ...EMPTY_LINE }]);

  // Camera & Image Invoice Scanner
  const [scanBusy, setScanBusy] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('');
  const [scannedNotice, setScannedNotice] = useState(initialScannedNotice !== undefined ? initialScannedNotice : false);
  const [scanEngine, setScanEngine] = useState(null);
  const [scannedBillTotal, setScannedBillTotal] = useState(0);
  const [quickAdd, setQuickAdd] = useState(null);
  const [quickAddBusy, setQuickAddBusy] = useState(false);
  const [scanElapsed, setScanElapsed] = useState(0); // FIX 4: track elapsed seconds
  const [infoOpen, setInfoOpen] = useState(false);
  const [dupeDialog, setDupeDialog] = useState(null);
  const cameraInputRef = useRef(null);
  const fileUploadRef = useRef(null);
  const [scanProgressMeta, setScanProgressMeta] = useState({ page: 0, totalPages: 0, stage: '', thumbnails: [] });
  const [upgrade, setUpgrade] = useState(null);
  const can = (f) => tierAllows(userTier(user), f);

  const [scanPrompt, setScanPrompt] = useState(false);

  let locationState = null;
  let locationSearch = '';
  try {
    const loc = useLocation();
    locationState = loc?.state;
    locationSearch = loc?.search || '';
  } catch {
    /* safe if outside router in tests */
  }

  useEffect(() => {
    const params = new URLSearchParams(locationSearch);
    if (params.get('action') === 'scan') {
      setScanPrompt(true);
    } else {
      setScanPrompt(false);
    }
  }, [locationSearch]);

  useEffect(() => {
    if (locationState?.open && locationState?.prefillMedicineId) {
      const medId = locationState.prefillMedicineId;
      api('/api/medicines').then((medList) => {
        setMedicines(medList);
        const med = medList.find((m) => m.id === medId);
        setHead({ supplier_name: '', invoice_number: '', date: todayStr() });
        setLines([{
          ...EMPTY_LINE,
          medicine_id: medId,
          buy_price: locationState.buyPrice ? String(locationState.buyPrice) : (med?.buy_price ? String(med.buy_price) : ''),
        }]);
        setScannedNotice(false);
        setScanEngine(null);
        setOpen(true);
      }).catch(() => {});
    }
  }, [locationState]);

  const handleScanInvoice = async (e) => {
    if (!can('scanner')) {
      setUpgrade({ feature: 'scanner', requiredTier: 'elite' });
      if (e.target) e.target.value = '';
      return;
    }
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    // FIX 1: Clear previous scan state COMPLETELY before starting new scan
    setLines([{ ...EMPTY_LINE }]);
    setHead({ supplier_name: '', invoice_number: '', date: todayStr() });
    setScannedNotice(false);
    setScanEngine(null);
    setScannedBillTotal(0);
    setScanElapsed(0);

    setScanBusy(true);
    setScanProgress(5);
    setScanStatus('Scanning bill…');
    setScanProgressMeta({ page: 0, totalPages: 0, stage: 'init', thumbnails: [] });

    // Pre-fetch store catalog if empty BEFORE starting the scan timeout timer
    // so slow cold catalog loading doesn't eat into the bill-scan deadline.
    let medList = medicines;
    if (!medList.length) {
      try {
        medList = await api('/api/medicines', { timeoutMs: 12000 });
        if (Array.isArray(medList)) setMedicines(medList);
      } catch {
        medList = [];
      }
    }

    // FIX B: Client-side 45s scan timeout + progressive status text
    const scanStartTime = Date.now();
    const elapsedInterval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - scanStartTime) / 1000);
      setScanElapsed(elapsed);
      if (elapsed >= 10) {
        setScanStatus('Reading bill items…');
      }
    }, 1000);

    // FIX B: AbortController for 45s client timeout with explicit reason
    const abortController = new AbortController();
    const clientTimeout = setTimeout(() => {
      abortController.abort(new Error('Scan timed out — please try again or use manual entry.'));
    }, 45000);

    let abortListener = null;
    const abortPromise = new Promise((_, reject) => {
      if (abortController.signal.aborted) {
        return reject(new Error('Scan timed out — please try again or use manual entry.'));
      }
      abortListener = () => reject(new Error('Scan timed out — please try again or use manual entry.'));
      abortController.signal.addEventListener('abort', abortListener);
    });

    try {
      const parsed = await Promise.race([
        parseInvoiceFile(file, medList, (status, pct, meta) => {
          setScanStatus(status);
          if (typeof pct === 'number') setScanProgress(pct);
          if (meta) setScanProgressMeta((prev) => ({ ...prev, ...meta }));
        }, { signal: abortController.signal }),
        abortPromise
      ]);

      clearTimeout(clientTimeout);
      clearInterval(elapsedInterval);
      if (abortListener) abortController.signal.removeEventListener('abort', abortListener);

      // FIX 1: REPLACE entire state (head + lines) — no append, no merge
      setHead({
        supplier_name: parsed.supplier_name || '',
        invoice_number: parsed.invoice_number || '',
        date: parsed.date || todayStr(),
      });

      // QUALITY-GATE THE OFFLINE FALLBACK:
      // RULE: After a tesseract-engine scan, if more than half the items have
      // status 'needs_fix' OR the items-total mismatches the bill total by >2%:
      // 1. DISCARD the parsed line items (never render garbage rows).
      // 2. KEEP the header fields that passed validation (supplier name, invoice number, date) and prefill them in the form.
      // 3. Open the existing 3-field manual entry path with the honest message:
      //    "Couldn't read this bill reliably. Please enter items manually — supplier details filled from scan."
      const isTesseract = parsed.engine && (
        parsed.engine === 'tesseract' ||
        parsed.engine.includes('tesseract') ||
        parsed.engine.includes('fallback')
      );

      const rawItems = parsed.items || [];
      const needsFixCount = rawItems.filter((it) =>
        it.status === 'needs_fix' ||
        it.serverStatus === 'needs_fix' ||
        (it.issues && it.issues.length > 0) ||
        (it.serverIssues && it.serverIssues.length > 0)
      ).length;
      const moreThanHalfNeedsFix = rawItems.length > 0 && needsFixCount > rawItems.length / 2;

      const itemsTotal = rawItems.reduce(
        (sum, it) => sum + (Number(it.amount) || ((Number(it.quantity) || 0) * (Number(it.buy_price) || 0))),
        0
      );
      const billTotal = Number(parsed.total) || 0;
      const totalMismatch = billTotal > 0 && Math.abs(itemsTotal - billTotal) / billTotal > 0.02;

      const isGarbageTesseract = isTesseract && (parsed.qualityGated || moreThanHalfNeedsFix || totalMismatch);

      if (isGarbageTesseract) {
        // 1. DISCARD the parsed line items (never render garbage rows)
        setLines([]);
        // 2. KEEP header fields that passed validation
        setHead({
          supplier_name: parsed.supplier_name || '',
          invoice_number: parsed.invoice_number || '',
          date: parsed.date || todayStr(),
        });
        setScannedNotice(false);
        setScanEngine(null);
        // 3. Open the existing 3-field manual entry path with honest message
        setOpen(true);
        setSnack({
          severity: 'warning',
          message: "Couldn't read this bill reliably. Please enter items manually — supplier details filled from scan.",
        });
        return;
      }

      // If scan returns 0 items or unreadable_bill:
      if (!parsed.items || parsed.items.length === 0 || parsed.error === 'unreadable_bill') {
        setLines([{ ...EMPTY_LINE }]);
        setScannedNotice(false);
        setScanEngine(null);
        setOpen(false); // Keep in clean pre-scan state
        setSnack({ severity: 'warning', message: 'Scan failed / bill unreadable — enter details manually' });
        return;
      }

      // Enrich unmatched digital-PDF / offline items against shared master_catalog (free local SQL lookup)
      let mappedLines = parsed.items.map((it) => {
        const base = {
          medicine_id: it.medicine_id || null,
          name: it.name || '',
          matchedName: it.matchedName || '',
          rawLine: it.rawLine || '',
          mrp: it.mrp || '',
          hsn_code: it.hsn_code || '',
          gst_rate: it.gst_rate ?? null,
          catalog_match: it.catalog_match || null,
          batch_number: it.batch_number || defaultBatch(),
          expiry_date: it.expiry_date || defaultExpiry(),
          quantity: it.quantity || '',
          buy_price: it.buy_price || '',
          candidates: it.candidates || [],
          lowConfidence: it.lowConfidence || false,
          serverStatus: it.serverStatus || 'ready',
          serverIssues: it.serverIssues || [],
          hasServerIssues: it.hasServerIssues || false,
        };
        return { ...base, ...buildAutoLineFields(base, base.catalog_match) };
      });

      const missingCatalog = mappedLines.filter((l) => !l.medicine_id && !l.catalog_match && l.name);
      if (missingCatalog.length > 0) {
        try {
          const matchRes = await api('/api/master-catalog/match', {
            method: 'POST',
            body: { items: missingCatalog.map((l) => ({ name: l.name })) },
          });
          if (Array.isArray(matchRes?.matches)) {
            let mIdx = 0;
            mappedLines = mappedLines.map((l) => {
              if (!l.medicine_id && !l.catalog_match && l.name) {
                const cm = matchRes.matches[mIdx++] || null;
                return cm ? { ...l, catalog_match: cm, ...buildAutoLineFields(l, cm) } : l;
              }
              return l;
            });
          }
        } catch { /* non-blocking catalog suggestion lookup */ }
      }

      // FIX 1: Full replace of lines (preserve bill item name, MRP & catalog match)
      setLines(mappedLines);

      const isFallback = parsed.engine && (parsed.engine.includes('fallback') || parsed.engine.includes('tesseract'));
      setScannedNotice(true);
      setScanEngine(parsed.engine || 'nvidia:qwen4-35b-a3b');
      setScannedBillTotal(Number(parsed.total) || 0);
      setOpen(true);
      if (isFallback) {
        setSnack({ severity: 'warning', message: 'Offline scan used — please review items carefully before saving.' });
      } else {
        setSnack({ severity: 'success', message: 'Bill scanned! Pre-filled purchase details below for review.' });
      }
    } catch (err) {
      clearTimeout(clientTimeout);
      clearInterval(elapsedInterval);
      if (abortListener) abortController.signal.removeEventListener('abort', abortListener);

      // FIX B.2: On abort/error: CLOSE the progress dialog immediately
      setScanBusy(false);
      setScanElapsed(0);

      // Form stays in clean pre-scan state (do NOT open the modal)
      setHead({
        supplier_name: '',
        invoice_number: '',
        date: todayStr(),
      });
      setLines([{ ...EMPTY_LINE }]);
      setScannedNotice(false);
      setScanEngine(null);
      setOpen(false);

      // FIX B.2: Honest message (preserve specific validation/rate-limit feedback instead of masking)
      const errMsg = String(err?.message || '');
      const isSpecificError =
        err?.status === 429 ||
        err?.status === 400 ||
        /rate limit|slow down|exceeds 4MB|too many requests|misconfigured/i.test(errMsg);
      setSnack({
        severity: 'warning',
        message: isSpecificError && errMsg
          ? errMsg
          : 'Scan failed — bill scanner is busy. Please try again in a minute, or use manual entry.',
      });
    } finally {
      setScanBusy(false);
      setScanElapsed(0);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (fileUploadRef.current) fileUploadRef.current.value = '';
    }
  };

  const load = () => {
    if (rows.length === 0 || range.from || range.to) setLoading(true);
    const qs = (range.from || range.to)
      ? `?from=${range.from || '1970-01-01'}&to=${range.to || '2999-12-31'}`
      : '';
    api('/api/purchases' + qs)
      .then(setRows)
      .catch((e) => setSnack({ severity: 'error', message: e.message }))
      .finally(() => setLoading(false));
  };
  useEffect(load, [range]);

  const openDetail = (row) => {
    setDetailId(row.id);
    setDetail(null);
    setReverseMode(false);
    setReverseReason('');
    setDetailError('');
    api('/api/purchases/' + row.id).then(setDetail).catch((e) => setDetailError(e.message));
  };

  const closeDetail = () => { setDetailId(null); setDetail(null); };

  const doReverse = async () => {
    setBusy(true);
    setDetailError('');
    try {
      const r = await api(`/api/purchases/${detailId}/reverse`, {
        method: 'POST', body: { reason: reverseReason },
      });
      setSnack({
        severity: 'success',
        message: `Purchase reversed — ${r.reversed_items} item(s) removed from stock`,
      });
      closeDetail();
      load();
    } catch (e) {
      setDetailError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const openDialog = () => {
    setHead({ supplier_name: '', invoice_number: '', date: todayStr() });
    setLines([{ ...EMPTY_LINE }]);
    setScannedNotice(false);
    setScanEngine(null);
    setScannedBillTotal(0);
    setOpen(true);
    api('/api/medicines').then(setMedicines).catch(() => {});
  };

  const setLine = (i, patch) => setLines(lines.map((l, idx) => {
    if (idx !== i) return l;
    const next = { ...l, ...patch };
    if (Array.isArray(l.serverIssues) && l.serverIssues.length > 0 && !('serverIssues' in patch)) {
      let remaining = l.serverIssues.filter((iss) => {
        if ('expiry_date' in patch && /expiry/i.test(iss)) return false;
        if ('batch_number' in patch && /batch/i.test(iss)) return false;
        if (('quantity' in patch || 'buy_price' in patch) && /qty|rate|amount|sum/i.test(iss)) return false;
        return true;
      });
      if ('expiry_date' in patch && /^\d{4}-\d{2}-\d{2}$/.test(patch.expiry_date)) {
        const expDate = new Date(`${patch.expiry_date}T23:59:59Z`);
        if (!isNaN(expDate) && expDate < new Date() && !remaining.some((iss) => /expiry/i.test(iss))) {
          remaining = [...remaining, 'expiry date is in the past'];
        }
      }
      next.serverIssues = remaining;
      next.serverStatus = remaining.length > 0 ? 'needs_fix' : 'ready';
      next.hasServerIssues = remaining.length > 0;
    }
    return next;
  }));

  const lineTotal = (l) => (Number(l.quantity) || 0) * (Number(l.buy_price) || 0);
  const grandTotal = lines.reduce((s, l) => s + lineTotal(l), 0);
  const isLineValid = (l) => Boolean(
    l &&
    (l.medicine_id || canAutoCreateLine(l, isOwner)) &&
    l.batch_number && l.batch_number.trim() &&
    /^\d{4}-\d{2}-\d{2}$/.test(l.expiry_date) &&
    Number(l.quantity) > 0 &&
    Number(l.buy_price) >= 0 &&
    l.buy_price !== '' &&
    l.serverStatus !== 'needs_fix' &&
    !(Array.isArray(l.serverIssues) && l.serverIssues.length > 0)
  );
  const countValid = (items = lines) => (items || []).filter(isLineValid).length;
  const canSave = lines.length > 0 && lines.every(isLineValid);

  const openQuickAddMedicine = (lineIndex, line) => {
    const cm = line?.catalog_match || null;
    const auto = buildAutoLineFields(line || {}, cm);
    const buyVal = Number(line?.buy_price) > 0 ? String(line.buy_price) : '';
    setQuickAdd({
      lineIndex,
      name: auto.auto_name,
      company: auto.auto_company,
      type: auto.auto_type,
      salt: auto.auto_salt,
      hsn_code: auto.auto_hsn,
      barcode: auto.auto_barcode,
      buy_price: buyVal,
      sell_price: auto.sell_price,
      gst_rate: auto.auto_gst,
      fromCatalog: Boolean(cm),
    });
  };

  const submitQuickAddMedicine = async (e) => {
    if (e) e.preventDefault();
    if (!quickAdd) return;
    if (!quickAdd.name.trim() || !quickAdd.company.trim()) {
      setSnack({ severity: 'error', message: 'Medicine name and company are required' });
      return;
    }
    if (!(Number(quickAdd.sell_price) > 0)) {
      setSnack({ severity: 'error', message: 'Sell price (MRP) must be greater than 0' });
      return;
    }
    if (Number(quickAdd.sell_price) < (Number(quickAdd.buy_price) || 0)) {
      setSnack({ severity: 'error', message: 'Sell price (MRP) cannot be less than buy price' });
      return;
    }
    setQuickAddBusy(true);
    try {
      const payload = {
        name: quickAdd.name.trim(),
        company: quickAdd.company.trim(),
        type: quickAdd.type || 'Tablet',
        salt: String(quickAdd.salt || '').trim(),
        hsn_code: String(quickAdd.hsn_code || '').trim(),
        barcode: String(quickAdd.barcode || '').trim(),
        buy_price: Number(quickAdd.buy_price) || 0,
        sell_price: Number(quickAdd.sell_price),
        gst_rate: Number(quickAdd.gst_rate) || 0,
      };
      let createdId;
      try {
        const res = await api('/api/medicines', { method: 'POST', body: payload });
        createdId = res.id;
      } catch (err) {
        if (err?.status === 409 && err?.existing_medicine_id) {
          createdId = err.existing_medicine_id;
        } else {
          throw err;
        }
      }
      const updatedList = await api('/api/medicines').catch(() => null);
      if (Array.isArray(updatedList)) {
        setMedicines(updatedList);
      } else {
        setMedicines((prev) => [...prev, { id: createdId, ...payload }]);
      }
      const targetLine = lines[quickAdd.lineIndex];
      setLine(quickAdd.lineIndex, {
        medicine_id: createdId,
        buy_price: targetLine?.buy_price ? targetLine.buy_price : (payload.buy_price ? String(payload.buy_price) : ''),
        candidates: [],
        lowConfidence: false,
      });
      setSnack({ severity: 'success', message: `"${payload.name}" added to catalog and selected` });
      setQuickAdd(null);
    } catch (err) {
      setSnack({ severity: 'error', message: err.message || 'Failed to add medicine' });
    } finally {
      setQuickAddBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    let workingLines = [...lines];
    let resolvedAny = false;
    try {
      const toCreateIndexes = workingLines
        .map((l, idx) => (!l.medicine_id && canAutoCreateLine(l, isOwner) ? idx : -1))
        .filter((idx) => idx >= 0);

      let autoCreatedCount = 0;
      if (toCreateIndexes.length > 0) {
        const resolvedByKey = new Map();
        for (const idx of toCreateIndexes) {
          const l = workingLines[idx];
          const auto = buildAutoLineFields(l, l.catalog_match || null);
          const dedupeKey = `${auto.auto_name.toLowerCase()}||${auto.auto_company.toLowerCase()}`;
          let medId = resolvedByKey.get(dedupeKey);
          if (!medId) {
            const payload = {
              name: auto.auto_name,
              company: auto.auto_company,
              type: auto.auto_type || 'Tablet',
              salt: auto.auto_salt,
              hsn_code: auto.auto_hsn,
              barcode: auto.auto_barcode,
              buy_price: Number(l.buy_price) || 0,
              sell_price: Number(l.sell_price),
              gst_rate: Number(auto.auto_gst) || 0,
            };
            try {
              const created = await api('/api/medicines', { method: 'POST', body: payload });
              medId = created.id;
              autoCreatedCount++;
            } catch (err) {
              if (err?.status === 409 && err?.existing_medicine_id) {
                medId = err.existing_medicine_id;
              } else {
                throw err;
              }
            }
            resolvedByKey.set(dedupeKey, medId);
          }
          workingLines[idx] = { ...l, medicine_id: medId, candidates: [], lowConfidence: false };
          resolvedAny = true;
        }
        setLines(workingLines);
        const updatedMeds = await api('/api/medicines').catch(() => null);
        if (Array.isArray(updatedMeds)) setMedicines(updatedMeds);
      }

      const r = await api('/api/purchases', {
        method: 'POST',
        body: {
          supplier_name: head.supplier_name,
          invoice_number: head.invoice_number,
          items: workingLines.map((l) => ({
            ...l,
            batch_number: l.batch_number?.trim() || defaultBatch(),
            expiry_date: /^\d{4}-\d{2}-\d{2}$/.test(l.expiry_date) ? l.expiry_date : defaultExpiry(),
            quantity: Number(l.quantity),
            buy_price: Number(l.buy_price),
          })),
        },
      });
      const addedSuffix = autoCreatedCount > 0
        ? ` & ${autoCreatedCount} new item${autoCreatedCount === 1 ? '' : 's'} added to catalog`
        : '';
      setSnack({ severity: 'success', message: `Purchase saved — stock automatically increased${addedSuffix} (total ${fmt(r.total)})` });
      setOpen(false);
      load();
    } catch (e) {
      if (resolvedAny) {
        setLines(workingLines);
        api('/api/medicines').then((m) => Array.isArray(m) && setMedicines(m)).catch(() => {});
      }
      if (e.status === 409 && (e.code === 'INVOICE_EXISTS' || e.message?.includes('already exists'))) {
        setDupeDialog({
          message: e.message,
          existingId: e.existing_purchase_id,
        });
      } else {
        setSnack({ severity: 'error', message: e.message });
      }
    } finally {
      setBusy(false);
    }
  };

  // ----- Edit purchase (owner only). The detail dialog stays open underneath;
  // after saving we re-fetch it so the user sees the corrected lines. -----
  const setEditLine = (i, patch) => setEditLines(editLines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const editGrandTotal = editLines.reduce((s, l) => s + lineTotal(l), 0);
  const editCanSave = editLines.length > 0 && editLines.every((l) =>
    l.medicine_id && l.batch_number.trim() && /^\d{4}-\d{2}-\d{2}$/.test(l.expiry_date) && Number(l.quantity) > 0 && Number(l.buy_price) >= 0
  );

  const openEdit = (customDetail) => {
    const d = customDetail || detail;
    if (!d) return;
    if (d.purchase && d.purchase.id) setDetailId(d.purchase.id);
    setEditHead({
      supplier_name: d.purchase.supplier_name || '',
      invoice_number: d.purchase.invoice_number || '',
      date: '',
    });
    setEditLines(d.items.map((it) => ({
      medicine_id: it.medicine_id,
      batch_number: it.batch_number,
      expiry_date: it.expiry_date,
      quantity: String(it.quantity),
      buy_price: String(it.buy_price),
    })));
    api('/api/medicines').then(setMedicines).catch(() => {});
    setEditMode(true);
  };

  const saveEdit = async () => {
    setBusy(true);
    try {
      const r = await api(`/api/purchases/${detailId}`, {
        method: 'PUT',
        body: {
          supplier_name: editHead.supplier_name,
          invoice_number: editHead.invoice_number,
          items: editLines.map((l) => ({ ...l, quantity: Number(l.quantity), buy_price: Number(l.buy_price) })),
        },
      });
      setSnack({ severity: 'success', message: `Purchase updated — stock adjusted (new total ${fmt(r.total)})` });
      setEditMode(false);
      api('/api/purchases/' + detailId).then(setDetail).catch(() => {});
      load();
    } catch (e) {
      setSnack({ severity: 'error', message: e.message });
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      field: 'invoice_number', headerName: 'Purchase Invoice', width: 170,
      renderCell: (p) => (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, height: '100%' }}>
          <Typography sx={{
            fontSize: 14, fontWeight: 600,
            textDecoration: p.row.status === 'reversed' ? 'line-through' : 'none',
            color: p.row.status === 'reversed' ? 'text.disabled' : 'text.primary',
          }}>
            {p.value}
          </Typography>
          {p.row.status === 'reversed' && <Chip size="small" color="error" label="Reversed" />}
        </Box>
      ),
    },
    { field: 'supplier_name', headerName: 'Supplier', flex: 1, minWidth: 170 },
    { field: 'item_count', headerName: 'Items', width: 80, type: 'number' },
    { field: 'total', headerName: 'Total', width: 120, type: 'number', valueFormatter: (value) => fmt(value) },
    { field: 'created_by', headerName: 'Entered By', width: 130 },
    { field: 'created_at', headerName: 'Date', width: 160, valueFormatter: (value) => fmtDateTime(value) },
    {
      field: 'details', headerName: '', width: 100, sortable: false, filterable: false,
      renderCell: (p) => <Button size="small" onClick={() => openDetail(p.row)}>Details</Button>,
    },
  ];

  return (
    <Box>
      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: 'none' }}
        onChange={handleScanInvoice}
      />
      <input
        ref={fileUploadRef}
        type="file"
        accept="image/*,.pdf,application/pdf"
        style={{ display: 'none' }}
        onChange={handleScanInvoice}
      />

      {/* Clean Unified Page Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: { xs: 'flex-start', md: 'center' },
          justifyContent: 'space-between',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 1.5,
          mb: 2.5,
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
            <Typography variant="h5" sx={{ fontSize: { xs: 20, md: 24 } }}>
              Purchases — Stock In
            </Typography>
            <Tooltip title="How Smart Bill Scanner works">
              <IconButton size="small" onClick={() => setInfoOpen(true)} sx={{ color: 'text.secondary' }}>
                <InfoOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Scan a supplier invoice photo/PDF or log batch stock manually.
          </Typography>
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', sm: 'auto auto auto' },
            gap: 1,
            width: { xs: '100%', md: 'auto' },
            borderRadius: '12px',
            p: scanPrompt ? 0.75 : 0,
            bgcolor: scanPrompt ? '#f0fdfa' : 'transparent',
            border: scanPrompt ? '1.5px solid #5eead4' : 'none',
            transition: 'all 0.2s ease',
          }}
        >
          <Button
            variant="contained"
            startIcon={<PhotoCameraIcon />}
            onClick={() => cameraInputRef.current?.click()}
            disabled={scanBusy}
            sx={{ whiteSpace: 'nowrap', textTransform: 'none', fontWeight: 700 }}
          >
            {scanBusy ? 'Scanning…' : 'Scan Bill'}
          </Button>

          <Button
            variant="outlined"
            startIcon={<UploadFileIcon />}
            onClick={() => fileUploadRef.current?.click()}
            disabled={scanBusy}
            sx={{ whiteSpace: 'nowrap', textTransform: 'none', fontWeight: 700, bgcolor: '#ffffff' }}
          >
            Upload PDF / Photo
          </Button>

          <Button
            variant="outlined"
            color="inherit"
            startIcon={<AddIcon />}
            onClick={openDialog}
            sx={{
              gridColumn: { xs: '1 / -1', sm: 'auto' },
              whiteSpace: 'nowrap',
              textTransform: 'none',
              fontWeight: 700,
              bgcolor: '#ffffff',
              borderColor: '#cbd5e1',
              color: 'text.primary',
              '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' },
            }}
          >
            Manual Entry
          </Button>
        </Box>
      </Box>

      {scanPrompt && (
        <Alert
          severity="success"
          icon={<DocumentScannerIcon />}
          onClose={() => setScanPrompt(false)}
          sx={{ mb: 2, borderRadius: '10px', fontWeight: 600 }}
        >
          Scanner Ready — choose <b>Scan Bill</b> or <b>Upload PDF / Photo</b> above to extract items automatically.
        </Alert>
      )}

      {/* Clean Filter Toolbar */}
      <Paper sx={{ p: { xs: 1.5, sm: 2 }, mb: 2.5, borderRadius: '12px' }}>
        <DateRangeFilter value={range} onChange={setRange} title="Filter dates:" />
      </Paper>

      {/* Purchases List / Clean Actionable Empty State */}
      {!loading && rows.length === 0 ? (
        <Paper
          sx={{
            p: { xs: 3, sm: 5 },
            textAlign: 'center',
            borderRadius: '14px',
            border: '1.5px dashed #cbd5e1',
            bgcolor: '#ffffff',
          }}
        >
          <Box
            sx={{
              width: 52,
              height: 52,
              borderRadius: '14px',
              bgcolor: '#f0fdfa',
              color: 'primary.main',
              border: '1px solid #99f6e4',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              mb: 1.5,
            }}
          >
            <DocumentScannerIcon sx={{ fontSize: 26 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: { xs: 17, sm: 19 }, mb: 0.75 }}>
            {(range.from || range.to) ? 'No purchases in these dates' : 'No stock-in bills yet'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 440, mx: 'auto', mb: (range.from || range.to) ? 2.5 : 0 }}>
            {(range.from || range.to)
              ? 'Clear the date filter above to see earlier distributor invoices, or add a new purchase above.'
              : 'Use Scan Bill or Upload PDF / Photo in the top bar to extract medicines, batches & MRP automatically — or choose Manual Entry.'}
          </Typography>
          {(range.from || range.to) && (
            <Button variant="outlined" onClick={() => setRange({ from: '', to: '' })} sx={{ textTransform: 'none', fontWeight: 700 }}>
              Clear Date Filter
            </Button>
          )}
        </Paper>
      ) : isMobile ? (
        <Box>
          {loading && rows.length === 0 && (
            <Box sx={{ py: 1 }}>
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} variant="rounded" height={100} sx={{ mb: 1.5, borderRadius: 2 }} animation="wave" />
              ))}
            </Box>
          )}
          {rows.map((row) => <PurchaseCard key={row.id} row={row} isOwner={isOwner} onOpen={openDetail} />)}
        </Box>
      ) : loading && rows.length === 0 ? (
        <Paper sx={{ p: 2, height: 560, borderRadius: '12px' }}>
          <Skeleton variant="rounded" height={52} sx={{ mb: 2 }} animation="wave" />
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <Skeleton key={n} variant="rounded" height={56} sx={{ mb: 1.5 }} animation="wave" />
          ))}
        </Paper>
      ) : (
        <Box sx={{ height: 560, bgcolor: 'background.paper', borderRadius: '12px', border: '1px solid #e0e6e4' }}>
          <DataGrid rows={rows} columns={columns} loading={loading} pageSizeOptions={[25, 50]} disableRowSelectionOnClick sx={{ border: 'none' }} />
        </Box>
      )}

      {/* Purchase detail + reverse */}
      <Dialog open={!!detailId} onClose={closeDetail} maxWidth="sm" fullWidth fullScreen={isMobile}>
        <DialogTitle>
          {detail ? detail.purchase.invoice_number : 'Purchase details'}
          {detail?.purchase.status === 'reversed' && (
            <Chip size="small" color="error" label="Reversed" sx={{ ml: 1 }} />
          )}
        </DialogTitle>
        <DialogContent dividers>
          {detailError && <Alert severity="warning" sx={{ mb: 2 }} onClose={() => setDetailError('')}>{detailError}</Alert>}
          {!detail && !detailError && (
            <Box sx={{ py: 2 }}>
              <Skeleton variant="text" width="60%" height={24} sx={{ mb: 1 }} animation="wave" />
              <Skeleton variant="rounded" height={36} sx={{ mb: 2 }} animation="wave" />
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} variant="rounded" height={48} sx={{ mb: 1 }} animation="wave" />
              ))}
            </Box>
          )}

          {detail && (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {detail.purchase.supplier_name || 'No supplier name'} · {fmtDateTime(detail.purchase.created_at)} ·
                entered by {detail.purchase.created_by}
              </Typography>

              {detail.purchase.status === 'reversed' && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  Reversed on {fmtDateTime(detail.purchase.reversed_at)}
                  {detail.purchase.reverse_reason ? ` — “${detail.purchase.reverse_reason}”` : ''}.
                  These units were taken back out of stock.
                </Alert>
              )}

              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Medicine</TableCell>
                      <TableCell>Batch</TableCell>
                      <TableCell align="right">Qty</TableCell>
                      <TableCell align="right">Cost</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {detail.items.map((it) => (
                      <TableRow key={it.id}>
                        <TableCell>
                          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{it.medicine_name}</Typography>
                          <Typography variant="caption" color="text.secondary">{it.company}</Typography>
                        </TableCell>
                        <TableCell>
                          {it.batch_number}
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            exp {fmtDate(it.expiry_date)}
                          </Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{it.quantity}</TableCell>
                        <TableCell align="right">{fmt(it.quantity * it.buy_price)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 2 }}>
                <Typography variant="h6">Total</Typography>
                <Typography variant="h6">{fmt(detail.purchase.total)}</Typography>
              </Box>

              {reverseMode && (
                <Box sx={{ mt: 2 }}>
                  <Alert severity="warning" sx={{ mb: 2 }}>
                    Reversing takes these units back out of stock. It only works while the stock is
                    still unsold — if some was already billed, the reversal is refused.
                  </Alert>
                  <TextField
                    label="Reason" fullWidth size="small" autoFocus value={reverseReason}
                    onChange={(e) => setReverseReason(e.target.value)}
                    placeholder="e.g. same invoice entered twice"
                  />
                </Box>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 2.5, py: 2 }}>
          {reverseMode ? (
            <>
              <Button onClick={() => setReverseMode(false)} disabled={busy}>Back</Button>
              <Box sx={{ flexGrow: 1 }} />
              <Button variant="contained" color="error" onClick={doReverse} disabled={busy || !reverseReason.trim()}>
                {busy ? 'Reversing…' : 'Confirm reverse'}
              </Button>
            </>
          ) : (
            <>
              <Button onClick={closeDetail}>Close</Button>
              <Box sx={{ flexGrow: 1 }} />
              {detail && detail.purchase.status !== 'reversed' && (
                <Tooltip title={isOwner ? '' : 'Only the owner can edit a purchase'}>
                  <span>
                    <Button variant="outlined" startIcon={<EditIcon />} onClick={openEdit} disabled={!isOwner}>
                      Edit
                    </Button>
                  </span>
                </Tooltip>
              )}
              {detail && detail.purchase.status !== 'reversed' && (
                <Tooltip title={isOwner ? '' : 'Only the owner can reverse a purchase'}>
                  <span>
                    <Button color="error" variant="outlined" startIcon={<UndoIcon />}
                      onClick={() => setReverseMode(true)} disabled={!isOwner}>
                      Reverse purchase
                    </Button>
                  </span>
                </Tooltip>
              )}
            </>
          )}
        </DialogActions>
      </Dialog>


      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="md" fullWidth fullScreen={isMobile} disablePortal={disablePortal}>
        <DialogTitle>New Purchase — add stock by batch</DialogTitle>
        <DialogContent sx={{ pt: '8px !important' }}>
          {scannedNotice && (
            <Alert severity={
              (scanEngine && (scanEngine.includes('tesseract') || scanEngine.includes('fallback'))) ? 'warning' : 'info'
            } sx={{ mb: 2, mt: 1 }}>
              {(scanEngine && (scanEngine.includes('tesseract') || scanEngine.includes('fallback')))
                ? 'Offline scan used — fields may need correction. Verify carefully before saving.'
                : 'Extracted from bill — please verify medicine match, expiry & rate before saving.'}
            </Alert>
          )}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1 }}>
            <TextField label="Supplier Name" value={head.supplier_name} onChange={(e) => setHead({ ...head, supplier_name: e.target.value })} />
            <TextField label="Supplier Invoice No. (optional)" value={head.invoice_number} onChange={(e) => setHead({ ...head, invoice_number: e.target.value })} />
          </Box>

          <Divider sx={{ my: 2.5 }} />

          {(isMobile || scannedNotice) ? (
            <MobileReviewList 
               lines={lines} 
               setLines={setLines} 
               setLine={setLine} 
               medicines={medicines} 
               scannedNotice={scannedNotice} 
               scanEngine={scanEngine}
               scannedBillTotal={scannedBillTotal}
               onQuickAddMedicine={isOwner ? openQuickAddMedicine : null}
               isOwner={isOwner}
            />
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Medicine</TableCell>
                    <TableCell>Batch #</TableCell>
                    <TableCell>Expiry</TableCell>
                    <TableCell>Qty</TableCell>
                    <TableCell>Buy Price</TableCell>
                    <TableCell align="right">Line Total</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {lines.map((l, i) => {
                    const med = medicines.find((m) => m.id === l.medicine_id);
                    return (
                      <TableRow key={i}>
                        <TableCell sx={{ minWidth: 260 }}>
                          <Autocomplete
                            size="small" options={medicines} value={med || null}
                            onChange={(e, v) => setLine(i, { medicine_id: v ? v.id : null, buy_price: l.buy_price ? l.buy_price : (v ? String(v.buy_price) : ''), candidates: [] })}
                            getOptionLabel={(o) => `${o.name} — ${o.company}`}
                            renderInput={(p) => (
                              <TextField
                                {...p}
                                label="Select medicine *"
                                error={scannedNotice && !l.medicine_id}
                                helperText={scannedNotice && !l.medicine_id ? 'Please verify this field' : ''}
                              />
                            )}
                          />
                          {scannedNotice && l.candidates && l.candidates.length > 0 && !l.medicine_id && (
                            <Box sx={{ mt: 0.5, display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                              <Typography variant="caption" sx={{ color: 'warning.dark', fontWeight: 600 }}>Top suggestions:</Typography>
                              {l.candidates.map((c) => (
                                <Chip
                                  key={c.id}
                                  size="small"
                                  variant="outlined"
                                  color="primary"
                                  label={`${c.name} (${c.company || 'Generic'})`}
                                  onClick={() => setLine(i, {
                                    medicine_id: c.id,
                                    buy_price: l.buy_price ? l.buy_price : (c.buy_price ? String(c.buy_price) : ''),
                                    candidates: [],
                                  })}
                                  sx={{ fontSize: 11, cursor: 'pointer' }}
                                />
                              ))}
                            </Box>
                          )}
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            value={l.batch_number}
                            error={scannedNotice && !l.batch_number.trim()}
                            helperText={scannedNotice && !l.batch_number.trim() ? 'Please verify' : ''}
                            onChange={(e) => setLine(i, { batch_number: e.target.value })}
                            placeholder="e.g. AB1234"
                            sx={{ width: 130 }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="date"
                            value={l.expiry_date}
                            error={scannedNotice && !/^\d{4}-\d{2}-\d{2}$/.test(l.expiry_date)}
                            helperText={scannedNotice && !/^\d{4}-\d{2}-\d{2}$/.test(l.expiry_date) ? 'Please verify' : ''}
                            onChange={(e) => setLine(i, { expiry_date: e.target.value })}
                            sx={{ width: 160 }}
                            inputProps={{ min: '2000-01-01' }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            value={l.quantity}
                            error={scannedNotice && !(Number(l.quantity) > 0)}
                            helperText={scannedNotice && !(Number(l.quantity) > 0) ? 'Required' : ''}
                            onChange={(e) => setLine(i, { quantity: e.target.value })}
                            inputProps={{ min: 1 }}
                            sx={{ width: 100 }}
                          />
                        </TableCell>
                        <TableCell>
                          <TextField
                            size="small"
                            type="number"
                            value={l.buy_price}
                            error={scannedNotice && !(Number(l.buy_price) >= 0 && l.buy_price !== '')}
                            helperText={scannedNotice && !(Number(l.buy_price) >= 0 && l.buy_price !== '') ? 'Required' : ''}
                            onChange={(e) => setLine(i, { buy_price: e.target.value })}
                            inputProps={{ min: 0, step: '0.01' }}
                            sx={{ width: 110 }}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(lineTotal(l))}</TableCell>
                        <TableCell padding="checkbox">
                          <IconButton size="small" color="error" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, idx) => idx !== i))}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <Button size="small" startIcon={<AddIcon />} onClick={() => setLines([...lines, { ...EMPTY_LINE }])} sx={{ mt: 1 }}>
            Add another item
          </Button>
          <Alert severity="info" sx={{ mt: 2 }}>
            Entering the same batch number again? It will simply <b>add to the existing batch quantity</b>. New batch numbers create a new stock batch with its own expiry.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ position: 'sticky', bottom: 0, bgcolor: 'background.paper', zIndex: 10, borderTop: '1px solid #ddd', px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography sx={{ fontWeight: 800, fontSize: 18 }}>Total: {fmt(grandTotal)}</Typography>
            {scannedNotice && scannedBillTotal > 0 && Math.abs(scannedBillTotal - grandTotal) > 1 && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Bill total incl. tax: {fmt(scannedBillTotal)}
              </Typography>
            )}
          </Box>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          
          <Button 
             variant="contained" 
             startIcon={<SaveIcon />} 
             onClick={save} 
             disabled={busy || !canSave || (scannedNotice && countValid(lines) !== lines.length)}
             color={countValid(lines) === lines.length && lines.length > 0 ? 'success' : 'primary'}
             sx={{
                  ...(scannedNotice && countValid(lines) === lines.length && lines.length > 0 
                      ? { animation: 'pulse 1.5s infinite' } : {})
             }}
          >
            {busy ? 'Saving…' : (scannedNotice ? `SAVE & UPDATE STOCK (${countValid(lines)}/${lines.length} verified)` : 'Save & Update Stock')}
          </Button>
          <style>
            {`
              @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.02); }
                100% { transform: scale(1); }
              }
            `}
          </style>
        
        </DialogActions>
      </Dialog>

      {/* Edit purchase — pre-filled from the open detail dialog */}
      <Dialog open={editMode} onClose={() => setEditMode(false)} maxWidth="md" fullWidth fullScreen={isMobile}>
        <DialogTitle>Edit Purchase — stock is adjusted automatically</DialogTitle>
        <DialogContent sx={{ pt: '8px !important' }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 1 }}>
            <TextField label="Supplier Name" value={editHead.supplier_name} onChange={(e) => setEditHead({ ...editHead, supplier_name: e.target.value })} />
            <TextField label="Supplier Invoice No. (optional)" value={editHead.invoice_number} onChange={(e) => setEditHead({ ...editHead, invoice_number: e.target.value })} />
          </Box>

          <Divider sx={{ my: 2.5 }} />

          {isMobile ? (
            <Box>
              {editLines.map((l, i) => {
                const med = medicines.find((m) => m.id === l.medicine_id);
                return (
                  <Paper key={i} sx={{ p: 2, mb: 2, bgcolor: '#fafbfb' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                      <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>Item {i + 1}</Typography>
                      <IconButton size="small" color="error" disabled={editLines.length === 1}
                        onClick={() => setEditLines(editLines.filter((_, idx) => idx !== i))}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Box>
                    <Autocomplete
                      size="small" options={medicines} value={med || null} fullWidth
                      onChange={(e, v) => setEditLine(i, { medicine_id: v ? v.id : null, buy_price: v ? v.buy_price : l.buy_price })}
                      getOptionLabel={(o) => `${o.name} — ${o.company}`}
                      renderInput={(p) => <TextField {...p} label="Select medicine" />}
                      sx={{ mb: 2 }}
                    />
                    <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                      <TextField size="small" label="Batch #" value={l.batch_number}
                        onChange={(e) => setEditLine(i, { batch_number: e.target.value })} placeholder="e.g. AB1234" />
                      <TextField size="small" label="Expiry" type="date" value={l.expiry_date}
                        InputLabelProps={{ shrink: true }}
                        onChange={(e) => setEditLine(i, { expiry_date: e.target.value })} />
                      <TextField size="small" label="Qty" type="number" value={l.quantity}
                        inputProps={{ min: 1 }} onChange={(e) => setEditLine(i, { quantity: e.target.value })} />
                      <TextField size="small" label="Buy Price (₹)" type="number" value={l.buy_price}
                        inputProps={{ min: 0, step: '0.01' }} onChange={(e) => setEditLine(i, { buy_price: e.target.value })} />
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1.5 }}>
                      <Typography variant="body2" color="text.secondary">Line total</Typography>
                      <Typography sx={{ fontWeight: 700 }}>{fmt(lineTotal(l))}</Typography>
                    </Box>
                  </Paper>
                );
              })}
            </Box>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Medicine</TableCell>
                    <TableCell>Batch #</TableCell>
                    <TableCell>Expiry</TableCell>
                    <TableCell>Qty</TableCell>
                    <TableCell>Buy Price</TableCell>
                    <TableCell align="right">Line Total</TableCell>
                    <TableCell />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {editLines.map((l, i) => {
                    const med = medicines.find((m) => m.id === l.medicine_id);
                    return (
                      <TableRow key={i}>
                        <TableCell sx={{ minWidth: 240 }}>
                          <Autocomplete
                            size="small" options={medicines} value={med || null}
                            onChange={(e, v) => setEditLine(i, { medicine_id: v ? v.id : null, buy_price: v ? v.buy_price : l.buy_price })}
                            getOptionLabel={(o) => `${o.name} — ${o.company}`}
                            renderInput={(p) => <TextField {...p} label="Select medicine" />}
                          />
                        </TableCell>
                        <TableCell><TextField size="small" value={l.batch_number} onChange={(e) => setEditLine(i, { batch_number: e.target.value })} placeholder="e.g. AB1234" sx={{ width: 120 }} /></TableCell>
                        <TableCell><TextField size="small" type="date" value={l.expiry_date} onChange={(e) => setEditLine(i, { expiry_date: e.target.value })} sx={{ width: 160 }} inputProps={{ min: '2000-01-01' }} /></TableCell>
                        <TableCell><TextField size="small" type="number" value={l.quantity} onChange={(e) => setEditLine(i, { quantity: e.target.value })} inputProps={{ min: 1 }} sx={{ width: 90 }} /></TableCell>
                        <TableCell><TextField size="small" type="number" value={l.buy_price} onChange={(e) => setEditLine(i, { buy_price: e.target.value })} inputProps={{ min: 0, step: '0.01' }} sx={{ width: 110 }} /></TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{fmt(lineTotal(l))}</TableCell>
                        <TableCell padding="checkbox">
                          <IconButton size="small" color="error" disabled={editLines.length === 1} onClick={() => setEditLines(editLines.filter((_, idx) => idx !== i))}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <Button size="small" startIcon={<AddIcon />} onClick={() => setEditLines([...editLines, { ...EMPTY_LINE }])} sx={{ mt: 1 }}>
            Add another item
          </Button>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Reducing a quantity or removing an item only works while that stock is still <b>unsold</b> —
            if some units were already billed, the server refuses the edit so stock never goes negative.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1 }}>
          <Typography sx={{ flexGrow: 1, fontWeight: 800, fontSize: 18 }}>Total: {fmt(editGrandTotal)}</Typography>
          <Button onClick={() => setEditMode(false)}>Cancel</Button>
          <Button variant="contained" startIcon={<SaveIcon />} onClick={saveEdit} disabled={busy || !editCanSave}>
            {busy ? 'Saving…' : 'Save changes'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Scanner Beta Guidelines Modal */}
      <Dialog open={infoOpen} onClose={() => setInfoOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <InfoOutlinedIcon color="primary" />
          Smart Bill Scanner
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1.5 }}>
            Our smart invoice scanner extracts medicines, batch numbers, expiry dates, and rates directly from invoice photos, gallery uploads, and PDF e-invoices.
          </Typography>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
            Tips for best results:
          </Typography>
          <Box component="ul" sx={{ pl: 2, m: 0, fontSize: 13, color: 'text.secondary', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <li><b>Machine-printed invoices only:</b> Handwritten bills or doctor slips are not currently supported.</li>
            <li><b>Camera, Gallery & PDF:</b> Upload camera captures, gallery photos, or multi-page distributor PDF bills (up to 10 pages).</li>
            <li><b>Photo Orientation:</b> Keep the photo upright for best accuracy (rotate sideways or upside-down images before uploading).</li>
            <li><b>PDF Support:</b> Password-protected / encrypted PDFs are unsupported — please unlock before uploading.</li>
            <li><b>Review before saving:</b> Always verify highlighted fields (red outline) and select candidate suggestions.</li>
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'space-between', px: 2.5, pb: 2 }}>
          <Button
            size="small"
            variant="outlined"
            color="secondary"
            onClick={async () => {
              const res = await shareOrDownloadScanLogs();
              if (res.success) {
                setSnack({ severity: 'info', message: res.method === 'share' ? 'Debug log shared' : 'Debug log downloaded' });
              } else if (res.error) {
                setSnack({ severity: 'error', message: 'Failed to export log: ' + res.error });
              }
            }}
          >
            📋 Share / Download Debug Log
          </Button>
          <Button onClick={() => setInfoOpen(false)} variant="contained">Got it</Button>
        </DialogActions>
      </Dialog>

      {/* Live Scanning & Conversion Progress Dialog with Thumbnails */}
      <Dialog open={scanBusy} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={22} color="secondary" />
          Smart Bill Scanner
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1.5, fontWeight: 500 }}>
            {scanStatus || 'Processing invoice…'}
          </Typography>
          <LinearProgress variant="determinate" value={scanProgress} color="secondary" sx={{ height: 8, borderRadius: 4, mb: 1 }} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              {scanProgressMeta?.stage ? `Stage: ${scanProgressMeta.stage}` : 'Processing…'}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              {scanProgress}%
            </Typography>
          </Box>

          {scanProgressMeta?.thumbnails && scanProgressMeta.thumbnails.length > 0 && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1, fontWeight: 600 }}>
                Pages ({scanProgressMeta.thumbnails.length}):
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1 }}>
                {scanProgressMeta.thumbnails.map((thumb) => {
                  const isActive = scanProgressMeta.page === thumb.pageNumber;
                  const isDone = scanProgressMeta.page > thumb.pageNumber;
                  return (
                    <Box
                      key={thumb.pageNumber}
                      sx={{
                        position: 'relative',
                        border: isActive ? '2px solid #7b1fa2' : isDone ? '2px solid #2e7d32' : '1px solid #ccc',
                        borderRadius: 1,
                        p: 0.5,
                        bgcolor: '#fff',
                        flexShrink: 0,
                        textAlign: 'center',
                      }}
                    >
                      <img src={thumb.dataUrl} alt={`Page ${thumb.pageNumber}`} style={{ height: 80, width: 'auto', display: 'block' }} />
                      <Typography variant="caption" sx={{ fontSize: 10, fontWeight: 700, color: isActive ? '#7b1fa2' : isDone ? '#2e7d32' : 'text.secondary' }}>
                        P{thumb.pageNumber} {isDone ? '✓' : isActive ? '⏳' : ''}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* Duplicate Invoice Confirmation Modal */}
      <Dialog open={!!dupeDialog} onClose={() => setDupeDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'warning.main' }}>
          <WarningAmberIcon color="warning" />
          Invoice Already Exists
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 1.5 }}>
            {dupeDialog?.message || 'Invoice number already exists for this store. Re-adding will double your stock — are you sure?'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Would you like to review and update the existing purchase instead? Updating will reconcile stock differences rather than adding duplicate quantities.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDupeDialog(null)} color="inherit">Cancel</Button>
          {dupeDialog?.existingId && (
            <Button
              variant="contained"
              color="warning"
              onClick={async () => {
                const existingId = dupeDialog.existingId;
                setDupeDialog(null);
                setOpen(false);
                try {
                  const p = await api(`/api/purchases/${existingId}`);
                  openEdit(p);
                } catch (e) {
                  setSnack({ message: e.message || 'Failed to open existing purchase', severity: 'error' });
                }
              }}
            >
              Update Existing Purchase
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <UpgradeDialog open={!!upgrade} onClose={() => setUpgrade(null)} feature={upgrade?.feature} requiredTier={upgrade?.requiredTier} />

      {/* Quick-Add New Medicine Modal (triggered from scanned bill review cards) */}
      <Dialog open={!!quickAdd} onClose={() => !quickAddBusy && setQuickAdd(null)} maxWidth="xs" fullWidth>
        <form onSubmit={submitQuickAddMedicine}>
          <DialogTitle>Add New Medicine to Catalog</DialogTitle>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.8, pt: '10px !important' }}>
            {quickAdd?.fromCatalog && (
              <Alert severity="info" sx={{ py: 0.3, fontSize: 12 }}>
                Company, salt, HSN code, and GST rate have been pre-filled from the master catalog — verify and add.
              </Alert>
            )}
            <TextField
              size="small"
              label="Medicine / Product Name"
              required
              value={quickAdd?.name || ''}
              onChange={(e) => setQuickAdd((q) => ({ ...q, name: e.target.value }))}
            />
            <TextField
              size="small"
              label="Company / Brand"
              required
              placeholder="e.g. Cipla, Sun Pharma, Nivea, Generic"
              value={quickAdd?.company || ''}
              onChange={(e) => setQuickAdd((q) => ({ ...q, company: e.target.value }))}
            />
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField
                size="small"
                select
                label="Type"
                value={quickAdd?.type || 'Tablet'}
                onChange={(e) => setQuickAdd((q) => ({ ...q, type: e.target.value }))}
              >
                {MEDICINE_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
              <TextField
                size="small"
                select
                label="GST Rate (%)"
                value={quickAdd?.gst_rate ?? 12}
                onChange={(e) => setQuickAdd((q) => ({ ...q, gst_rate: e.target.value }))}
              >
                {GST_RATES.map((g) => <MenuItem key={g} value={g}>{g}%</MenuItem>)}
              </TextField>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField
                size="small"
                label="Buy Price (₹)"
                type="number"
                inputProps={{ min: 0, step: '0.01' }}
                value={quickAdd?.buy_price || ''}
                onChange={(e) => setQuickAdd((q) => ({ ...q, buy_price: e.target.value }))}
              />
              <TextField
                size="small"
                label="Sell Price / MRP (₹)"
                type="number"
                required
                inputProps={{ min: 0.01, step: '0.01' }}
                value={quickAdd?.sell_price || ''}
                onChange={(e) => setQuickAdd((q) => ({ ...q, sell_price: e.target.value }))}
              />
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <TextField
                size="small"
                label="Composition / Salt"
                placeholder="e.g. Paracetamol 500mg"
                value={quickAdd?.salt || ''}
                onChange={(e) => setQuickAdd((q) => ({ ...q, salt: e.target.value }))}
              />
              <TextField
                size="small"
                label="HSN Code"
                placeholder="e.g. 3004 / 3304"
                value={quickAdd?.hsn_code || ''}
                onChange={(e) => setQuickAdd((q) => ({ ...q, hsn_code: e.target.value.replace(/[^A-Za-z0-9]/g, '') }))}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setQuickAdd(null)} disabled={quickAddBusy}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={quickAddBusy}>
              {quickAddBusy ? 'Adding…' : 'Add & Select'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar open={!!snack} autoHideDuration={4500} onClose={() => setSnack(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        {snack && <Alert severity={snack.severity} onClose={() => setSnack(null)} sx={{ width: '100%' }}>{snack.message}</Alert>}
      </Snackbar>
    </Box>
  );
}
