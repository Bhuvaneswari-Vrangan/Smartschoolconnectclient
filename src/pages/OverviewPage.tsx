import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { PageHeader, Loading, ErrorState, EmptyState, StatCard, dueLabel, fmtDate } from '../components/common';
import { errorMessage, homeworkApi, messageApi } from '../services/api';
import { useAppSelector } from '../store';
import type { Homework, SchoolMessage } from '../types';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function OverviewPage() {
  const user = useAppSelector((s) => s.auth.user)!;
  const [homework, setHomework] = useState<Homework[] | null>(null);
  const [messages, setMessages] = useState<SchoolMessage[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [h, m] = await Promise.all([homeworkApi.list(), messageApi.list()]);
      setHomework(h);
      setMessages(m);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!homework) return <Loading />;

  const isTeacher = user.role === 'teacher';
  const open = homework.filter((h) => (isTeacher ? true : h.status !== 'done'));
  const dueToday = open.filter((h) => dueLabel(h.dueDate).today).length;
  const upcoming = [...open].sort((a, b) => +new Date(a.dueDate) - +new Date(b.dueDate)).slice(0, 4);
  const latest = messages[0];

  const subtitle =
    user.role === 'student' ? 'Here is your school day.'
    : user.role === 'parent' ? `Following ${user.children.map((c) => c.name.split(' ')[0]).join(', ')}.`
    : `Teaching grade${user.grades.length > 1 ? 's' : ''} ${user.grades.join(', ')}.`;

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`} subtitle={subtitle} />

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 4 }}>
        <StatCard value={open.length} label={isTeacher ? 'Active tasks' : 'Open tasks'} color="#2f5bea" />
        <StatCard value={dueToday} label="Due today" color="#e8590c" />
        <StatCard value={messages.length} label={isTeacher ? 'Messages sent' : 'Messages'} color="#12a594" />
      </Stack>

      <Typography variant="h6" sx={{ mb: 1.5 }}>Upcoming homework</Typography>
      {upcoming.length === 0 ? (
        <EmptyState title="Nothing due 🎉" hint={isTeacher ? 'Create a task on the Homework page.' : 'Enjoy your free time.'} />
      ) : (
        <Stack spacing={1.5}>
          {upcoming.map((h) => {
            const d = dueLabel(h.dueDate);
            return (
              <Paper key={`${h.id}-${h.studentId ?? ''}`} variant="outlined" sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography fontWeight={700} noWrap>{h.subject} – {h.title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Grade {h.grade}{h.studentName ? ` · ${h.studentName}` : ''}
                  </Typography>
                </Box>
                <Chip size="small" label={d.text} color={d.overdue ? 'error' : d.today ? 'warning' : 'default'} />
              </Paper>
            );
          })}
        </Stack>
      )}
      <Button component={RouterLink} to="/homework" sx={{ mt: 1.5 }}>View all homework</Button>

      <Typography variant="h6" sx={{ mt: 3, mb: 1.5 }}>{isTeacher ? 'Latest message sent' : 'Latest teacher update'}</Typography>
      {latest ? (
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography fontWeight={700}>{latest.subject}</Typography>
          <Typography color="text.secondary" sx={{ my: 0.5 }}>{latest.body}</Typography>
          <Typography variant="caption" color="text.secondary">
            {latest.fromName ? `From: ${latest.fromName} | ` : ''}{fmtDate(latest.createdAt)}
          </Typography>
        </Paper>
      ) : (
        <EmptyState title="No messages yet" />
      )}
    </>
  );
}
