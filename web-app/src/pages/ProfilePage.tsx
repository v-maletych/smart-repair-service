import { Alert, Button, Card, CardContent, CardHeader, Grid2 as Grid, Stack, TextField } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { authApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ROLE_LABEL } from '../utils/labels';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const save = useMutation({
    mutationFn: () => authApi.updateMe({ fullName, phone: phone || undefined }),
    onSuccess: (u) => { setUser(u); setMsg({ ok: true, text: 'Профіль збережено' }); },
    onError: (e) => setMsg({ ok: false, text: errorMessage(e) }),
  });
  const change = useMutation({
    mutationFn: () => authApi.changePassword(pwd),
    onSuccess: () => { setPwd({ currentPassword: '', newPassword: '' }); setMsg({ ok: true, text: 'Пароль змінено' }); },
    onError: (e) => setMsg({ ok: false, text: errorMessage(e) }),
  });
  return (
    <Stack spacing={2} sx={{ maxWidth: 900, mx: 'auto' }}>
      {msg && <Alert severity={msg.ok ? 'success' : 'error'} onClose={() => setMsg(null)}>{msg.text}</Alert>}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card><CardHeader title="Профіль" subheader={`${user?.email} · ${user && ROLE_LABEL[user.role]}`} /><CardContent>
            <Stack spacing={2}>
              <TextField label="Ім'я та прізвище" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <TextField label="Телефон" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Button variant="contained" disabled={fullName.trim().length < 2 || save.isPending} onClick={() => save.mutate()}>Зберегти</Button>
            </Stack>
          </CardContent></Card>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card><CardHeader title="Зміна пароля" /><CardContent>
            <Stack spacing={2}>
              <TextField label="Поточний пароль" type="password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} />
              <TextField label="Новий пароль" type="password" value={pwd.newPassword} helperText="Мінімум 8 символів, літера та цифра"
                onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} />
              <Button variant="outlined" disabled={!pwd.currentPassword || !pwd.newPassword || change.isPending} onClick={() => change.mutate()}>Змінити пароль</Button>
            </Stack>
          </CardContent></Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
