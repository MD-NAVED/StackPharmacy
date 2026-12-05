import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Slider,
  Stack,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import { PRICING_COPY } from '../../pages/landingCopy';

const FAQ_ITEMS = [
  {
    q: 'Does my staff need computer training to use StackPharmacy?',
    a: 'No. If your team can take a photo on WhatsApp and search a medicine name, they can scan stockist bills and generate customer invoices on day one.',
  },
  {
    q: 'What if distributor paper bills have different table formats?',
    a: 'You can photograph or upload any PDF/paper bill and review or adjust any quantity, batch, or free scheme before clicking Confirm & Add Stock.',
  },
  {
    q: 'How does FEFO prevent expired strip losses?',
    a: 'Every purchase batch keeps its expiry date. At billing time, StackPharmacy surfaces earliest-expiring stock first and flags items 60 days before expiry.',
  },
  {
    q: 'What happens after the 14-day free trial?',
    a: `${PRICING_COPY.freeTrial}. No card or UPI mandate required to start — ${PRICING_COPY.monthlyRate.toLowerCase()} if your store decides to continue. ${PRICING_COPY.guarantee}`,
  },
];

export default function SavingsCalculator() {
  const [billsPerWeek, setBillsPerWeek] = useState(18);
  const [monthlyExpiryLoss, setMonthlyExpiryLoss] = useState(3500);
  const [expandedFaq, setExpandedFaq] = useState(0);

  // Honest, explicit assumptions:
  // ~16 mins saved per multi-line distributor bill (18 min manual entry vs ~2 min photo review)
  const weeklyHoursSaved = Math.round(((billsPerWeek * 16) / 60) * 10) / 10;
  const monthlyHoursSaved = Math.round(weeklyHoursSaved * 4.3);
  // Conservative 40% reduction on near-expiry waste via 60-day alerts + FEFO billing
  const estimatedWasteProtected = Math.round(monthlyExpiryLoss * 0.4);

  return (
    <Box
      component="section"
      aria-labelledby="calculator-heading"
      sx={{
        py: { xs: 7, md: 9 },
        px: { xs: 2, sm: 3 },
        bgcolor: '#F8FAFC',
        borderTop: '1px solid #E2E8F0',
        borderBottom: '1px solid #E2E8F0',
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1.15fr 0.85fr' },
            gap: { xs: 4, md: 5 },
            alignItems: 'start',
          }}
        >
          {/* Left: Interactive Pharmacy Time & Expiry Calculator */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 4 },
              borderRadius: '18px',
              border: '1px solid #CBD5E1',
              bgcolor: '#FFFFFF',
              boxShadow: '0 12px 32px -18px rgba(15, 23, 42, 0.12)',
            }}
          >
            <Typography
              sx={{
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#0F766E',
                mb: 1,
              }}
            >
              Interactive Store Estimator
            </Typography>
            <Typography
              id="calculator-heading"
              variant="h2"
              sx={{
                fontSize: { xs: '1.45rem', md: '1.85rem' },
                fontWeight: 800,
                letterSpacing: '-0.02em',
                color: '#0F172A',
                mb: 1,
              }}
            >
              Calculate your weekly stock-entry time saved
            </Typography>
            <Typography sx={{ color: '#475569', fontSize: '0.92rem', mb: 3 }}>
              Move the sliders to match your medical store volume.
            </Typography>

            {/* Slider 1: Bills per week */}
            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography sx={{ fontWeight: 700, color: '#1E293B', fontSize: '0.9rem' }}>
                  Distributor bills per week
                </Typography>
                <Chip
                  label={`${billsPerWeek} bills / wk`}
                  size="small"
                  sx={{ fontWeight: 800, bgcolor: '#F0FDFA', color: '#0F766E', border: '1px solid #99F6E4' }}
                />
              </Box>
              <Slider
                value={billsPerWeek}
                min={5}
                max={60}
                step={1}
                aria-label="Distributor bills per week"
                onChange={(_, val) => setBillsPerWeek(Number(val))}
                sx={{ color: '#0F766E' }}
              />
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                {[
                  { label: 'Single Counter (10)', val: 10 },
                  { label: 'Busy Chemist (25)', val: 25 },
                  { label: 'High Volume (45)', val: 45 },
                ].map((preset) => (
                  <Chip
                    key={preset.val}
                    label={preset.label}
                    size="small"
                    onClick={() => setBillsPerWeek(preset.val)}
                    sx={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      bgcolor: billsPerWeek === preset.val ? '#0F766E' : '#F1F5F9',
                      color: billsPerWeek === preset.val ? '#FFFFFF' : '#475569',
                    }}
                  />
                ))}
              </Stack>
            </Box>

            {/* Slider 2: Monthly expiry waste */}
            <Box sx={{ mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                <Typography sx={{ fontWeight: 700, color: '#1E293B', fontSize: '0.9rem' }}>
                  Current near-expiry write-off per month
                </Typography>
                <Chip
                  label={`Rs ${monthlyExpiryLoss.toLocaleString('en-IN')} / mo`}
                  size="small"
                  sx={{ fontWeight: 800, bgcolor: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' }}
                />
              </Box>
              <Slider
                value={monthlyExpiryLoss}
                min={500}
                max={15000}
                step={500}
                aria-label="Current monthly expiry loss"
                onChange={(_, val) => setMonthlyExpiryLoss(Number(val))}
                sx={{ color: '#0F766E' }}
              />
            </Box>

            {/* Live Result Summary Cards */}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                gap: 2,
              }}
            >
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '14px',
                  bgcolor: '#F0FDFA',
                  border: '1px solid #99F6E4',
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                  <AccessTimeRoundedIcon sx={{ fontSize: 18, color: '#0F766E' }} />
                  <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#0F766E' }}>
                    Time Reclaimed
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: '1.65rem', fontWeight: 800, color: '#042F2E', letterSpacing: '-0.02em' }}>
                  {weeklyHoursSaved} hrs / wk
                </Typography>
                <Typography sx={{ fontSize: '0.76rem', color: '#334155', mt: 0.25 }}>
                  ~{monthlyHoursSaved} hours/month saved vs manual typing (16 min/bill avg)
                </Typography>
              </Paper>

              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: '14px',
                  bgcolor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                }}
              >
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                  <SavingsOutlinedIcon sx={{ fontSize: 18, color: '#0F172A' }} />
                  <Typography sx={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                    Expiry Loss Guard (Est.)
                  </Typography>
                </Stack>
                <Typography sx={{ fontSize: '1.65rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
                  Rs {estimatedWasteProtected.toLocaleString('en-IN')} / mo
                </Typography>
                <Typography sx={{ fontSize: '0.76rem', color: '#64748B', mt: 0.25 }}>
                  Illustrative 40% reduction via 60-day alerts & FEFO queue
                </Typography>
              </Paper>
            </Box>
          </Paper>

          {/* Right: Interactive FAQ Accordion */}
          <Box>
            <Typography
              sx={{
                fontSize: '0.76rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#0F766E',
                mb: 1,
              }}
            >
              Common Store Questions
            </Typography>
            <Typography
              variant="h3"
              sx={{
                fontSize: { xs: '1.35rem', md: '1.6rem' },
                fontWeight: 800,
                color: '#0F172A',
                mb: 2.5,
              }}
            >
              Quick answers before you start
            </Typography>

            <Stack spacing={1.25}>
              {FAQ_ITEMS.map((item, idx) => (
                <Accordion
                  key={item.q}
                  expanded={expandedFaq === idx}
                  onChange={() => setExpandedFaq(expandedFaq === idx ? -1 : idx)}
                  disableGutters
                  elevation={0}
                  sx={{
                    borderRadius: '14px !important',
                    border: expandedFaq === idx ? '1px solid #99F6E4' : '1px solid #E2E8F0',
                    bgcolor: expandedFaq === idx ? '#FFFFFF' : '#FFFFFF',
                    '&:before': { display: 'none' },
                    transition: 'border-color 0.16s ease',
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon sx={{ color: '#0F766E' }} />}
                    sx={{ px: 2.25, py: 0.5 }}
                  >
                    <Typography sx={{ fontWeight: 700, fontSize: '0.94rem', color: '#0F172A' }}>
                      {item.q}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 2.25, pt: 0, pb: 2 }}>
                    <Typography sx={{ color: '#475569', fontSize: '0.88rem', lineHeight: 1.65 }}>
                      {item.a}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
