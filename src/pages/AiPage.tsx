import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Alert, Box, Button, Chip, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { PageHeader } from '../components/common';
import { aiApi, errorMessage } from '../services/api';
import type { ChatTurn, Provider, ProviderInfo } from '../types';

const SUGGESTIONS = ['What is due tomorrow?', 'Which tasks are overdue?', 'Summarize my latest messages.'];

export default function AiPage() {
  const [providers, setProviders] = useState<ProviderInfo | null>(null);
  const [provider, setProvider] = useState<Provider>('gemini');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { aiApi.providers().then(setProviders).catch(() => undefined); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [turns, busy]);

  const ask = async (question: string) => {
    if (!question.trim() || busy) return;
    setError('');
    setBusy(true);
    const history = turns.slice(-8);
    setTurns((t) => [...t, { role: 'user', content: question }]);
    setInput('');
    try {
      const text = await aiApi.chat(provider, question, history);
      setTurns((t) => [...t, { role: 'assistant', content: text }]);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const summarize = async () => {
    setError(''); setBusy(true);
    setTurns((t) => [...t, { role: 'user', content: 'Summarize my homework.' }]);
    try {
      const text = await aiApi.summarize(provider);
      setTurns((t) => [...t, { role: 'assistant', content: text }]);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };

  const onSubmit = (e: FormEvent) => { e.preventDefault(); ask(input); };

  return (
    <>
      <PageHeader title="Ask School AI" subtitle="Answers use only the school data you are allowed to see." />

      <ToggleButtonGroup exclusive size="small" color="primary" value={provider} onChange={(_, v: Provider | null) => v && setProvider(v)} sx={{ mb: 2 }}>
        {(['gemini', 'nemotron'] as Provider[]).map((p) => (
          <ToggleButton key={p} value={p}>
            {providers?.[p].label ?? (p === 'gemini' ? 'Gemini' : 'NVIDIA Nemotron')}
            {providers && !providers[p].available && <Chip label="no key" size="small" sx={{ ml: 1, height: 18 }} />}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <Paper variant="outlined" sx={{ p: 2, minHeight: 320, maxHeight: '50vh', overflowY: 'auto', mb: 2 }}>
        {turns.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 5 }}>
            <Typography color="text.secondary" sx={{ mb: 2 }}>Try a question:</Typography>
            <Stack direction="row" gap={1} justifyContent="center" flexWrap="wrap" useFlexGap>
              {SUGGESTIONS.map((s) => <Chip key={s} label={s} clickable onClick={() => ask(s)} />)}
              <Chip label="Summarize my homework" color="primary" clickable onClick={summarize} />
            </Stack>
          </Box>
        )}
        <Stack spacing={2}>
          {turns.map((t, i) => (
            <Box key={i} sx={{ alignSelf: t.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
              <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>{t.role === 'user' ? 'You' : 'AI assistant'}</Typography>
              <Paper elevation={0} sx={{ p: 1.5, bgcolor: t.role === 'user' ? 'primary.main' : '#f0f3fa', color: t.role === 'user' ? '#fff' : 'text.primary' }}>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>{t.content}</Typography>
              </Paper>
            </Box>
          ))}
          {busy && <Typography color="text.secondary" variant="body2">Thinking…</Typography>}
          <div ref={endRef} />
        </Stack>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}

      <Stack component="form" onSubmit={onSubmit} direction="row" spacing={1}>
        <TextField placeholder="Ask a question…" value={input} onChange={(e) => setInput(e.target.value)} inputProps={{ maxLength: 1000 }} />
        <Button type="submit" variant="contained" endIcon={<SendRoundedIcon />} disabled={busy || !input.trim()} sx={{ px: 3 }}>Send</Button>
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
        AI can make mistakes. Check the Homework page for official details.
      </Typography>
    </>
  );
}
