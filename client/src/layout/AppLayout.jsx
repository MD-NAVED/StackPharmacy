import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, IconButton, Box, Chip, Badge, Drawer, Divider,
  List, ListItemButton, ListItemIcon, ListItemText, Tooltip, Avatar, Button, Popover, Paper, Stack,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import BrandMark, { BrandWordmark } from '../components/BrandMark';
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
} from '../components/NavIcons';
import { api } from '../api';
import { useAuth } from '../auth';
import { getTrialDaysRemaining } from '../tiers';
import { BRAND_NAME } from '../config/branding';
import { fmtQty } from '../utils';
import CommandPalette from '../components/CommandPalette';

const DRAWER_WIDTH = 248;

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [alertsData, setAlertsData] = useState(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [bellAnchor, setBellAnchor] = useState(null);
  const trialDaysLeft = getTrialDaysRemaining(user);
  const alertCount = (alertsData?.counts?.low || 0) + (alertsData?.counts?.expiring || 0);

  useEffect(() => {
    setBellAnchor(null);
    api('/api/settings').then((s) => setStoreName(s.store_name)).catch(() => {});
    api('/api/alerts').then(setAlertsData).catch(() => {});
  }, [location.pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return undefined;
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = e.target?.tagName?.toLowerCase();
        const isEditable = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;
        if (!isEditable) {
          e.preventDefault();
          setCmdOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const nav = [
    { group: 'Counter', label: 'Dashboard', icon: <NavDashboardIcon size={18} />, iconBg: '#CCFBF1', iconColor: '#00695C', to: '/dashboard' },
    { group: 'Counter', label: 'Billing (New Sale)', icon: <NavBillingIcon size={18} />, iconBg: '#E0F2FE', iconColor: '#0284C7', to: '/billing' },
    { group: 'Counter', label: 'Credit Book (Khata)', icon: <NavKhataIcon size={18} />, iconBg: '#FEF3C7', iconColor: '#D97706', to: '/khata' },
    { group: 'Inventory', label: 'Medicines', icon: <NavMedicineIcon size={18} />, iconBg: '#FFE4E6', iconColor: '#E11D48', to: '/medicines' },
    ...(user.role === 'owner' ? [{ group: 'Inventory', label: 'Companies', icon: <NavCompanyIcon size={18} />, iconBg: '#E0E7FF', iconColor: '#4F46E5', to: '/companies' }] : []),
    { group: 'Inventory', label: 'Purchases (Stock In)', icon: <NavPurchaseIcon size={18} />, iconBg: '#EDE9FE', iconColor: '#7C3AED', to: '/purchases' },
    { group: 'Inventory', label: 'Alerts', icon: <NavAlertsIcon size={18} />, iconBg: '#FFEDD5', iconColor: '#EA580C', to: '/alerts', badge: alertCount },
    { group: 'Store', label: 'Reports', icon: <NavReportsIcon size={18} />, iconBg: '#CFFAFE', iconColor: '#0891B2', to: '/reports' },
    ...(user.role === 'owner' ? [{ group: 'Store', label: 'Settings', icon: <NavSettingsIcon size={18} />, iconBg: '#F1F5F9', iconColor: '#475569', to: '/settings' }] : []),
    ...(user.role === 'owner' ? [{ group: 'Store', label: 'Subscription', icon: <NavSubscriptionIcon size={18} />, iconBg: '#FEF9C3', iconColor: '#CA8A04', to: '/subscription' }] : []),
  ];

  const doLogout = async () => {
    try { await api('/api/auth/logout', { method: 'POST' }); } catch { /* ignore */ }
    logout();
    navigate('/login');
  };

  const drawer = (
    <Box>
      <Toolbar sx={{ px: 2 }}>
        <BrandMark size={34} sx={{ mr: 1.25 }} />
        <Box>
          <BrandWordmark variant="light" sx={{ fontSize: '1.05rem', letterSpacing: '-0.01em', lineHeight: 1.1 }} />
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 500 }}>Pharmacy Manager</Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1.5, py: 1.25 }}>
        {nav.map((item, idx) => {
          const active = location.pathname === item.to;
          const showGroup = idx === 0 || nav[idx - 1].group !== item.group;
          return (
            <Box key={item.to}>
              {showGroup && (
                <Typography
                  sx={{
                    px: 1,
                    pt: idx === 0 ? 0.25 : 1.5,
                    pb: 0.6,
                    fontSize: '0.67rem',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#94a3b8',
                  }}
                >
                  {item.group}
                </Typography>
              )}
              <ListItemButton
                onClick={() => { navigate(item.to); setMobileOpen(false); }}
                selected={active}
                sx={{
                  borderRadius: '10px',
                  mb: 0.45,
                  py: 0.75,
                  px: 1,
                  color: '#334155',
                  transition: 'all 160ms ease',
                  '&:hover': {
                    bgcolor: '#f0fdfa',
                    color: '#00695c',
                    '& .nav-icon-box': {
                      transform: 'scale(1.06)',
                    },
                  },
                  '&.Mui-selected': {
                    background: 'linear-gradient(135deg, #00695c 0%, #0d9488 100%)',
                    color: '#fff',
                    boxShadow: '0 4px 14px -4px rgba(0, 105, 92, 0.36)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #005b4f 0%, #0b8277 100%)',
                    },
                    '& .nav-icon-box': {
                      bgcolor: 'rgba(255, 255, 255, 0.22)',
                      color: '#fff',
                      transform: 'none',
                    },
                  },
                }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Box
                    className="nav-icon-box"
                    sx={{
                      width: 30,
                      height: 30,
                      borderRadius: '8px',
                      bgcolor: active ? 'rgba(255, 255, 255, 0.22)' : item.iconBg,
                      color: active ? '#fff' : item.iconColor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 160ms ease',
                    }}
                  >
                    {item.badge
                      ? <Badge badgeContent={item.badge} color="error" max={99}><NavAlertsIcon size={18} /></Badge>
                      : item.icon}
                  </Box>
                </ListItemIcon>
                <ListItemText
                  primary={item.label}
                  primaryTypographyProps={{
                    fontSize: '0.86rem',
                    fontWeight: active ? 700 : 600,
                    letterSpacing: '-0.01em',
                  }}
                />
              </ListItemButton>
            </Box>
          );
        })}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="fixed"
        color="inherit"
        sx={{
          width: '100%',
          left: 0,
          zIndex: (t) => t.zIndex.drawer + 1,
          borderBottom: '1px solid #e0e6e4',
          bgcolor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(10px)',
        }}
      >
        <Toolbar>
          <IconButton edge="start" sx={{ mr: 1, display: { sm: 'none' } }} onClick={() => setMobileOpen(!mobileOpen)}>
            <MenuIcon />
          </IconButton>
          <BrandMark size={30} sx={{ display: { xs: 'none', sm: 'block' }, mr: 1.25 }} />
          <Typography variant="h6" sx={{ flex: '1 1 0', minWidth: 0, mr: 1, fontSize: { xs: 16, sm: 20 }, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {storeName || <BrandWordmark variant="light" typographyProps={{ component: 'span' }} sx={{ fontSize: { xs: 16, sm: 20 } }} />}
          </Typography>
          <Button
            variant="outlined"
            size="small"
            onClick={() => setCmdOpen(true)}
            startIcon={<SearchRoundedIcon sx={{ fontSize: 18 }} />}
            sx={{
              display: { xs: 'none', md: 'inline-flex' },
              mr: 1.5,
              borderRadius: '10px',
              borderColor: '#cbd5e1',
              color: 'text.secondary',
              bgcolor: '#f8fafc',
              textTransform: 'none',
              px: 1.5,
              fontWeight: 600,
              '&:hover': { borderColor: 'primary.main', bgcolor: '#f0fdfa', color: 'primary.main' },
            }}
          >
            Quick Search
            <Chip label="Ctrl+K" size="small" sx={{ ml: 1, height: 19, fontSize: '0.68rem', fontWeight: 700, bgcolor: '#fff', border: '1px solid #e2e8f0' }} />
          </Button>
          <Tooltip title="Quick Search (Ctrl+K or /)">
            <IconButton onClick={() => setCmdOpen(true)} sx={{ display: { xs: 'inline-flex', md: 'none' }, mr: 0.5, color: 'text.secondary' }}>
              <SearchRoundedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Low Stock & Expiry Alerts">
            <IconButton
              onClick={(e) => setBellAnchor(bellAnchor ? null : e.currentTarget)}
              sx={{ mr: 1, color: alertCount > 0 ? 'warning.dark' : 'text.secondary' }}
            >
              <Badge badgeContent={alertCount} color="error" max={99}>
                <NavAlertsIcon size={20} />
              </Badge>
            </IconButton>
          </Tooltip>
          {trialDaysLeft !== null && (
            <Chip
              size="small"
              color={trialDaysLeft >= 7 ? 'success' : trialDaysLeft >= 3 ? 'warning' : 'error'}
              label={`🎁 Trial: ${trialDaysLeft}d left`}
              component={Link}
              to="/subscription"
              clickable
              sx={{
                mr: 1.5,
                fontWeight: 700,
                ...(trialDaysLeft < 3 ? { animation: 'trialPulse 2s infinite ease-in-out' } : {}),
              }}
            />
          )}
          <Chip
            size="small"
            color={user.role === 'owner' ? 'primary' : 'default'}
            variant={user.role === 'owner' ? 'filled' : 'outlined'}
            label={user.role === 'owner' ? 'Owner' : 'Staff'}
            sx={{ mr: 1.5, display: { xs: 'none', md: 'inline-flex' } }}
          />
          <Tooltip title={user.name}>
            <Avatar sx={{ display: { xs: 'none', sm: 'flex' }, width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14, mr: 1 }}>
              {user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
            </Avatar>
          </Tooltip>
          <Tooltip title="Logout">
            <IconButton onClick={doLogout} color="error"><LogoutIcon /></IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', sm: 'none' }, '& .MuiDrawer-paper': { width: DRAWER_WIDTH } }}
      >
        {drawer}
      </Drawer>
      <Drawer
        variant="permanent"
        sx={{ display: { xs: 'none', sm: 'block' }, width: DRAWER_WIDTH, flexShrink: 0, '& .MuiDrawer-paper': { width: DRAWER_WIDTH, borderRight: '1px solid #e0e6e4' } }}
      >
        {drawer}
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, md: 3 }, pb: { xs: 10, sm: 3 }, minWidth: 0, width: { sm: `calc(100% - ${DRAWER_WIDTH}px)` } }}>
        <Toolbar />
        <Box key={location.pathname} className="page-transition">
          <Outlet />
        </Box>
      </Box>

      {/* Mobile Sticky Quick Navigation Bar */}
      <Paper
        elevation={0}
        sx={{
          display: { xs: 'flex', sm: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          height: 58,
          zIndex: (t) => t.zIndex.drawer + 2,
          borderTop: '1px solid #cbd5e1',
          bgcolor: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(10px)',
          justifyContent: 'space-around',
          alignItems: 'center',
          px: 0.5,
        }}
      >
        {[
          { label: 'Home', to: '/dashboard', icon: <NavDashboardIcon size={20} /> },
          { label: 'Bill', to: '/billing', icon: <NavBillingIcon size={20} /> },
          { label: 'Scan', to: '/purchases?action=scan', matchPath: '/purchases', icon: <NavScanIcon size={20} /> },
          { label: 'Stock', to: '/medicines', icon: <NavMedicineIcon size={20} /> },
          {
            label: 'Alerts',
            to: '/alerts',
            icon: (
              <Badge badgeContent={alertCount} color="error" max={99}>
                <NavAlertsIcon size={20} />
              </Badge>
            ),
          },
        ].map((item) => {
          const active = location.pathname === (item.matchPath || item.to);
          return (
            <Button
              key={item.to}
              onClick={() => navigate(item.to)}
              sx={{
                flex: 1,
                minWidth: 0,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: 0.25,
                py: 0.5,
                textTransform: 'none',
                borderRadius: 0,
                color: active ? 'primary.main' : 'text.secondary',
                fontWeight: active ? 800 : 600,
              }}
            >
              {item.icon}
              <Typography sx={{ fontSize: '0.67rem', fontWeight: 'inherit', lineHeight: 1 }}>
                {item.label}
              </Typography>
            </Button>
          );
        })}
      </Paper>

      {/* Interactive Alerts Bell Popover */}
      <Popover
        open={Boolean(bellAnchor)}
        anchorEl={bellAnchor}
        onClose={() => setBellAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        PaperProps={{
          sx: {
            width: 340,
            maxWidth: 'calc(100vw - 24px)',
            mt: 1,
            borderRadius: '14px',
            border: '1px solid #cbd5e1',
            boxShadow: '0 18px 40px -16px rgba(15, 23, 42, 0.22)',
          },
        }}
      >
        <Box sx={{ p: 2, borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            <Typography fontWeight={800} fontSize="0.95rem">Store Alerts</Typography>
            <Typography variant="caption" color="text.secondary">
              {alertCount > 0 ? `${alertCount} urgent items need review` : 'All stock and expiry levels look healthy'}
            </Typography>
          </Box>
          <Button
            size="small"
            endIcon={<ArrowForwardIcon sx={{ fontSize: 15 }} />}
            onClick={() => {
              setBellAnchor(null);
              navigate('/alerts');
            }}
            sx={{ textTransform: 'none', fontWeight: 700 }}
          >
            Open All
          </Button>
        </Box>
        <Box sx={{ maxHeight: 300, overflowY: 'auto', p: 1.25 }}>
          {alertCount === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ p: 2, textAlign: 'center' }}>
              Zero low-stock or near-expiry alerts right now.
            </Typography>
          ) : (
            <Stack spacing={0.75}>
              {(alertsData?.expiring || []).slice(0, 4).map((e) => (
                <Paper
                  key={`pop-exp-${e.id}`}
                  elevation={0}
                  onClick={() => {
                    setBellAnchor(null);
                    navigate('/alerts');
                  }}
                  sx={{
                    p: 1.25,
                    borderRadius: '10px',
                    bgcolor: '#fef2f2',
                    border: '1px solid #fecaca',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: '#fee2e2' },
                  }}
                >
                  <Typography fontSize="0.82rem" fontWeight={700} color="error.dark">
                    {e.days_left < 0 ? 'EXPIRED' : 'Expiring soon'}: {e.name}
                  </Typography>
                  <Typography fontSize="0.74rem" color="text.secondary">
                    Batch {e.batch_number} · {e.days_left < 0 ? `${fmtQty(e.quantity)} dead units` : `${e.days_left} days left`}
                  </Typography>
                </Paper>
              ))}
              {(alertsData?.low || []).slice(0, 4).map((l) => (
                <Paper
                  key={`pop-low-${l.id}`}
                  elevation={0}
                  onClick={() => {
                    setBellAnchor(null);
                    navigate('/alerts');
                  }}
                  sx={{
                    p: 1.25,
                    borderRadius: '10px',
                    bgcolor: '#fffbeb',
                    border: '1px solid #fde68a',
                    cursor: 'pointer',
                    '&:hover': { bgcolor: '#fef3c7' },
                  }}
                >
                  <Typography fontSize="0.82rem" fontWeight={700} color="warning.dark">
                    Low Stock: {l.name}
                  </Typography>
                  <Typography fontSize="0.74rem" color="text.secondary">
                    {l.company} · Only {fmtQty(l.stock)} left
                  </Typography>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>
      </Popover>

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        role={user.role}
        alertCount={alertCount}
      />
    </Box>
  );
}
