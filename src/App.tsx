import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { restoreSession, useAppDispatch, useAppSelector } from './store';
import { tokenStore } from './services/api';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import HomeworkPage from './pages/HomeworkPage';
import MessagesPage from './pages/MessagesPage';
import AiPage from './pages/AiPage';

export default function App() {
  const dispatch = useAppDispatch();
  const { user, booting } = useAppSelector((s) => s.auth);

  useEffect(() => {
    if (tokenStore.get()) dispatch(restoreSession());
  }, [dispatch]);

  if (booting) {
    return (
      <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={user ? <Layout /> : <Navigate to="/login" replace />}>
        <Route index element={<OverviewPage />} />
        <Route path="homework" element={<HomeworkPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="ai" element={<AiPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
