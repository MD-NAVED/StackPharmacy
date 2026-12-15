import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Box, Typography, Paper, IconButton, Autocomplete, TextField, Chip, Divider, Button, Tabs, Tab, Collapse
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import WarningIcon from '@mui/icons-material/Warning';

// Helper to calculate line total (matches Purchases.jsx)
const lineTotal = (l) => {
  const q = Number(l.quantity) || 0;
  const p = Number(l.buy_price) || 0;
  return q * p;
};

const fmt = (v) => v.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });

/**
 * Returns true when an unmatched scanned line has enough info (name, company, valid MRP >= buy_price)
 * for an owner to auto-create the medicine in the catalog during Purchase Save.
 */
export function canAutoCreateLine(l, isOwner = true) {
  if (!isOwner || !l || l.medicine_id) return false;
  const name = String(l.auto_name || l.name || l.matchedName || '').trim();
  const company = String(l.auto_company || '').trim();
  const sell = Number(l.sell_price);
  const buy = Number(l.buy_price) || 0;
  return Boolean(name && company && l.sell_price !== '' && l.sell_price != null && sell > 0 && sell >= buy);
}

export default function MobileReviewList({
  lines,
  setLines,
  setLine,
  medicines,
  scannedNotice,
  scanEngine,
  scannedBillTotal = 0,
  onQuickAddMedicine = null,
  isOwner = true,
}) {
  const [expandedItems, setExpandedItems] = useState({});
  const itemRefs = useRef([]);

  // Compute item statuses
  const itemsWithStatus = useMemo(() => {
    return lines.map((l, originalIndex) => {
      let status = 'ready';
      let errors = 0;

      const autoReady = canAutoCreateLine(l, isOwner);
      if (!l.medicine_id && !autoReady) errors++;
      if (!l.batch_number || !l.batch_number.trim()) errors++;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(l.expiry_date)) errors++;
      if (!(Number(l.quantity) > 0)) errors++;
      if (!(Number(l.buy_price) >= 0 && l.buy_price !== '')) errors++;
      if (l.serverStatus === 'needs_fix' || (l.serverIssues && l.serverIssues.length > 0)) errors++;

      if (errors > 0) {
        status = 'needs-fix';
      } else if (l.lowConfidence || (l.candidates && l.candidates.length > 0)) {
        status = 'verify';
      } else {
        status = 'ready';
      }

      return { ...l, originalIndex, status, errors, autoReady };
    });
  }, [lines, isOwner]);

  const counts = useMemo(() => ({
    all: itemsWithStatus.length,
    'needs-fix': itemsWithStatus.filter(i => i.status === 'needs-fix').length,
    verify: itemsWithStatus.filter(i => i.status === 'verify').length,
    ready: itemsWithStatus.filter(i => i.status === 'ready').length,
  }), [itemsWithStatus]);

  const [tab, setTab] = useState(() => (counts['needs-fix'] > 0 ? 'needs-fix' : 'all'));

  // Default tab logic
  useEffect(() => {
    if (counts['needs-fix'] > 0 && tab !== 'needs-fix') {
      setTab('needs-fix');
    } else if (counts['needs-fix'] === 0 && tab === 'needs-fix') {
      setTab('all');
    }
  }, [counts['needs-fix']]);

  // Auto-expand items that need fix
  useEffect(() => {
    const newExpanded = { ...expandedItems };
    let changed = false;
    itemsWithStatus.forEach((item) => {
      if (item.status === 'needs-fix' && expandedItems[item.originalIndex] === undefined) {
        newExpanded[item.originalIndex] = true;
        changed = true;
      }
    });
    if (changed) setExpandedItems(newExpanded);
  }, [itemsWithStatus]);

  const filteredItems = itemsWithStatus.filter(item => tab === 'all' || item.status === tab);

  const toggleExpand = (idx) => {
    setExpandedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const jumpToNextIssue = () => {
    const nextIssue = itemsWithStatus.find(i => i.status === 'needs-fix' || i.status === 'verify');
    if (nextIssue) {
      setTab('all');
      setExpandedItems(prev => ({ ...prev, [nextIssue.originalIndex]: true }));
      setTimeout(() => {
        itemRefs.current[nextIssue.originalIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  };

  const totalAmount = itemsWithStatus.reduce((sum, item) => sum + lineTotal(item), 0);

  return (
    <Box sx={{ pb: 10 }}>
      {/* STICKY SUMMARY HEADER */}
      <Box sx={{ position: 'sticky', top: 0, zIndex: 10, bgcolor: 'background.paper', pt: 1, pb: 1, borderBottom: '1px solid #ddd' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 1, flexWrap: 'wrap', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
              Total: {fmt(totalAmount)}
            </Typography>
            {scannedBillTotal > 0 && Math.abs(scannedBillTotal - totalAmount) > 1 && (
              <Typography variant="caption" color="text.secondary">
                (Bill total incl. tax: {fmt(scannedBillTotal)})
              </Typography>
            )}
          </Box>
          {(counts['needs-fix'] > 0 || counts['verify'] > 0) && (
            <Button size="small" variant="outlined" color="error" onClick={jumpToNextIssue} endIcon={<ExpandMoreIcon />}>
              Jump to next issue
            </Button>
          )}
        </Box>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ minHeight: 40, mt: 1 }}>
          <Tab label={`All (${counts.all})`} value="all" sx={{ minHeight: 40, textTransform: 'none' }} />
          <Tab label={`🔴 Needs Fix (${counts['needs-fix']})`} value="needs-fix" sx={{ minHeight: 40, textTransform: 'none' }} />
          <Tab label={`⚠️ Verify (${counts.verify})`} value="verify" sx={{ minHeight: 40, textTransform: 'none' }} />
          <Tab label={`✅ Ready (${counts.ready})`} value="ready" sx={{ minHeight: 40, textTransform: 'none' }} />
        </Tabs>
      </Box>

      {/* COMPACT ROW LAYOUT */}
      <Box sx={{ mt: 2, px: 1 }}>
        {filteredItems.map((item, idx) => {
          const { originalIndex: i, status } = item;
          const isExpanded = !!expandedItems[i];
          const med = medicines.find((m) => m.id === item.medicine_id);
          const billLabel = item.name || item.matchedName || item.rawLine || '';
          const autoName = String(item.auto_name || billLabel).trim();
          const canAddInline = !med && isOwner && Boolean(autoName);
          const autoReady = Boolean(item.autoReady);
          const hasExpiryIssue = Boolean(item.serverIssues && item.serverIssues.some((iss) => /expiry/i.test(iss)));
          const expiryInvalid = !/^\d{4}-\d{2}-\d{2}$/.test(item.expiry_date);
          const hasError = status === 'needs-fix';
          const hasWarning = status === 'verify';

          return (
            <Paper
              key={i}
              ref={el => itemRefs.current[i] = el}
              sx={{
                mb: 1.5,
                bgcolor: '#fafbfb',
                border: hasError ? '1px solid #d32f2f' : hasWarning ? '1px solid #ed6c02' : '1px solid #e0e6e4',
                overflow: 'hidden',
                ...(idx < 10 ? {
                  animation: 'itemFadeSlide 200ms cubic-bezier(0.16, 1, 0.3, 1) both',
                  animationDelay: `${idx * 30}ms`,
                } : {}),
              }}
            >
              {/* Compact Summary Row */}
              <Box
                onClick={() => toggleExpand(i)}
                sx={{
                  display: 'flex', alignItems: 'center', p: 1.5, cursor: 'pointer',
                  bgcolor: hasError ? '#fff8f8' : hasWarning ? '#fffcf5' : '#fafffa'
                }}
              >
                {hasError ? <ErrorIcon color="error" sx={{ mr: 1, fontSize: 20 }} /> :
                 hasWarning ? <WarningIcon color="warning" sx={{ mr: 1, fontSize: 20 }} /> :
                 <CheckCircleIcon color="success" sx={{ mr: 1, fontSize: 20 }} />}
                
                <Box sx={{ flexGrow: 1, overflow: 'hidden' }}>
                  <Typography variant="body2" sx={{ fontWeight: 'bold', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {med ? med.name : (autoName || `Item ${i + 1}`)}
                  </Typography>
                  {!med && scannedNotice && autoName && (
                    <Typography variant="caption" sx={{ color: autoReady ? 'success.dark' : 'warning.dark', display: 'block', fontWeight: 600 }}>
                      {autoReady
                        ? `New item (${item.auto_company} · MRP ₹${item.sell_price}) — auto-adds to catalog on save`
                        : (isOwner
                            ? 'Not in catalog — select existing or enter Company & Sell Price below'
                            : 'Not in catalog yet — select below')}
                    </Typography>
                  )}
                  <Typography variant="caption" color="text.secondary">
                    {item.batch_number || '-'} | {item.quantity || 0} qty @ ₹{item.buy_price || 0}
                  </Typography>
                  {item.serverIssues && item.serverIssues.length > 0 && (
                    <Typography variant="caption" sx={{ color: 'error.main', display: 'block', fontWeight: 600 }}>
                      ⚠️ {item.serverIssues[0]}
                    </Typography>
                  )}
                </Box>
                <Typography variant="body2" sx={{ fontWeight: 'bold', mx: 1 }}>
                  {fmt(lineTotal(item))}
                </Typography>
                {isExpanded ? <ExpandLessIcon color="action" /> : <ExpandMoreIcon color="action" />}
              </Box>

              {/* Expanded Form (Existing UI) */}
              <Collapse in={isExpanded}>
                <Box sx={{ p: 2, pt: 0, borderTop: '1px solid #eee' }}>
                  {item.serverIssues && item.serverIssues.length > 0 && (
                    <Box sx={{ mb: 1.5, mt: 1, p: 1, bgcolor: '#fdeded', borderRadius: 1, border: '1px solid #ef5350' }}>
                      <Typography variant="caption" sx={{ color: '#d32f2f', fontWeight: 700, display: 'block', mb: 0.5 }}>
                        ⚠️ Sanity Check Issues:
                      </Typography>
                      {item.serverIssues.map((iss, issIdx) => (
                        <Typography key={issIdx} variant="caption" sx={{ color: '#c62828', display: 'block' }}>
                          • {iss}
                        </Typography>
                      ))}
                    </Box>
                  )}
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5, mt: 1 }}>
                    <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>Edit Details</Typography>
                    <IconButton size="small" color="error" disabled={lines.length === 1}
                      onClick={(e) => { e.stopPropagation(); setLines(lines.filter((_, idx) => idx !== i)); }}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>

                  {!med && autoName && (
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, mb: 1.2, p: 1, bgcolor: autoReady ? '#edf7ed' : '#fff8e1', borderRadius: 1, border: autoReady ? '1px solid #a5d6a7' : '1px solid #ffe082' }}>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="caption" sx={{ color: autoReady ? '#1b5e20' : '#5d4037', fontWeight: 600, display: 'block' }}>
                          {billLabel ? <>From bill: &ldquo;{billLabel}&rdquo;</> : <>New catalog item: &ldquo;{autoName}&rdquo;</>}
                        </Typography>
                        {item.catalog_match && (
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: 11 }}>
                            Catalog match: {item.catalog_match.company || 'Generic'}
                            {item.catalog_match.salt ? ` · ${item.catalog_match.salt}` : ''}
                            {item.catalog_match.hsn_code ? ` · HSN ${item.catalog_match.hsn_code}` : ''}
                            {item.catalog_match.gst_rate != null ? ` · ${item.catalog_match.gst_rate}% GST` : ''}
                          </Typography>
                        )}
                        {autoReady && (
                          <Typography variant="caption" sx={{ color: '#2e7d32', display: 'block', fontSize: 11, fontWeight: 600 }}>
                            Will be added to your catalog automatically when you save
                          </Typography>
                        )}
                      </Box>
                      {onQuickAddMedicine && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          startIcon={<EditIcon fontSize="small" />}
                          onClick={() => onQuickAddMedicine(i, item)}
                          sx={{ py: 0.2, px: 1, fontSize: 11, textTransform: 'none', fontWeight: 700, bgcolor: '#fff' }}
                        >
                          Edit Med Details
                        </Button>
                      )}
                    </Box>
                  )}

                  <Autocomplete
                    size="small" options={medicines} value={med || null} fullWidth
                    onChange={(e, v) => {
                       // clear lowConfidence if they explicitly selected something; preserve scanned bill rate if present
                       setLine(i, {
                         medicine_id: v ? v.id : null,
                         buy_price: item.buy_price ? item.buy_price : (v ? String(v.buy_price) : ''),
                         candidates: [],
                         lowConfidence: false
                       });
                    }}
                    getOptionLabel={(o) => `${o.name} — ${o.company}`}
                    renderInput={(p) => (
                      <TextField
                        {...p}
                        label={canAddInline ? 'Match existing medicine (optional)' : 'Select medicine *'}
                        error={scannedNotice && !item.medicine_id && !autoReady}
                        helperText={
                          scannedNotice && !item.medicine_id && !autoReady
                            ? (canAddInline ? 'Select an existing medicine, or enter Company & Sell Price below to auto-add' : 'Please verify this field')
                            : ''
                        }
                      />
                    )}
                    sx={{ mb: 1 }}
                  />

                  {scannedNotice && item.candidates && item.candidates.length > 0 && !item.medicine_id && (
                    <Box sx={{ mb: 1.5, display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                      <Typography variant="caption" sx={{ color: 'warning.dark', fontWeight: 600 }}>Top suggestions:</Typography>
                      {item.candidates.map((c) => (
                        <Chip
                          key={c.id}
                          size="small"
                          variant="outlined"
                          color="primary"
                          label={`${c.name} (${c.company || 'Generic'})`}
                          onClick={() => setLine(i, {
                            medicine_id: c.id,
                            buy_price: item.buy_price ? item.buy_price : (c.buy_price ? String(c.buy_price) : ''),
                            candidates: [],
                            lowConfidence: false
                          })}
                          sx={{ fontSize: 11, cursor: 'pointer' }}
                        />
                      ))}
                    </Box>
                  )}

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
                    <TextField size="small" label="Batch # *" value={item.batch_number}
                      error={scannedNotice && !item.batch_number.trim()}
                      helperText={scannedNotice && !item.batch_number.trim() ? 'Please verify' : ''}
                      onChange={(e) => setLine(i, { batch_number: e.target.value })} placeholder="e.g. AB1234" />
                    <TextField size="small" label="Expiry *" type="date" value={item.expiry_date}
                      error={scannedNotice && (expiryInvalid || hasExpiryIssue)}
                      helperText={scannedNotice ? (expiryInvalid ? 'Please verify' : hasExpiryIssue ? 'Expiry date is in the past' : '') : ''}
                      InputLabelProps={{ shrink: true }}
                      onChange={(e) => setLine(i, { expiry_date: e.target.value })} />
                    <TextField size="small" label="Qty *" type="number" value={item.quantity}
                      error={scannedNotice && !(Number(item.quantity) > 0)}
                      helperText={scannedNotice && !(Number(item.quantity) > 0) ? 'Please verify' : ''}
                      inputProps={{ min: 1 }} onChange={(e) => setLine(i, { quantity: e.target.value })} />
                    <TextField size="small" label="Buy Price (₹) *" type="number" value={item.buy_price}
                      error={scannedNotice && !(Number(item.buy_price) >= 0 && item.buy_price !== '')}
                      helperText={scannedNotice && !(Number(item.buy_price) >= 0 && item.buy_price !== '') ? 'Please verify' : ''}
                      inputProps={{ min: 0, step: '0.01' }} onChange={(e) => setLine(i, { buy_price: e.target.value })} />
                    {canAddInline && (() => {
                      const companyMissing = !String(item.auto_company || '').trim();
                      const sellNum = Number(item.sell_price);
                      const buyNum = Number(item.buy_price) || 0;
                      const sellEmpty = item.sell_price === '' || item.sell_price == null;
                      const sellTooLow = !sellEmpty && sellNum > 0 && sellNum < buyNum;
                      const sellInvalid = sellEmpty || !(sellNum > 0) || sellTooLow;
                      return (
                        <>
                          <TextField
                            size="small"
                            label="Company / Brand *"
                            placeholder="e.g. Cipla, Sun Pharma"
                            value={item.auto_company || ''}
                            error={companyMissing}
                            helperText={companyMissing ? 'Required to auto-add on save' : ''}
                            onChange={(e) => setLine(i, { auto_company: e.target.value })}
                          />
                          <TextField
                            size="small"
                            label="Sell Price / MRP (₹) *"
                            type="number"
                            inputProps={{ min: 0.01, step: '0.01' }}
                            value={item.sell_price ?? ''}
                            error={sellInvalid}
                            helperText={sellTooLow ? `Must be ≥ Buy Price (₹${buyNum})` : (sellInvalid ? 'Required to auto-add on save' : '')}
                            onChange={(e) => setLine(i, { sell_price: e.target.value })}
                          />
                        </>
                      );
                    })()}
                  </Box>
                </Box>
              </Collapse>
            </Paper>
          );
        })}
        {filteredItems.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 4 }}>
            No items in this category.
          </Typography>
        )}
      </Box>
    </Box>
  );
}
