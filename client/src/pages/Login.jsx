import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, TextField, Button, InputAdornment,
  Alert, IconButton,
} from '@mui/material';
import PersonIcon from '@mui/icons-material/Person';
import LockIcon from '@mui/icons-material/Lock';
import LoginIcon from '@mui/icons-material/Login';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import BrandMark, { BrandWordmark } from '../components/BrandMark';
import { api } from '../api';
import { useAuth } from '../auth';
import { BRAND_NAME, SUPPORT_WHATSAPP_LINK } from '../config/branding';

export default function Login() {
  const { user, login, impersonating } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const expired = new URLSearchParams(window.location.search).get('expired') === '1';

  if (impersonating) return null;
  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/api/auth/login', { method: 'POST', body: { username, password } });
      login(data.token, data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        background: 'linear-gradient(135deg, #00695c 0%, #004d40 60%, #00251a 100%)',
      }}
    >
      <Card sx={{ width: 400, maxWidth: '100%', p: 1 }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
            <BrandMark size={72} sx={{ mb: 1.5, filter: 'drop-shadow(0 8px 18px rgba(0, 77, 64, 0.28))' }} />
            <BrandWordmark variant="light" typographyProps={{ variant: 'h5' }} />
            <Typography variant="body2" color="text.secondary">Pharmacy Billing & Inventory</Typography>
          </Box>

          {expired && !error && (
            <Alert severity="info" sx={{ mb: 2 }}>Your session ended. Please sign in again.</Alert>
          )}
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          <form onSubmit={submit}>
            <TextField
              label="Username" fullWidth required autoFocus
              value={username} onChange={(e) => setUsername(e.target.value)}
              InputProps={{ startAdornment: (<InputAdornment position="start"><PersonIcon /></InputAdornment>) }}
              sx={{ mb: 2 }}
            />
            <TextField
              label="Password" type={showPassword ? 'text' : 'password'} fullWidth required
              value={password} onChange={(e) => setPassword(e.target.value)}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><LockIcon /></InputAdornment>),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{ mb: 3 }}
            />
            <Button type="submit" variant="contained" size="large" fullWidth startIcon={<LoginIcon />} disabled={busy}>
              {busy ? 'Signing in…' : 'Sign In'}
            </Button>
          </form>

          <Box sx={{ mt: 2.5, textAlign: 'center' }}>
            <Button
              size="small"
              variant="text"
              onClick={() => setShowHelp((v) => !v)}
              sx={{ textTransform: 'none', color: 'text.secondary', fontWeight: 600, mb: showHelp ? 1 : 0 }}
            >
              {showHelp ? 'Hide password help' : 'Forgot password?'}
            </Button>

            {showHelp && (
              <Alert severity="info" sx={{ textAlign: 'left', mb: 2, borderRadius: '10px' }}>
                <strong>Staff accounts:</strong> Ask your store owner to reset your password inside <b>Settings → Users</b>.
                <br />
                <strong>Store owners:</strong>{' '}
                <a href={SUPPORT_WHATSAPP_LINK} target="_blank" rel="noopener noreferrer" style={{ color: '#00695c', fontWeight: 700 }}>
                  Message WhatsApp Support
                </a>{' '}
                for verified account recovery.
              </Alert>
            )}

            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              New pharmacy? Register your own store —{' '}
            </Typography>
            <Button component="a" href="/signup" variant="text" size="small">
              Register New Store (Free Trial)
            </Button>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
