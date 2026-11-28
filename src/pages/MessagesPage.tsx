import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, FormControlLabel, MenuItem, Paper, Snackbar, Stack, TextField, Typography,
} from '@mui/material';
import AutoFixHighRoundedIcon from '@mui/icons-material/AutoFixHighRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { EmptyState, ErrorState, Loading, PageHeader, fmtDate } from '../components/common';
import { aiApi, errorMessage, messageApi } from '../services/api';
import { useAppSelector } from '../store';
import type { Provider, ProviderInfo, SchoolMessage } from '../types';

function Composer({ grades, onSent }: { grades: string[]; onSent: (m: SchoolMessage) => void }) {
  const [grade, setGrade] = useState(grades[0] ?? '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [includeStudents, setIncludeStudents] = useState(false);
  const [audience, setAudience] = useState<{ parents: number; students: number } | null>(null);
  const [providers, setProviders] = useState<ProviderInfo | null>(null);
  const [provider, setProvider] = useState<Provider>('gemini');
  const [tone, setTone] = useState<'friendly' | 'formal' | 'concise'>('friendly');
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [aiUsed, setAiUsed] = useState(false);
  const [busy, setBusy] = useState<'ai' | 'send' | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { aiApi.providers().then(setProviders).catch(() => undefined); }, []);
  useEffect(() => { messageApi.audience(grade).then(setAudience).catch(() => setAudience(null)); }, [grade]);

  const improve = async () => {
    if (body.trim().length < 5) return setError('Write a short draft first, then improve it with AI.');
    setBusy('ai'); setError('');
    try { setSuggestion(await aiApi.rewrite(provider, body, tone)); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(null); }
  };

  const send = async () => {
    if (subject.trim().length < 2) return setError('Add a subject.');
    if (body.trim().length < 5) return setError('Write a message.');
    if (suggestion) return setError('Review the AI suggestion first: use it or discard it.');
    const who = `${audience?.parents ?? 0} parent(s)${includeStudents ? ` and ${audience?.students ?? 0} student(s)` : ''}`;
    if (!window.confirm(`Send this message to ${who} in Grade ${grade}?`)) return;
    setBusy('send'); setError('');
    try {
      const m = await messageApi.send({ subject, body, grade, includeStudents, aiAssisted: aiUsed });
      onSent(m);
      setSubject(''); setBody(''); setAiUsed(false);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(null); }
  };

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Typography variant="h6" sx={{ mb: 2 }}>Send a parent update</Typography>
      <Stack spacing={2}>
        {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select label="Recipients" value={grade} onChange={(e) => setGrade(e.target.value)} helperText={audience ? `${audience.parents} linked parent(s) in Grade ${grade}` : ' '}>
            {grades.map((g) => <MenuItem key={g} value={g}>Grade {g} – Parents</MenuItem>)}
          </TextField>
          <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
        </Stack>
        <TextField label="Message" multiline minRows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Please remind your child to complete the math worksheet by tomorrow." />

        {suggestion !== null && (
          <Paper sx={{ p: 2, bgcolor: '#eef3ff', border: '1px solid #c9d6ff' }} elevation={0}>
            <Typography variant="overline" color="primary" fontWeight={800}>AI suggestion – review before using</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap', my: 1 }}>{suggestion}</Typography>
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="contained" onClick={() => { setBody(suggestion); setAiUsed(true); setSuggestion(null); }}>Use this text</Button>
              <Button size="small" onClick={() => setSuggestion(null)}>Discard</Button>
            </Stack>
          </Paper>
        )}

        <FormControlLabel control={<Checkbox checked={includeStudents} onChange={(e) => setIncludeStudents(e.target.checked)} />} label={`Also send to students${audience ? ` (${audience.students})` : ''}`} />

        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <TextField select size="small" value={provider} onChange={(e) => setProvider(e.target.value as Provider)} sx={{ minWidth: 150 }}>
              {providers
                ? (Object.keys(providers) as Provider[]).map((p) => <MenuItem key={p} value={p}>{providers[p].label}{providers[p].available ? '' : ' (no key)'}</MenuItem>)
                : <MenuItem value="gemini">Gemini</MenuItem>}
            </TextField>
            <TextField select size="small" value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} sx={{ minWidth: 120 }}>
              <MenuItem value="friendly">Friendly</MenuItem>
              <MenuItem value="formal">Formal</MenuItem>
              <MenuItem value="concise">Concise</MenuItem>
            </TextField>
            <Button variant="outlined" startIcon={<AutoFixHighRoundedIcon />} onClick={improve} disabled={busy !== null}>
              {busy === 'ai' ? 'Improving…' : 'Improve with AI'}
            </Button>
          </Stack>
          <Button variant="contained" startIcon={<SendRoundedIcon />} onClick={send} disabled={busy !== null}>
            {busy === 'send' ? 'Sending…' : 'Send message'}
          </Button>
        </Stack>
      </Stack>
    </Paper>
  );
}

export default function MessagesPage() {
  const user = useAppSelector((s) => s.auth.user)!;
  const [items, setItems] = useState<SchoolMessage[] | null>(null);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setItems(await messageApi.list()); } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const isTeacher = user.role === 'teacher';

  return (
    <>
      <PageHeader title="Messages" subtitle={isTeacher ? 'Write, preview and send updates to parents.' : 'Updates from your teachers.'} />
      <Stack spacing={3}>
        {isTeacher && <Composer grades={user.grades} onSent={(m) => { setItems((cur) => [m, ...(cur ?? [])]); setToast('Message sent'); }} />}
        <Box>
          <Typography variant="h6" sx={{ mb: 1.5 }}>{isTeacher ? 'Recent messages' : 'Inbox'}</Typography>
          {error ? <ErrorState message={error} onRetry={load} /> : !items ? <Loading /> : items.length === 0 ? (
            <EmptyState title="No messages yet" hint={isTeacher ? undefined : 'Teacher updates will appear here.'} />
          ) : (
            <Stack spacing={1.5}>
              {items.map((m) => (
                <Paper key={m.id} variant="outlined" sx={{ p: 2.5 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
                    <Typography fontWeight={700}>{m.subject}</Typography>
                    {m.aiAssisted && <Chip size="small" label="AI-assisted" color="primary" variant="outlined" />}
                  </Stack>
                  <Typography sx={{ my: 0.75, whiteSpace: 'pre-wrap' }}>{m.body}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {isTeacher ? `Sent to ${m.parentCount} parent${m.parentCount === 1 ? '' : 's'}${m.studentCount ? ` and ${m.studentCount} students` : ''} · Grade ${m.grade}` : `From: ${m.fromName ?? 'Teacher'}`} · {fmtDate(m.createdAt)}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          )}
        </Box>
      </Stack>
      <Snackbar open={Boolean(toast)} autoHideDuration={3000} onClose={() => setToast('')} message={toast} />
    </>
  );
}
