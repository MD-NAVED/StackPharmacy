import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Grid, Avatar, Paper, Button, Skeleton, Alert, Stack, Chip,
} from '@mui/material';
import IndianRupeeIcon from '@mui/icons-material/CurrencyRupee';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import { BarChart } from '@mui/x-charts/BarChart';
import { api, getCachedData } from '../api';
import { fmt, fmtQty } from '../utils';
import { useAuth } from '../auth';
import { tierAllows, userTier } from '../tiers';
import UpgradeDialog from '../components/UpgradeDialog';
import TrialBanner from '../components/TrialBanner';

function StatCard({ icon, title, value, color, link, linkLabel, onClick }) {
  const clickable = Boolean(link || onClick);
  return (
    <Card
      className={clickable ? 'interactive-card' : undefined}
      onClick={onClick}
      sx={{
        height: '100%',
        cursor: clickable ? 'pointer' : 'default',
      }}
    >
      <CardContent>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
          <Avatar variant="rounded" sx={{ bgcolor: color + '.main', mr: 1.5, width: 44, height: 44 }}>
            {icon}
          </Avatar>
          <Typography color="text.secondary" variant="body2" sx={{ fontWeight: 600 }}>{title}</Typography>
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: link ? 1 : 0 }}>{value}</Typography>
        {link && (
          <Button
            size="small"
            endIcon={<ArrowForwardIcon />}
            component={Link}
            to={link}
            onClick={(e) => e.stopPropagation()}
            sx={{ textTransform: 'none', px: 0 }}
          >
            {linkLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const [dash, setDash] = useState(() => getCachedData('/api/reports/dashboard'));
  const [alerts, setAlerts] = useState(() => getCachedData('/api/alerts'));
  const [error, setError] = useState('');
  const [waBusy, setWaBusy] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [upgrade, setUpgrade] = useState(null);
  const can = (f) => tierAllows(userTier(user), f);

  useEffect(() => {
    api('/api/reports/dashboard')
      .then(setDash)
      .catch((e) => {
        if (!dash) setError(e.message);
      });
    api('/api/alerts')
      .then(setAlerts)
      .catch(() => {});
  }, []);

  // Fetch today's ready-made summary from the server and hand it to WhatsApp
  // as a share link — the owner picks the chat (usually his own) and taps send.
  const sendWhatsApp = async () => {
    if (!can('whatsapp_summary')) { setUpgrade({ feature: 'whatsapp_summary', requiredTier: 'elite' }); return; }
    setWaBusy(true);
    try {
      const d = await api('/api/whatsapp/summary');
      window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(d.text), '_blank');
    } catch (e) {
      if (e.code === 'feature_locked') setUpgrade({ feature: e.feature, requiredTier: e.required_tier });
      else setError(e.message);
    }
    setWaBusy(false);
  };

  if (error && !dash) return <Alert severity="error">{error}</Alert>;
  if (!dash) {
    return (
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Skeleton variant="text" width={160} height={36} animation="wave" />
          <Skeleton variant="rounded" width={180} height={36} animation="wave" sx={{ borderRadius: 1 }} />
        </Box>
        <Grid container spacing={3} sx={{ mb: 3 }}>
          {[1, 2, 3, 4].map((i) => (
            <Grid item xs={12} sm={6} md={3} key={i}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Skeleton variant="circular" width={44} height={44} sx={{ mr: 1.5 }} animation="wave" />
                    <Skeleton variant="text" width="50%" height={20} animation="wave" />
                  </Box>
                  <Skeleton variant="text" width="70%" height={42} animation="wave" />
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Paper sx={{ p: 3, height: 380 }}>
              <Skeleton variant="text" width={180} height={28} sx={{ mb: 2 }} animation="wave" />
              <Skeleton variant="rounded" height={290} animation="wave" sx={{ borderRadius: 2 }} />
            </Paper>
          </Grid>
          <Grid item xs={12} md={5}>
            <Paper sx={{ p: 3, height: 380 }}>
              <Skeleton variant="text" width={160} height={28} sx={{ mb: 2 }} animation="wave" />
              {[1, 2, 3, 4, 5].map((i) => (
                <Box key={i} sx={{ display: 'flex', alignItems: 'center', py: 1.2 }}>
                  <Skeleton variant="circular" width={28} height={28} sx={{ mr: 1.5 }} animation="wave" />
                  <Box sx={{ flexGrow: 1 }}>
                    <Skeleton variant="text" width="60%" height={20} animation="wave" />
                    <Skeleton variant="text" width="40%" height={16} animation="wave" />
                  </Box>
                  <Skeleton variant="text" width={40} height={20} animation="wave" />
                </Box>
              ))}
            </Paper>
          </Grid>
        </Grid>
      </Box>
    );
  }

  const days = dash.last7.map((d) => new Date(d.day + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' }));
  const revenues = dash.last7.map((d) => Math.round(d.revenue));
  const weekTotal = revenues.reduce((s, r) => s + r, 0);
  const peakIdx = revenues.length > 0 ? revenues.indexOf(Math.max(...revenues)) : -1;
  const totalAlertCount = (dash.alerts?.low || 0) + (dash.alerts?.expiring || 0);

  return (
    <Box>
      <TrialBanner />
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
        <Typography variant="h5">Dashboard</Typography>
        <Button
          variant="contained"
          disableElevation
          startIcon={<WhatsAppIcon />}
          onClick={sendWhatsApp}
          disabled={waBusy}
          sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#25D366', '&:hover': { bgcolor: '#1eb85a' } }}
        >
          {waBusy ? 'Preparing…' : 'WhatsApp Summary'}
        </Button>
      </Box>

      {/* Quick Actions Launcher Strip */}
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
        <Button
          variant="contained"
          size="small"
          startIcon={<PointOfSaleIcon />}
          onClick={() => navigate('/billing')}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 1.75, py: 0.85 }}
        >
          + New Sale (POS)
        </Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<CameraAltOutlinedIcon />}
          onClick={() => navigate('/purchases?action=scan')}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, bgcolor: '#fff' }}
        >
          Scan Distributor Bill
        </Button>
        <Button
          variant="outlined"
          size="small"
          startIcon={<MenuBookIcon />}
          onClick={() => navigate('/khata')}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, bgcolor: '#fff' }}
        >
          Khata Book
        </Button>
        <Button
          variant="outlined"
          size="small"
          color={totalAlertCount > 0 ? 'warning' : 'primary'}
          startIcon={<NotificationsActiveIcon />}
          onClick={() => navigate('/alerts')}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, bgcolor: '#fff' }}
        >
          Alerts ({fmtQty(totalAlertCount)})
        </Button>
      </Stack>

      {/* Today's Cash / UPI / Card Split Summary */}
      {Array.isArray(dash.todayPaymentSplit) && dash.todayPaymentSplit.length > 0 && (
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mb: 2.5 }}>
          <Typography variant="caption" color="text.secondary" fontWeight={700}>
            Today's Collection:
          </Typography>
          {dash.todayPaymentSplit.map((pm) => (
            <Chip
              key={pm.payment_mode}
              size="small"
              label={`${String(pm.payment_mode).toUpperCase()}: ${fmt(pm.total)} (${pm.bills})`}
              sx={{ bgcolor: '#ffffff', border: '1px solid #cbd5e1', fontWeight: 700, fontSize: '0.74rem' }}
            />
          ))}
        </Stack>
      )}

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<IndianRupeeIcon />}
            title="Today's Sales"
            value={fmt(dash.today.revenue)}
            color="primary"
            link="/reports"
            linkLabel="Open reports"
            onClick={() => navigate('/reports')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<TrendingUpIcon />}
            title="Today's Profit"
            value={fmt(dash.todayProfit)}
            color="success"
            link="/reports"
            linkLabel="View margin"
            onClick={() => navigate('/reports')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<WarningAmberIcon />}
            title="Low Stock Items"
            value={fmtQty(dash.alerts.low)}
            color="warning"
            link="/alerts"
            linkLabel="View alerts"
            onClick={() => navigate('/alerts')}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            icon={<EventBusyIcon />}
            title="Expiring ≤ 90 Days"
            value={fmtQty(dash.alerts.expiring)}
            color="error"
            link="/alerts"
            linkLabel="View alerts"
            onClick={() => navigate('/alerts')}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={7}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
              <Typography variant="h6">Sales — Last 7 Days</Typography>
              {dash.last7.length > 0 && (
                <Stack direction="row" spacing={1}>
                  <Chip size="small" label={`7d: ${fmt(weekTotal)}`} color="primary" variant="outlined" sx={{ fontWeight: 700 }} />
                  {peakIdx >= 0 && revenues[peakIdx] > 0 && (
                    <Chip size="small" label={`Peak: ${days[peakIdx]} (${fmt(revenues[peakIdx])})`} sx={{ fontWeight: 700, bgcolor: '#f0fdfa', color: 'primary.dark' }} />
                  )}
                </Stack>
              )}
            </Box>
            {dash.last7.length > 0 ? (
              <BarChart
                xAxis={[{ scaleType: 'band', data: days }]}
                series={[{ data: revenues, label: 'Revenue (₹)' }]}
                height={300}
                margin={{ left: 60 }}
              />
            ) : (
              <Typography color="text.secondary" sx={{ py: 8, textAlign: 'center' }}>No sales yet — create your first bill!</Typography>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={5}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>Top Sellers (7 days)</Typography>
            {dash.topSellers.length === 0 && <Typography color="text.secondary">No sales yet.</Typography>}
            {dash.topSellers.map((t, i) => (
              <Box key={i} sx={{ display: 'flex', alignItems: 'center', py: 1.2, borderBottom: i < dash.topSellers.length - 1 ? '1px solid #f0f0f0' : 'none' }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 28, height: 28, fontSize: 13, mr: 1.5 }}>{i + 1}</Avatar>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography noWrap sx={{ fontSize: 14, fontWeight: 600 }}>{t.name}</Typography>
                  <Typography variant="caption" color="text.secondary">{t.company}</Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{fmtQty(t.qty)} units</Typography>
                  <Typography variant="caption" color="text.secondary">{fmt(t.revenue)}</Typography>
                </Box>
              </Box>
            ))}

            {alerts && (alerts.low.length > 0 || alerts.expiring.length > 0) && (
              <Box sx={{ mt: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                  <Typography variant="h6">⚠️ Needs Attention</Typography>
                  <Button size="small" component={Link} to="/alerts" sx={{ textTransform: 'none', fontWeight: 700 }}>
                    Open All
                  </Button>
                </Box>
                <Stack spacing={0.75}>
                  {alerts.low.slice(0, 3).map((l) => (
                    <Paper
                      key={'l' + l.id}
                      elevation={0}
                      onClick={() => navigate('/alerts')}
                      sx={{
                        p: 1,
                        borderRadius: '10px',
                        bgcolor: '#fffbeb',
                        border: '1px solid #fde68a',
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#fef3c7' },
                      }}
                    >
                      <Typography variant="body2" color="warning.dark" fontWeight={600}>
                        Low stock: {l.name} — {l.company} ({fmtQty(l.stock)} left)
                      </Typography>
                    </Paper>
                  ))}
                  {alerts.expiring.slice(0, 3).map((e) => (
                    <Paper
                      key={'e' + e.id}
                      elevation={0}
                      onClick={() => navigate('/alerts')}
                      sx={{
                        p: 1,
                        borderRadius: '10px',
                        bgcolor: '#fef2f2',
                        border: '1px solid #fecaca',
                        cursor: 'pointer',
                        '&:hover': { bgcolor: '#fee2e2' },
                      }}
                    >
                      <Typography variant="body2" color="error.dark" fontWeight={600}>
                        {e.days_left < 0 ? 'EXPIRED' : 'Expiring'}: {e.name} batch {e.batch_number} ({e.days_left < 0 ? fmtQty(e.quantity) + ' units dead stock' : e.days_left + ' days'})
                      </Typography>
                    </Paper>
                  ))}
                </Stack>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
      <UpgradeDialog open={!!upgrade} onClose={() => setUpgrade(null)} feature={upgrade?.feature} requiredTier={upgrade?.requiredTier} />
    </Box>
  );
}
