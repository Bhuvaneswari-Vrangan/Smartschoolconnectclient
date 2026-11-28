import { useState, type FormEvent } from 'react';
import {
  Alert, Box, Button, Chip, IconButton, InputAdornment, Link, Paper, Stack, Tab, Tabs, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import Brand from '../components/Brand';
import { clearError, login, register, setError, useAppDispatch, useAppSelector } from '../store';
import type { RegisterInput, Role } from '../types';

const GRADES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function PasswordField(props: { label?: string; value: string; onChange: (v: string) => void; autoComplete: string; helperText?: string; error?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      label={props.label ?? 'Password'}
      type={show ? 'text' : 'password'}
      value={props.value}
      onChange={(e) => props.onChange(e.target.value)}
      autoComplete={props.autoComplete}
      helperText={props.helperText}
      error={props.error}
      InputProps={{
        endAdornment: (
          <InputAdornment position="end">
            <IconButton aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)} edge="end">
              {show ? <VisibilityOffRoundedIcon /> : <VisibilityRoundedIcon />}
            </IconButton>
          </InputAdornment>
        ),
      }}
    />
  );
}

function SignInForm() {
  const dispatch = useAppDispatch();
  const { status } = useAppSelector((s) => s.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) return void dispatch(setError('Enter a valid email address.'));
    if (!password) return void dispatch(setError('Enter your password.'));
    dispatch(login({ email, password }));
  };

  return (
    <Stack component="form" onSubmit={submit} spacing={2.5} noValidate>
      <TextField label="Email address" type="email" placeholder="name@school.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <PasswordField value={password} onChange={setPassword} autoComplete="current-password" />
      <Button type="submit" variant="contained" size="large" disabled={status === 'loading'}>
        {status === 'loading' ? 'Signing in…' : 'Sign in'}
      </Button>
      <Typography variant="caption" color="text.secondary" textAlign="center">Your role is loaded after login</Typography>
    </Stack>
  );
}

function NewUserForm() {
  const dispatch = useAppDispatch();
  const { status } = useAppSelector((s) => s.auth);
  const [role, setRole] = useState<Role>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [grade, setGrade] = useState('');
  const [grades, setGrades] = useState<string[]>([]);
  const [teacherCode, setTeacherCode] = useState('');
  const [childEmails, setChildEmails] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const fail = (m: string) => void dispatch(setError(m));
    if (name.trim().length < 2) return fail('Enter your full name.');
    if (!EMAIL_RE.test(email)) return fail('Enter a valid email address.');
    if (password.length < 8) return fail('Password must be at least 8 characters.');
    if (password !== confirm) return fail('Passwords do not match.');

    let input: RegisterInput;
    if (role === 'student') {
      if (!grade) return fail('Select your grade.');
      input = { role, name: name.trim(), email, password, grade };
    } else if (role === 'teacher') {
      if (!grades.length) return fail('Select at least one grade you teach.');
      input = { role, name: name.trim(), email, password, grades, teacherCode: teacherCode || undefined };
    } else {
      const list = childEmails.split(/[\s,;]+/).filter(Boolean);
      if (!list.length) return fail("Enter your child's school email.");
      if (list.some((x) => !EMAIL_RE.test(x))) return fail("One of your child's emails is not valid.");
      input = { role, name: name.trim(), email, password, childEmails: list };
    }
    dispatch(register(input));
  };

  return (
    <Stack component="form" onSubmit={submit} spacing={2.25} noValidate>
      <Box>
        <Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>I am a…</Typography>
        <ToggleButtonGroup
          exclusive fullWidth value={role} color="primary" size="small"
          onChange={(_, v: Role | null) => { if (v) { setRole(v); dispatch(clearError()); } }}
        >
          <ToggleButton value="student">Student</ToggleButton>
          <ToggleButton value="teacher">Teacher</ToggleButton>
          <ToggleButton value="parent">Parent</ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
      <TextField label="Email address" type="email" placeholder="name@school.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />

      {role === 'student' && (
        <TextField select label="Grade" value={grade} onChange={(e) => setGrade(e.target.value)} SelectProps={{ native: true }} InputLabelProps={{ shrink: true }}>
          <option value="">Select grade</option>
          {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </TextField>
      )}

      {role === 'teacher' && (
        <>
          <Box>
            <Typography variant="body2" fontWeight={700} sx={{ mb: 1 }}>Grades you teach</Typography>
            <Stack direction="row" flexWrap="wrap" gap={0.75}>
              {GRADES.map((g) => (
                <Chip
                  key={g} label={g} clickable
                  color={grades.includes(g) ? 'primary' : 'default'}
                  variant={grades.includes(g) ? 'filled' : 'outlined'}
                  onClick={() => setGrades((cur) => (cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g]))}
                />
              ))}
            </Stack>
          </Box>
        
        </>
      )}

      {role === 'parent' && (
        <TextField
          label="Your child's school email(s)"
          placeholder="alex@school.com, sam@school.com"
          value={childEmails}
          onChange={(e) => setChildEmails(e.target.value)}
          helperText="Separate several children with commas. They must already have a student account."
          multiline minRows={2}
        />
      )}

      <PasswordField value={password} onChange={setPassword} autoComplete="new-password" helperText="At least 8 characters" />
      <PasswordField label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" error={Boolean(confirm) && confirm !== password} />

      <Button type="submit" variant="contained" size="large" disabled={status === 'loading'}>
        {status === 'loading' ? 'Creating account…' : 'Create account'}
      </Button>
    </Stack>
  );
}

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const error = useAppSelector((s) => s.auth.error);
  const [tab, setTab] = useState<'signin' | 'new'>('signin');

  return (
    <Box
      sx={{
        minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2,
        background: 'radial-gradient(900px 500px at 10% -10%, #dfe7ff 0%, transparent 60%), radial-gradient(800px 500px at 100% 110%, #d6f5ef 0%, transparent 55%), #f4f6fb',
      }}
    >
      <Paper elevation={0} sx={{ width: '100%', maxWidth: 460, p: { xs: 3, sm: 4.5 }, border: '1px solid #e6e9f2', boxShadow: '0 24px 60px rgba(47,91,234,.10)' }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 3 }}><Brand /></Box>
        <Typography variant="h5" textAlign="center">{tab === 'signin' ? 'Welcome back' : 'Create your account'}</Typography>
        <Typography color="text.secondary" textAlign="center" sx={{ mb: 2.5 }}>
          {tab === 'signin' ? 'Sign in to your school account' : 'Join your school on School Connect'}
        </Typography>

        <Tabs
          value={tab} variant="fullWidth" sx={{ mb: 3, bgcolor: '#f0f3fa', borderRadius: 2, minHeight: 44, '& .MuiTabs-indicator': { display: 'none' } }}
          onChange={(_, v) => { setTab(v); dispatch(clearError()); }}
        >
          {(['signin', 'new'] as const).map((v) => (
            <Tab
              key={v} value={v} label={v === 'signin' ? 'Sign in' : 'New user'}
              sx={{ minHeight: 44, borderRadius: 2, m: 0.5, '&.Mui-selected': { bgcolor: '#fff', color: 'primary.main', boxShadow: '0 1px 4px rgba(20,33,61,.12)' } }}
            />
          ))}
        </Tabs>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => dispatch(clearError())}>{error}</Alert>}

        {tab === 'signin' ? <SignInForm /> : <NewUserForm />}

        <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 3 }}>
          {tab === 'signin' ? (
            <>New to School Connect? <Link component="button" type="button" onClick={() => { setTab('new'); dispatch(clearError()); }} fontWeight={700}>Create an account</Link></>
          ) : (
            <>Already registered? <Link component="button" type="button" onClick={() => { setTab('signin'); dispatch(clearError()); }} fontWeight={700}>Sign in</Link></>
          )}
        </Typography>
      </Paper>
    </Box>
  );
}
