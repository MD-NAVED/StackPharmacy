import { Box, Chip, IconButton, Stack, TextField, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

// Shared date-range filter for history lists: one-tap quick ranges plus
// optional From/To pickers. value = { from: 'YYYY-MM-DD'|'', to: 'YYYY-MM-DD'|'' }.
export default function DateRangeFilter({ value, onChange, title }) {
  const localDate = (ms) => new Date(ms).toLocaleDateString('en-CA');
  const today = localDate(Date.now());
  const yesterday = localDate(Date.now() - 86400000);

  const chips = [
    { label: 'Today', from: today, to: today },
    { label: 'Yesterday', from: yesterday, to: yesterday },
    { label: 'Last 7 days', from: localDate(Date.now() - 6 * 86400000), to: today },
    { label: 'This month', from: today.slice(0, 8) + '01', to: today },
  ];
  const active = !!(value.from || value.to);
  const set = (patch) => onChange({ ...value, ...patch });

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: { xs: 'stretch', md: 'center' },
        justifyContent: 'space-between',
        gap: 1.5,
      }}
    >
      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
        {title && (
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, mr: 0.25 }}>
            {title}
          </Typography>
        )}
        {chips.map((c) => {
          const isSelected = value.from === c.from && value.to === c.to;
          return (
            <Chip
              key={c.label}
              size="small"
              clickable
              label={c.label}
              color={isSelected ? 'primary' : 'default'}
              variant={isSelected ? 'filled' : 'outlined'}
              onClick={() => onChange({ from: c.from, to: c.to })}
              sx={{
                fontWeight: 600,
                bgcolor: isSelected ? undefined : '#ffffff',
                borderColor: isSelected ? undefined : '#cbd5e1',
              }}
            />
          );
        })}
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: active ? '1fr 1fr auto' : '1fr 1fr',
            md: active ? '150px 150px auto' : '150px 150px',
          },
          gap: 1,
          alignItems: 'center',
        }}
      >
        <TextField
          size="small"
          type="date"
          label="From"
          value={value.from}
          InputLabelProps={{ shrink: true }}
          onChange={(e) => set({ from: e.target.value })}
          sx={{ bgcolor: 'background.paper', minWidth: 0 }}
        />
        <TextField
          size="small"
          type="date"
          label="To"
          value={value.to}
          InputLabelProps={{ shrink: true }}
          onChange={(e) => set({ to: e.target.value })}
          sx={{ bgcolor: 'background.paper', minWidth: 0 }}
        />
        {active && (
          <IconButton
            size="small"
            aria-label="Clear date filter"
            title="Clear date filter"
            onClick={() => onChange({ from: '', to: '' })}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Box>
    </Box>
  );
}
