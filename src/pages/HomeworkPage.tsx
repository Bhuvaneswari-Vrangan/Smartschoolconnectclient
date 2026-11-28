import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  IconButton, MenuItem, Paper, Snackbar, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import RadioButtonUncheckedRoundedIcon from '@mui/icons-material/RadioButtonUncheckedRounded';
import { EmptyState, ErrorState, Loading, PageHeader, dueLabel } from '../components/common';
import { errorMessage, homeworkApi } from '../services/api';
import { useAppSelector } from '../store';
import type { Homework } from '../types';

type Filter = 'all' | 'pending' | 'done';

function NewHomeworkDialog({ grades, open, onClose, onCreated }: { grades: string[]; open: boolean; onClose: () => void; onCreated: (h: Homework) => void }) {
  const [form, setForm] = useState({ title: '', subject: '', description: '', grade: grades[0] ?? '', dueDate: '', allowStudentComplete: true });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (form.title.trim().length < 2 || form.subject.trim().length < 2) return setErr('Add a subject and a title.');
    if (!form.dueDate) return setErr('Pick a due date.');
    setBusy(true);
    setErr('');
    try {
      const hw = await homeworkApi.create({ ...form, dueDate: new Date(form.dueDate + 'T23:59:00').toISOString() });
      onCreated(hw);
      setForm((f) => ({ ...f, title: '', subject: '', description: '', dueDate: '' }));
      onClose();
    } catch (e) {
      setErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ fontWeight: 800 }}>New homework</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {err && <Alert severity="error">{err}</Alert>}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Subject" value={form.subject} onChange={(e) => set('subject', e.target.value)} />
            <TextField select label="Grade" value={form.grade} onChange={(e) => set('grade', e.target.value)}>
              {grades.map((g) => <MenuItem key={g} value={g}>Grade {g}</MenuItem>)}
            </TextField>
          </Stack>
          <TextField label="Title" value={form.title} onChange={(e) => set('title', e.target.value)} />
          <TextField label="Description (optional)" multiline minRows={2} value={form.description} onChange={(e) => set('description', e.target.value)} />
          <TextField label="Due date" type="date" InputLabelProps={{ shrink: true }} value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          <FormControlLabel
            control={<Checkbox checked={form.allowStudentComplete} onChange={(e) => set('allowStudentComplete', e.target.checked)} />}
            label="Students can mark this as done"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Assign homework'}</Button>
      </DialogActions>
    </Dialog>
  );
}

export default function HomeworkPage() {
  const user = useAppSelector((s) => s.auth.user)!;
  const [items, setItems] = useState<Homework[] | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [dialog, setDialog] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try { setItems(await homeworkApi.list()); } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const visible = useMemo(() => (items ?? []).filter((h) => filter === 'all' || user.role === 'teacher' || h.status === filter), [items, filter, user.role]);

  const toggle = async (h: Homework) => {
    const next = h.status === 'done' ? 'pending' : 'done';
    try {
      await homeworkApi.setStatus(h.id, next);
      setItems((cur) => cur!.map((x) => (x.id === h.id ? { ...x, status: next } : x)));
    } catch (e) { setToast(errorMessage(e)); }
  };

  const remove = async (h: Homework) => {
    if (!window.confirm(`Delete "${h.title}"? Student progress for it will be removed.`)) return;
    try {
      await homeworkApi.remove(h.id);
      setItems((cur) => cur!.filter((x) => x.id !== h.id));
    } catch (e) { setToast(errorMessage(e)); }
  };

  const isTeacher = user.role === 'teacher';

  return (
    <>
      <PageHeader
        title={user.role === 'student' ? 'My homework' : isTeacher ? 'Homework' : "Children's homework"}
        subtitle={isTeacher ? 'Create and track tasks for your classes.' : 'Clear tasks, due dates and status.'}
        action={isTeacher && <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setDialog(true)}>New homework</Button>}
      />

      {!isTeacher && (
        <ToggleButtonGroup exclusive value={filter} onChange={(_, v: Filter | null) => v && setFilter(v)} size="small" color="primary" sx={{ mb: 2.5 }}>
          <ToggleButton value="all">All</ToggleButton>
          <ToggleButton value="pending">Pending</ToggleButton>
          <ToggleButton value="done">Completed</ToggleButton>
        </ToggleButtonGroup>
      )}

      {error ? <ErrorState message={error} onRetry={load} /> : !items ? <Loading /> : visible.length === 0 ? (
        <EmptyState
          title={isTeacher ? 'No homework yet' : filter === 'all' ? 'No homework assigned' : `No ${filter === 'done' ? 'completed' : 'pending'} tasks`}
          hint={isTeacher ? 'Use “New homework” to assign your first task.' : undefined}
        />
      ) : (
        <Stack spacing={1.5}>
          {visible.map((h) => {
            const d = dueLabel(h.dueDate);
            const done = h.status === 'done';
            return (
              <Paper key={`${h.id}-${h.studentId ?? ''}`} variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                {user.role === 'student' && (
                  <IconButton
                    onClick={() => toggle(h)} disabled={!h.allowStudentComplete} color={done ? 'success' : 'default'}
                    aria-label={done ? 'Mark as pending' : 'Mark as done'}
                    title={h.allowStudentComplete ? '' : 'Your teacher marks this task'}
                  >
                    {done ? <CheckCircleRoundedIcon /> : <RadioButtonUncheckedRoundedIcon />}
                  </IconButton>
                )}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography fontWeight={700} sx={{ textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.6 : 1 }}>
                    {h.subject} – {h.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {d.text} | Grade {h.grade}{h.studentName ? ` | ${h.studentName}` : ''}{h.teacherName ? ` | ${h.teacherName}` : ''}
                  </Typography>
                  {h.description && <Typography variant="body2" sx={{ mt: 0.5 }}>{h.description}</Typography>}
                </Box>
                {isTeacher ? (
                  <>
                    <Chip size="small" label={`${h.completedCount ?? 0} done`} color={d.overdue ? 'error' : 'default'} />
                    <IconButton aria-label="Delete homework" onClick={() => remove(h)}><DeleteOutlineRoundedIcon /></IconButton>
                  </>
                ) : (
                  <Chip size="small" label={done ? 'Done' : d.overdue ? 'Overdue' : 'Pending'} color={done ? 'success' : d.overdue ? 'error' : 'warning'} variant={done ? 'filled' : 'outlined'} />
                )}
              </Paper>
            );
          })}
        </Stack>
      )}

      {isTeacher && (
        <NewHomeworkDialog
          grades={user.grades} open={dialog} onClose={() => setDialog(false)}
          onCreated={(h) => { setItems((cur) => [...(cur ?? []), h].sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate))); setToast('Homework assigned'); }}
        />
      )}
      <Snackbar open={Boolean(toast)} autoHideDuration={3500} onClose={() => setToast('')} message={toast} />
    </>
  );
}
