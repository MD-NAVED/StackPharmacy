import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  Box,
  TextField,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  Chip,
  Divider,
  Stack,
} from '@mui/material';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import KeyboardReturnRoundedIcon from '@mui/icons-material/KeyboardReturnRounded';
import {
  NavDashboardIcon,
  NavBillingIcon,
  NavKhataIcon,
  NavMedicineIcon,
  NavCompanyIcon,
  NavPurchaseIcon,
  NavScanIcon,
  NavAlertsIcon,
  NavReportsIcon,
  NavSettingsIcon,
  NavSubscriptionIcon,
} from './NavIcons';
import { api, getCachedData } from '../api';
import { fmt, fmtQty } from '../utils';

export default function CommandPalette({ open, onClose, role, alertCount = 0 }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [medicines, setMedicines] = useState(() => getCachedData('/api/medicines') || []);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    if (!medicines || medicines.length === 0) {
      api('/api/medicines')
        .then((res) => {
          if (Array.isArray(res)) setMedicines(res);
        })
        .catch(() => {});
    }
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  const staticItems = useMemo(() => {
    const actions = [
      {
        id: 'act-billing',
        group: 'Quick Actions',
        label: 'New Sale / Counter Billing',
        subtitle: 'Open fast FEFO POS & billing counter',
        to: '/billing',
        tag: 'POS',
        icon: <NavBillingIcon size={17} />,
        iconBg: '#E0F2FE',
        iconColor: '#0284C7',
      },
      {
        id: 'act-scan',
        group: 'Quick Actions',
        label: 'Scan Distributor Bill (AI Stock-In)',
        subtitle: 'Upload photo or PDF purchase bill',
        to: '/purchases?action=scan',
        tag: 'AI Scan',
        icon: <NavScanIcon size={17} />,
        iconBg: '#F0FDFA',
        iconColor: '#0D9488',
      },
      {
        id: 'act-alerts',
        group: 'Quick Actions',
        label: 'Expiry & Low Stock Alerts',
        subtitle: alertCount > 0 ? `${alertCount} active items need attention` : 'Check stock thresholds & expiry queue',
        to: '/alerts',
        tag: alertCount > 0 ? `${alertCount} Alerts` : 'Check',
        tagColor: alertCount > 0 ? 'error' : 'default',
        icon: <NavAlertsIcon size={17} />,
        iconBg: '#FFEDD5',
        iconColor: '#EA580C',
      },
      {
        id: 'act-khata',
        group: 'Quick Actions',
        label: 'Credit Book (Khata)',
        subtitle: 'View customer udhaar & record payments',
        to: '/khata',
        tag: 'Khata',
        icon: <NavKhataIcon size={17} />,
        iconBg: '#FEF3C7',
        iconColor: '#D97706',
      },
    ];

    const pages = [
      { id: 'pg-dash', group: 'Pages', label: 'Dashboard', subtitle: 'Daily sales chart & store KPIs', to: '/dashboard', icon: <NavDashboardIcon size={17} />, iconBg: '#CCFBF1', iconColor: '#00695C' },
      { id: 'pg-med', group: 'Pages', label: 'Medicines Catalog', subtitle: 'Browse strips, prices & stock levels', to: '/medicines', icon: <NavMedicineIcon size={17} />, iconBg: '#FFE4E6', iconColor: '#E11D48' },
      { id: 'pg-pur', group: 'Pages', label: 'Purchases (Stock In)', subtitle: 'Distributor bills & batch history', to: '/purchases', icon: <NavPurchaseIcon size={17} />, iconBg: '#EDE9FE', iconColor: '#7C3AED' },
      { id: 'pg-rep', group: 'Pages', label: 'Reports', subtitle: 'Sales, GST & margin summaries', to: '/reports', icon: <NavReportsIcon size={17} />, iconBg: '#CFFAFE', iconColor: '#0891B2' },
      ...(role === 'owner'
        ? [
            { id: 'pg-comp', group: 'Pages', label: 'Companies & Distributors', subtitle: 'Manage supplier directory', to: '/companies', icon: <NavCompanyIcon size={17} />, iconBg: '#E0E7FF', iconColor: '#4F46E5' },
            { id: 'pg-set', group: 'Pages', label: 'Settings', subtitle: 'Store name, GST & WhatsApp config', to: '/settings', icon: <NavSettingsIcon size={17} />, iconBg: '#F1F5F9', iconColor: '#475569' },
            { id: 'pg-sub', group: 'Pages', label: 'Subscription & Plan', subtitle: 'Manage plan and trial status', to: '/subscription', icon: <NavSubscriptionIcon size={17} />, iconBg: '#FEF9C3', iconColor: '#CA8A04' },
          ]
        : []),
    ];

    return [...actions, ...pages];
  }, [role, alertCount]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filteredStatic = staticItems.filter(
      (item) =>
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        (item.tag && item.tag.toLowerCase().includes(q))
    );

    const medMatches = (Array.isArray(medicines) ? medicines : [])
      .filter((m) =>
        !q
          ? m.stock > 0
          : `${m.name || ''} ${m.company || ''}`.toLowerCase().includes(q)
      )
      .slice(0, q ? 6 : 3)
      .map((m) => ({
        id: `med-${m.id}`,
        group: 'Medicines — Jump to Bill',
        label: m.name,
        subtitle: `${m.company || 'Generic'} · ${fmtQty(m.stock)} in stock`,
        to: '/billing',
        state: { prefillMedicineId: m.id },
        tag: fmt(m.sell_price),
        tagColor: m.stock > 0 ? 'primary' : 'default',
        icon: <NavMedicineIcon size={18} />,
      }));

    return [...filteredStatic, ...medMatches];
  }, [query, staticItems, medicines]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to, item.state ? { state: item.state } : undefined);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length === 0 ? 0 : (prev - 1 + results.length) % results.length));
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      executeItem(results[activeIndex]);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: '14px',
          overflow: 'hidden',
          border: '1px solid #CBD5E1',
          boxShadow: '0 24px 60px -20px rgba(15, 23, 42, 0.25)',
          mt: { xs: 2, sm: 6 },
          verticalAlign: 'top',
        },
      }}
    >
      <Box sx={{ p: 1.5, borderBottom: '1px solid #E2E8F0', bgcolor: '#FFFFFF' }}>
        <TextField
          inputRef={inputRef}
          fullWidth
          variant="standard"
          placeholder="Search medicines, pages, scan bill, khata..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          InputProps={{
            disableUnderline: true,
            startAdornment: (
              <InputAdornment position="start">
                <SearchRoundedIcon sx={{ color: 'primary.main', mr: 0.5 }} />
              </InputAdornment>
            ),
            endAdornment: (
              <InputAdornment position="end">
                <Chip
                  label="ESC"
                  size="small"
                  sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700, bgcolor: '#F1F5F9', color: '#64748B' }}
                />
              </InputAdornment>
            ),
            sx: { fontSize: '0.98rem', px: 0.5, py: 0.4 },
          }}
        />
      </Box>

      <List sx={{ maxHeight: 380, overflowY: 'auto', p: 1, bgcolor: '#F8FAFC' }}>
        {results.length === 0 ? (
          <Box sx={{ py: 5, textAlign: 'center', color: 'text.secondary' }}>
            <Typography variant="body2" fontWeight={600}>
              No matching pages or medicines found
            </Typography>
          </Box>
        ) : (
          results.map((item, idx) => {
            const showGroupHeader = idx === 0 || results[idx - 1].group !== item.group;
            const selected = idx === activeIndex;
            return (
              <Box key={item.id}>
                {showGroupHeader && (
                  <Typography
                    sx={{
                      px: 1.5,
                      pt: idx === 0 ? 0.5 : 1.25,
                      pb: 0.5,
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#64748B',
                    }}
                  >
                    {item.group}
                  </Typography>
                )}
                <ListItemButton
                  selected={selected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => executeItem(item)}
                  sx={{
                    borderRadius: '10px',
                    mb: 0.35,
                    py: 0.9,
                    bgcolor: selected ? '#FFFFFF' : 'transparent',
                    border: selected ? '1px solid #99F6E4' : '1px solid transparent',
                    boxShadow: selected ? '0 2px 8px rgba(15, 118, 110, 0.08)' : 'none',
                    '&.Mui-selected': {
                      bgcolor: '#FFFFFF',
                      '&:hover': { bgcolor: '#FFFFFF' },
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 40 }}>
                    <Box
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: '8px',
                        bgcolor: item.iconBg || '#FFE4E6',
                        color: item.iconColor || '#E11D48',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {item.icon}
                    </Box>
                  </ListItemIcon>
                  <ListItemText
                    primary={item.label}
                    secondary={item.subtitle}
                    primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}
                    secondaryTypographyProps={{ fontSize: '0.76rem', noWrap: true }}
                  />
                  {item.tag && (
                    <Chip
                      label={item.tag}
                      size="small"
                      color={item.tagColor || 'default'}
                      variant={item.tagColor ? 'filled' : 'outlined'}
                      sx={{ fontWeight: 700, fontSize: '0.72rem', ml: 1 }}
                    />
                  )}
                </ListItemButton>
              </Box>
            );
          })
        )}
      </List>

      <Divider />
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ px: 2, py: 1, bgcolor: '#FFFFFF', color: '#64748B', fontSize: '0.74rem' }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center">
          <span>↑↓ Navigate</span>
          <Stack direction="row" spacing={0.4} alignItems="center">
            <KeyboardReturnRoundedIcon sx={{ fontSize: 13 }} />
            <span>Open / Sell</span>
          </Stack>
        </Stack>
        <span>Ctrl+K or / anytime</span>
      </Stack>
    </Dialog>
  );
}
