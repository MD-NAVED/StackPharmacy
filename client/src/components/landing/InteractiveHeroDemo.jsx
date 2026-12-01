import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Typography,
  Stack,
  Button,
  Chip,
  Paper,
  LinearProgress,
} from '@mui/material';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import CameraAltOutlinedIcon from '@mui/icons-material/CameraAltOutlined';
import AutoAwesomeOutlinedIcon from '@mui/icons-material/AutoAwesomeOutlined';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { HeroPhoneMockupSvg } from './LandingVisuals';

const SAMPLE_BILLS = [
  {
    id: 'apollo',
    distributor: 'Apollo Pharma Distributors',
    invoiceNo: 'INV-2026-402',
    date: 'Today · 10:14 AM',
    totalAmount: 'Rs 14,820',
    items: [
      {
        name: 'Dolo 650 Tablet',
        pack: '15s Strip',
        batch: 'DL26A8',
        expiry: '08/2027',
        qty: '40 + 2 Free',
        mrp: 'Rs 34.50',
        cost: 'Rs 25.10',
        margin: '27.2%',
        fefoRank: 'FEFO #1 (Use after old batch DL25K2)',
        status: 'In Stock',
      },
      {
        name: 'Azithral 500 Tablet',
        pack: '5s Strip',
        batch: 'AZ91C4',
        expiry: '11/2027',
        qty: '25 Strips',
        mrp: 'Rs 132.00',
        cost: 'Rs 96.40',
        margin: '27.0%',
        fefoRank: 'FEFO #1 (Newest batch queued)',
        status: 'Low Alert Cleared',
      },
      {
        name: 'Pan-D Capsule PR',
        pack: '15s Strip',
        batch: 'PD44M9',
        expiry: '02/2027',
        qty: '30 + 3 Free',
        mrp: 'Rs 210.00',
        cost: 'Rs 152.00',
        margin: '27.6%',
        fefoRank: 'FEFO Alert Window: 90d check',
        status: 'Ready for Billing',
      },
    ],
  },
  {
    id: 'cipla',
    distributor: 'Metro Medico Stockists',
    invoiceNo: 'INV-2026-889',
    date: 'Today · 12:40 PM',
    totalAmount: 'Rs 9,640',
    items: [
      {
        name: 'Augmentin 625 Duo',
        pack: '10s Strip',
        batch: 'AG77F1',
        expiry: '06/2027',
        qty: '20 Strips',
        mrp: 'Rs 201.70',
        cost: 'Rs 148.90',
        margin: '26.2%',
        fefoRank: 'FEFO #1 (Batch tracked)',
        status: 'GST 12% Auto-Tagged',
      },
      {
        name: 'Telma 40 Tablet',
        pack: '15s Strip',
        batch: 'TM18B2',
        expiry: '09/2027',
        qty: '35 Strips',
        mrp: 'Rs 222.00',
        cost: 'Rs 161.00',
        margin: '27.5%',
        fefoRank: 'FEFO #1 (Batch tracked)',
        status: 'In Stock',
      },
      {
        name: 'Montair LC Tablet',
        pack: '15s Strip',
        batch: 'ML09D7',
        expiry: '12/2027',
        qty: '20 + 2 Free',
        mrp: 'Rs 330.00',
        cost: 'Rs 238.50',
        margin: '27.7%',
        fefoRank: 'FEFO #1 (Batch tracked)',
        status: 'Scheme Free Qty Added',
      },
    ],
  },
];

const STAGES = [
  { id: 0, label: '1. Photo Bill', icon: CameraAltOutlinedIcon },
  { id: 1, label: '2. AI Extract', icon: AutoAwesomeOutlinedIcon },
  { id: 2, label: '3. Live Stock', icon: CheckCircleRoundedIcon },
];

export default function InteractiveHeroDemo() {
  // Default stage=2 + viewMode='svg' ensures initial SSR and first paint render HeroPhoneMockupSvg verbatim
  const [stage, setStage] = useState(2);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [billIndex, setBillIndex] = useState(0);
  const [selectedItemIdx, setSelectedItemIdx] = useState(0);
  const [scanProgress, setScanProgress] = useState(100);
  const timersRef = useRef([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const currentBill = SAMPLE_BILLS[billIndex];
  const activeItem = currentBill.items[selectedItemIdx] || currentBill.items[0];

  const handleSelectStage = (nextStage) => {
    clearTimers();
    setHasInteracted(true);
    setStage(nextStage);
    if (nextStage === 1) {
      setScanProgress(25);
      const t1 = setTimeout(() => setScanProgress(78), 320);
      const t2 = setTimeout(() => {
        setScanProgress(100);
        setStage(2);
      }, 950);
      timersRef.current.push(t1, t2);
    }
  };

  const runLiveScanSequence = () => {
    clearTimers();
    setHasInteracted(true);
    setSelectedItemIdx(0);
    setStage(0);
    setScanProgress(0);
    const t1 = setTimeout(() => {
      setStage(1);
      setScanProgress(35);
    }, 650);
    const t2 = setTimeout(() => setScanProgress(85), 1150);
    const t3 = setTimeout(() => {
      setScanProgress(100);
      setStage(2);
    }, 1750);
    timersRef.current.push(t1, t2, t3);
  };

  const handleBillSwitch = (idx) => {
    setHasInteracted(true);
    setBillIndex(idx);
    setSelectedItemIdx(0);
    if (stage === 0) {
      handleSelectStage(2);
    }
  };

  return (
    <Box
      sx={{
        mt: { xs: 4, md: 5 },
        maxWidth: 920,
        mx: 'auto',
      }}
    >
      {/* Interactive Stage Control Bar */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 1.25, sm: 1.5 },
          mb: 2,
          borderRadius: '14px',
          border: '1px solid #CBD5E1',
          bgcolor: '#FFFFFF',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.25,
          boxShadow: '0 8px 24px -12px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
          {STAGES.map((s) => {
            const Icon = s.icon;
            const active = stage === s.id;
            return (
              <Button
                key={s.id}
                size="small"
                onClick={() => handleSelectStage(s.id)}
                startIcon={<Icon sx={{ fontSize: '16px !important' }} />}
                sx={{
                  textTransform: 'none',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  borderRadius: '10px',
                  px: 1.4,
                  py: 0.65,
                  bgcolor: active ? '#ECFDF5' : '#F8FAFC',
                  color: active ? '#065F46' : '#475569',
                  border: active ? '1px solid #6EE7B7' : '1px solid #E2E8F0',
                  '&:hover': {
                    bgcolor: active ? '#D1FAE5' : '#F1F5F9',
                  },
                }}
              >
                {s.label}
              </Button>
            );
          })}
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Button
            size="small"
            variant="contained"
            onClick={runLiveScanSequence}
            startIcon={hasInteracted ? <ReplayRoundedIcon sx={{ fontSize: 16 }} /> : <PlayArrowRoundedIcon sx={{ fontSize: 17 }} />}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.8rem',
              borderRadius: '10px',
              bgcolor: '#0F766E',
              boxShadow: 'none',
              px: 1.6,
              py: 0.7,
              '&:hover': { bgcolor: '#0D9488', boxShadow: '0 4px 12px rgba(13,148,136,0.28)' },
            }}
          >
            {hasInteracted ? 'Replay Live Scan' : 'Try Interactive Scan'}
          </Button>
        </Stack>
      </Paper>

      {/* Visual Body: Initial SSR SVG before interaction, Live Interactive Simulator once clicked */}
      {!hasInteracted && stage === 2 ? (
        <Box sx={{ position: 'relative' }}>
          <HeroPhoneMockupSvg />
          <Stack
            direction="row"
            justifyContent="center"
            spacing={1}
            flexWrap="wrap"
            useFlexGap
            sx={{ mt: 1.5 }}
          >
            {SAMPLE_BILLS.map((b, idx) => (
              <Chip
                key={b.id}
                size="small"
                icon={<ReceiptLongOutlinedIcon sx={{ fontSize: 15 }} />}
                label={`Inspect Sample: ${b.invoiceNo}`}
                onClick={() => handleBillSwitch(idx)}
                sx={{
                  bgcolor: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  fontWeight: 600,
                  color: '#334155',
                  cursor: 'pointer',
                  '&:hover': { bgcolor: '#F0FDFA', borderColor: '#5EEAD4', color: '#0F766E' },
                }}
              />
            ))}
          </Stack>
        </Box>
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2, sm: 3 },
            borderRadius: '18px',
            border: '1px solid #CBD5E1',
            bgcolor: '#FFFFFF',
            textAlign: 'left',
            boxShadow: '0 20px 50px -24px rgba(15, 23, 42, 0.16)',
            animation: 'itemFadeSlide 0.28s ease-out both',
          }}
        >
          {/* Distributor Bill Selector Header */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1.5,
              pb: 2,
              mb: 2,
              borderBottom: '1px solid #E2E8F0',
            }}
          >
            <Box>
              <Typography sx={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F766E', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Interactive Walkthrough · Click Any Medicine Row
              </Typography>
              <Typography sx={{ fontWeight: 800, color: '#0F172A', fontSize: '1.05rem', mt: 0.25 }}>
                {currentBill.distributor} ({currentBill.invoiceNo})
              </Typography>
            </Box>

            <Stack direction="row" spacing={1}>
              {SAMPLE_BILLS.map((b, idx) => (
                <Chip
                  key={b.id}
                  label={b.invoiceNo}
                  size="small"
                  onClick={() => handleBillSwitch(idx)}
                  sx={{
                    fontWeight: 700,
                    bgcolor: billIndex === idx ? '#0F766E' : '#F1F5F9',
                    color: billIndex === idx ? '#FFFFFF' : '#475569',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </Stack>
          </Box>

          {stage === 0 && (
            <Box
              sx={{
                p: { xs: 2, sm: 3 },
                borderRadius: '14px',
                border: '1.5px dashed #94A3B8',
                bgcolor: '#FFFBEB',
                textAlign: 'center',
              }}
            >
              <Typography sx={{ fontWeight: 800, color: '#1E293B', fontSize: '0.95rem', mb: 1 }}>
                Paper Tax Invoice Captured ({currentBill.date})
              </Typography>
              <Typography sx={{ color: '#475569', fontSize: '0.84rem', mb: 2 }}>
                {currentBill.items.length} line items detected · GST Total {currentBill.totalAmount}
              </Typography>
              <Paper
                elevation={0}
                sx={{
                  maxWidth: 460,
                  mx: 'auto',
                  p: 1.75,
                  borderRadius: '10px',
                  border: '1px solid #FDE68A',
                  bgcolor: '#FFFFFF',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: '0.75rem',
                  color: '#334155',
                  textAlign: 'left',
                  mb: 2.25,
                }}
              >
                <div>TAX INVOICE · {currentBill.distributor}</div>
                <div>--------------------------------------------</div>
                {currentBill.items.map((item) => (
                  <div key={item.batch} style={{ marginTop: 4 }}>
                    {item.name} | B:{item.batch} | Exp:{item.expiry} | Q:{item.qty}
                  </div>
                ))}
              </Paper>
              <Button
                variant="contained"
                size="small"
                onClick={() => handleSelectStage(1)}
                startIcon={<AutoAwesomeOutlinedIcon />}
                sx={{
                  bgcolor: '#0F766E',
                  fontWeight: 700,
                  textTransform: 'none',
                  borderRadius: '10px',
                  boxShadow: 'none',
                }}
              >
                Extract With AI Scan Now
              </Button>
            </Box>
          )}

          {stage === 1 && (
            <Box
              sx={{
                p: { xs: 2.5, sm: 3.5 },
                borderRadius: '14px',
                bgcolor: '#0F172A',
                color: '#F8FAFC',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  height: '3px',
                  background: 'linear-gradient(90deg, transparent, #2DD4BF, transparent)',
                  boxShadow: '0 0 18px 3px rgba(45, 212, 191, 0.65)',
                  animation: 'scanBeam 1.2s ease-in-out infinite',
                }}
              />
              <Stack spacing={1.75}>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography sx={{ fontWeight: 700, color: '#5EEAD4', fontSize: '0.9rem' }}>
                    Reading Batch Numbers, Expiry Dates & Free Qty...
                  </Typography>
                  <Typography sx={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '0.88rem' }}>
                    {scanProgress}%
                  </Typography>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={scanProgress}
                  sx={{
                    height: 8,
                    borderRadius: 4,
                    bgcolor: 'rgba(255,255,255,0.12)',
                    '& .MuiLinearProgress-bar': { bgcolor: '#2DD4BF', borderRadius: 4 },
                  }}
                />
                <Typography sx={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                  Matching {currentBill.items.length} products against your store master catalog and FEFO expiry rules...
                </Typography>
              </Stack>
            </Box>
          )}

          {stage === 2 && (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1.15fr 0.85fr' },
                gap: 2,
              }}
            >
              <Stack spacing={1}>
                {currentBill.items.map((item, idx) => {
                  const isSelected = idx === selectedItemIdx;
                  return (
                    <Paper
                      key={item.batch}
                      elevation={0}
                      onClick={() => setSelectedItemIdx(idx)}
                      sx={{
                        p: 1.5,
                        borderRadius: '12px',
                        border: isSelected ? '1.5px solid #0F766E' : '1px solid #E2E8F0',
                        bgcolor: isSelected ? '#F0FDFA' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.16s ease',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 1,
                        '&:hover': {
                          borderColor: '#0D9488',
                          bgcolor: '#F8FAFC',
                        },
                      }}
                    >
                      <Box>
                        <Typography sx={{ fontWeight: 800, fontSize: '0.92rem', color: '#0F172A' }}>
                          {item.name}
                        </Typography>
                        <Typography sx={{ fontSize: '0.76rem', color: '#64748B' }}>
                          Batch {item.batch} · Exp {item.expiry} · Qty {item.qty}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={item.mrp}
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.74rem',
                          bgcolor: isSelected ? '#0F766E' : '#F1F5F9',
                          color: isSelected ? '#FFFFFF' : '#334155',
                        }}
                      />
                    </Paper>
                  );
                })}
              </Stack>

              {/* Live Batch Inspector Card */}
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '14px',
                  bgcolor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Box>
                  <Chip
                    size="small"
                    label={activeItem.status}
                    sx={{
                      mb: 1.25,
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      bgcolor: '#DCFCE7',
                      color: '#166534',
                    }}
                  />
                  <Typography sx={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A' }}>
                    {activeItem.name}
                  </Typography>
                  <Typography sx={{ fontSize: '0.78rem', color: '#64748B', mb: 1.5 }}>
                    {activeItem.pack} · Batch {activeItem.batch}
                  </Typography>

                  <Stack spacing={0.85} sx={{ fontSize: '0.82rem' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ color: '#64748B', fontSize: '0.82rem' }}>Purchase Cost</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.82rem' }}>{activeItem.cost}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ color: '#64748B', fontSize: '0.82rem' }}>Retail MRP</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#0F172A', fontSize: '0.82rem' }}>{activeItem.mrp}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ color: '#64748B', fontSize: '0.82rem' }}>Net Margin</Typography>
                      <Typography sx={{ fontWeight: 800, color: '#0F766E', fontSize: '0.82rem' }}>{activeItem.margin}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography sx={{ color: '#64748B', fontSize: '0.82rem' }}>Expiry Queue</Typography>
                      <Typography sx={{ fontWeight: 700, color: '#B45309', fontSize: '0.8rem' }}>{activeItem.expiry}</Typography>
                    </Box>
                  </Stack>
                </Box>

                <Box sx={{ mt: 1.75, pt: 1.25, borderTop: '1px dashed #CBD5E1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography sx={{ fontSize: '0.74rem', fontWeight: 600, color: '#475569' }}>
                    {activeItem.fefoRank}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => setHasInteracted(false)}
                    sx={{ textTransform: 'none', fontSize: '0.72rem', fontWeight: 700, p: 0, minWidth: 0, color: '#0F766E' }}
                  >
                    Phone View
                  </Button>
                </Box>
              </Paper>
            </Box>
          )}
        </Paper>
      )}
    </Box>
  );
}
