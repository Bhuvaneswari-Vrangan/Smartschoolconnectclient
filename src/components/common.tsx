import type { ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '@mui/material';

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2, mb: 3, flexWrap: 'wrap' }}>
      <Box>
        <Typography variant="h4" sx={{ fontSize: { xs: 24, md: 30 } }}>{title}</Typography>
        {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
      </Box>
      {action}
    </Box>
  );
}

export function Loading() {
  return <Box sx={{ py: 8, display: 'grid', placeItems: 'center' }}><CircularProgress /></Box>;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert severity="error" action={onRetry && <Button color="inherit" size="small" onClick={onRetry}>Retry</Button>}>
      {message}
    </Alert>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderStyle: 'dashed' }}>
      <Typography fontWeight={700}>{title}</Typography>
      {hint && <Typography color="text.secondary" variant="body2">{hint}</Typography>}
    </Paper>
  );
}

export function StatCard({ value, label, color }: { value: number | string; label: string; color: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, flex: 1, minWidth: 140 }}>
      <Typography sx={{ fontSize: 34, fontWeight: 800, color, lineHeight: 1 }}>{value}</Typography>
      <Typography color="text.secondary" variant="body2" sx={{ mt: 0.5 }}>{label}</Typography>
    </Paper>
  );
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function dueLabel(iso: string): { text: string; overdue: boolean; today: boolean } {
  const diff = Math.round((startOfDay(new Date(iso)) - startOfDay(new Date())) / 86400000);
  if (diff === 0) return { text: 'Due today', overdue: false, today: true };
  if (diff === 1) return { text: 'Due tomorrow', overdue: false, today: false };
  if (diff < 0) return { text: `Overdue by ${-diff}d`, overdue: true, today: false };
  return { text: `Due ${new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`, overdue: false, today: false };
}

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
