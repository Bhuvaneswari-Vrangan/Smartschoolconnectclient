import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  AppBar, Avatar, Box, Chip, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText,
  Toolbar, Tooltip, Typography, useMediaQuery, useTheme,
} from '@mui/material';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import DashboardRoundedIcon from '@mui/icons-material/DashboardRounded';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import Brand from './Brand';
import { logout, useAppDispatch, useAppSelector } from '../store';

const WIDTH = 240;

export default function Layout() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [open, setOpen] = useState(false);
  const user = useAppSelector((s) => s.auth.user)!;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const nav = [
    { to: '/', label: 'Overview', icon: <DashboardRoundedIcon />, end: true },
    { to: '/homework', label: user.role === 'student' ? 'My homework' : 'Homework', icon: <AssignmentRoundedIcon /> },
    { to: '/messages', label: 'Messages', icon: <ForumRoundedIcon /> },
    { to: '/ai', label: 'AI assistant', icon: <AutoAwesomeRoundedIcon /> },
  ];

  const drawer = (
    <Box sx={{ p: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ px: 1, py: 1.5, mb: 1 }}><Brand /></Box>
      <List sx={{ flex: 1 }}>
        {nav.map((n) => (
          <ListItemButton
            key={n.to}
            component={NavLink}
            to={n.to}
            end={n.end}
            onClick={() => setOpen(false)}
            sx={{
              borderRadius: 2, mb: 0.5, color: 'text.secondary',
              '&.active': { bgcolor: 'primary.main', color: '#fff', '& .MuiListItemIcon-root': { color: '#fff' } },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>{n.icon}</ListItemIcon>
            <ListItemText primary={n.label} primaryTypographyProps={{ fontWeight: 600 }} />
          </ListItemButton>
        ))}
      </List>
      <ListItemButton
        onClick={() => { dispatch(logout()); navigate('/login'); }}
        sx={{ borderRadius: 2, color: 'text.secondary' }}
      >
        <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}><LogoutRoundedIcon /></ListItemIcon>
        <ListItemText primary="Sign out" primaryTypographyProps={{ fontWeight: 600 }} />
      </ListItemButton>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Drawer
        variant={desktop ? 'permanent' : 'temporary'}
        open={desktop || open}
        onClose={() => setOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ width: desktop ? WIDTH : 0, '& .MuiDrawer-paper': { width: WIDTH, borderRight: '1px solid #e6e9f2' } }}
      >
        {drawer}
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: '1px solid #e6e9f2', bgcolor: 'rgba(255,255,255,.9)', backdropFilter: 'blur(8px)' }}>
          <Toolbar sx={{ gap: 1.5 }}>
            {!desktop && (
              <IconButton edge="start" onClick={() => setOpen(true)} aria-label="Open menu"><MenuRoundedIcon /></IconButton>
            )}
            <Box sx={{ flex: 1 }} />
            <Chip label={user.role[0].toUpperCase() + user.role.slice(1)} color="primary" variant="outlined" size="small" />
            <Tooltip title={user.email}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Avatar sx={{ width: 34, height: 34, bgcolor: 'secondary.main', fontSize: 14 }}>{user.name[0]}</Avatar>
                <Typography sx={{ display: { xs: 'none', sm: 'block' }, fontWeight: 600 }}>{user.name}</Typography>
              </Box>
            </Tooltip>
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ p: { xs: 2, md: 4 }, maxWidth: 1000, mx: 'auto' }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
