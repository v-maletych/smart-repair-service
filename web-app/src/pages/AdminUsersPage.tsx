import { Alert, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, InputLabel,
  MenuItem, Select, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow,
  TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/PersonAdd';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { adminApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import type { Role } from '../api/types';
import { ROLE_LABEL, date } from '../utils/labels';
import { useAuth } from '../auth/AuthContext';
import { ErrorAlert } from '../components/ErrorAlert';

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [role, setRole] = useState<Role | ''>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', fullName: '', phone: '' });
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['admin-users', role, search, page], placeholderData: keepPreviousData,
    queryFn: () => adminApi.users({ role, search, page }) });
  const create = useMutation({
    mutationFn: () => adminApi.createTechnician({ ...form, phone: form.phone || undefined }),
    onSuccess: () => { setOpen(false); setForm({ email: '', password: '', fullName: '', phone: '' }); qc.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: (e) => setError(errorMessage(e)),
  });
  const toggle = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => adminApi.setActive(id, active),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
    onError: (e) => setError(errorMessage(e)),
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5" fontWeight={700}>Користувачі</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setError(null); setOpen(true); }}>Додати майстра</Button>
      </Stack>
      <Stack direction="row" spacing={2}>
        <TextField size="small" placeholder="Пошук: ім'я або email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} sx={{ flex: 1 }} />
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Роль</InputLabel>
          <Select label="Роль" value={role} onChange={(e) => { setRole(e.target.value as Role | ''); setPage(0); }}>
            <MenuItem value="">Усі</MenuItem>
            {Object.entries(ROLE_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>
      {error && !open && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      <ErrorAlert error={q.error} onRetry={q.refetch} />
      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>Ім'я</TableCell><TableCell>Email</TableCell><TableCell>Телефон</TableCell><TableCell>Роль</TableCell>
              <TableCell>Створено</TableCell><TableCell>Стан</TableCell><TableCell />
            </TableRow></TableHead>
            <TableBody>
              {(q.data?.content ?? []).map((u) => (
                <TableRow key={u.id}>
                  <TableCell>{u.fullName}</TableCell><TableCell>{u.email}</TableCell><TableCell>{u.phone ?? '—'}</TableCell>
                  <TableCell>{ROLE_LABEL[u.role]}</TableCell><TableCell>{date(u.createdAt)}</TableCell>
                  <TableCell><Chip size="small" label={u.active ? 'Активний' : 'Заблокований'} color={u.active ? 'success' : 'error'} /></TableCell>
                  <TableCell>{u.id !== me?.id && (
                    <Button size="small" color={u.active ? 'error' : 'primary'} onClick={() => toggle.mutate({ id: u.id, active: !u.active })}>
                      {u.active ? 'Заблокувати' : 'Розблокувати'}</Button>)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination component="div" count={q.data?.totalElements ?? 0} page={page} rowsPerPage={20}
          rowsPerPageOptions={[20]} onPageChange={(_, p) => setPage(p)} />
      </Card>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Новий майстер</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Ім'я та прізвище" value={form.fullName} onChange={set('fullName')} />
            <TextField label="Email" type="email" value={form.email} onChange={set('email')} />
            <TextField label="Телефон" value={form.phone} onChange={set('phone')} />
            <TextField label="Тимчасовий пароль" value={form.password} onChange={set('password')} helperText="Мінімум 8 символів, літера та цифра" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Скасувати</Button>
          <Button variant="contained" disabled={create.isPending} onClick={() => { setError(null); create.mutate(); }}>Створити</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
