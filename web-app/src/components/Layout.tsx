import { AppBar, Badge, Box, Button, Container, IconButton, Menu, MenuItem, Toolbar, Tooltip, Typography,
  Drawer, List, ListItemButton, ListItemText, useMediaQuery, useTheme } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import BuildCircleIcon from '@mui/icons-material/BuildCircle';
import MenuIcon from '@mui/icons-material/Menu';
import AccountCircle from '@mui/icons-material/AccountCircle';
import { useState } from 'react';
import { Link as RouterLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthContext';
import { notificationApi } from '../api/endpoints';
import { ROLE_LABEL } from '../utils/labels';
import type { Role } from '../api/types';

const NAV: { to: string; label: string; roles: Role[] }[] = [
  { to: '/', label: 'Дашборд', roles: ['TECHNICIAN', 'ADMIN'] },
  { to: '/requests', label: 'Заявки', roles: ['CLIENT', 'TECHNICIAN', 'ADMIN'] },
  { to: '/devices', label: 'Мої пристрої', roles: ['CLIENT'] },
  { to: '/parts', label: 'Склад', roles: ['TECHNICIAN', 'ADMIN'] },
  { to: '/analytics', label: 'Аналітика', roles: ['TECHNICIAN', 'ADMIN'] },
  { to: '/admin/users', label: 'Користувачі', roles: ['ADMIN'] },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [drawer, setDrawer] = useState(false);
  const unread = useQuery({ queryKey: ['unread'], queryFn: notificationApi.unreadCount, refetchInterval: 15000 });
  const items = NAV.filter((n) => user && n.roles.includes(user.role));
  const isActive = (to: string) => (to === '/' ? location.pathname === '/' : location.pathname.startsWith(to));

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="sticky" elevation={1}>
        <Toolbar>
          {mobile && <IconButton color="inherit" edge="start" onClick={() => setDrawer(true)}><MenuIcon /></IconButton>}
          <BuildCircleIcon sx={{ mr: 1 }} />
          <Typography variant="h6" component={RouterLink} to="/" sx={{ color: 'inherit', textDecoration: 'none', mr: 3 }}>
            Smart Repair
          </Typography>
          {!mobile && items.map((n) => (
            <Button key={n.to} component={RouterLink} to={n.to} color="inherit"
              sx={{ opacity: isActive(n.to) ? 1 : 0.75, borderBottom: isActive(n.to) ? '2px solid #fff' : 'none', borderRadius: 0 }}>
              {n.label}
            </Button>
          ))}
          <Box sx={{ flex: 1 }} />
          <Tooltip title="Сповіщення">
            <IconButton color="inherit" onClick={() => navigate('/notifications')}>
              <Badge badgeContent={unread.data?.count ?? 0} color="error"><NotificationsIcon /></Badge>
            </IconButton>
          </Tooltip>
          <Button color="inherit" startIcon={<AccountCircle />} onClick={(e) => setAnchor(e.currentTarget)}
            sx={{ textTransform: 'none', ml: 1 }}>
            {!mobile && <span>{user?.fullName} · {user && ROLE_LABEL[user.role]}</span>}
          </Button>
          <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
            <MenuItem onClick={() => { setAnchor(null); navigate('/profile'); }}>Профіль</MenuItem>
            <MenuItem onClick={() => { setAnchor(null); logout(); navigate('/login'); }}>Вийти</MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>
      <Drawer open={drawer} onClose={() => setDrawer(false)}>
        <List sx={{ width: 240 }}>
          {items.map((n) => (
            <ListItemButton key={n.to} selected={isActive(n.to)} onClick={() => { setDrawer(false); navigate(n.to); }}>
              <ListItemText primary={n.label} />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Outlet />
      </Container>
    </Box>
  );
}
