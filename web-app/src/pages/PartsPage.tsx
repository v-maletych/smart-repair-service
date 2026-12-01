import { Alert, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography, FormControlLabel, Switch } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { partApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import type { Part } from '../api/types';
import { money } from '../utils/labels';
import { useAuth } from '../auth/AuthContext';
import { ErrorAlert } from '../components/ErrorAlert';

type Draft = { sku: string; name: string; compatibleWith: string; unitPrice: string; stockQuantity: string; version?: number };
const empty: Draft = { sku: '', name: '', compatibleWith: '', unitPrice: '', stockQuantity: '0' };

export function PartsPage() {
  const { hasRole } = useAuth();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<{ id?: number; draft: Draft } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['parts', search, showInactive, page], placeholderData: keepPreviousData,
    queryFn: () => partApi.search({ search, active: showInactive ? undefined : true, page, size: 20 }) });

  const save = useMutation({
    mutationFn: ({ id, draft }: { id?: number; draft: Draft }) => {
      const body = { sku: draft.sku, name: draft.name, compatibleWith: draft.compatibleWith || undefined,
        unitPrice: Number(draft.unitPrice), stockQuantity: Number(draft.stockQuantity), version: draft.version };
      return id ? partApi.update(id, body) : partApi.create(body);
    },
    onSuccess: () => { setEditing(null); qc.invalidateQueries({ queryKey: ['parts'] }); },
    onError: (e) => setError(errorMessage(e)),
  });
  const toggle = useMutation({
    mutationFn: async (p: Part) => { if (p.active) await partApi.deactivate(p.id); else await partApi.activate(p.id); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parts'] }),
    onError: (e) => setError(errorMessage(e)),
  });
  const d = editing?.draft;
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setEditing((x) => x && { ...x, draft: { ...x.draft, [k]: e.target.value } });

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5" fontWeight={700}>Склад запчастин</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setError(null); setEditing({ draft: empty }); }}>Додати</Button>
      </Stack>
      <Stack direction="row" spacing={2} alignItems="center">
        <TextField size="small" placeholder="Пошук: назва, SKU, сумісність" value={search} sx={{ flex: 1 }}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }} />
        <FormControlLabel control={<Switch checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />} label="Показати неактивні" />
      </Stack>
      {error && !editing && <Alert severity="error" onClose={() => setError(null)}>{error}</Alert>}
      <ErrorAlert error={q.error} onRetry={q.refetch} />
      <Card>
        <TableContainer>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>SKU</TableCell><TableCell>Назва</TableCell><TableCell>Сумісність</TableCell>
              <TableCell align="right">Ціна</TableCell><TableCell align="right">На складі</TableCell>
              <TableCell align="right">Резерв</TableCell><TableCell align="right">Доступно</TableCell><TableCell /><TableCell />
            </TableRow></TableHead>
            <TableBody>
              {(q.data?.content ?? []).map((p) => (
                <TableRow key={p.id} sx={{ opacity: p.active ? 1 : 0.5 }}>
                  <TableCell>{p.sku}</TableCell><TableCell>{p.name}</TableCell><TableCell>{p.compatibleWith ?? '—'}</TableCell>
                  <TableCell align="right">{money(p.unitPrice)}</TableCell>
                  <TableCell align="right">{p.stockQuantity}</TableCell>
                  <TableCell align="right">{p.reservedQuantity}</TableCell>
                  <TableCell align="right">
                    <Chip size="small" label={p.availableQuantity} color={p.availableQuantity === 0 ? 'error' : p.availableQuantity < 3 ? 'warning' : 'default'} />
                  </TableCell>
                  <TableCell>
                    <Button size="small" onClick={() => { setError(null); setEditing({ id: p.id, draft: { sku: p.sku, name: p.name,
                      compatibleWith: p.compatibleWith ?? '', unitPrice: String(p.unitPrice), stockQuantity: String(p.stockQuantity), version: p.version } }); }}>
                      Редагувати</Button>
                  </TableCell>
                  <TableCell>
                    {hasRole('ADMIN') && <Button size="small" color={p.active ? 'error' : 'primary'} onClick={() => toggle.mutate(p)}>
                      {p.active ? 'Деактивувати' : 'Активувати'}</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination component="div" count={q.data?.totalElements ?? 0} page={page} rowsPerPage={20}
          rowsPerPageOptions={[20]} onPageChange={(_, p) => setPage(p)} />
      </Card>
      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.id ? 'Редагувати запчастину' : 'Нова запчастина'}</DialogTitle>
        {d && <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="SKU *" value={d.sku} onChange={set('sku')} />
            <TextField label="Назва *" value={d.name} onChange={set('name')} />
            <TextField label="Сумісність" value={d.compatibleWith} onChange={set('compatibleWith')} />
            <Stack direction="row" spacing={2}>
              <TextField label="Ціна, ₴ *" type="number" value={d.unitPrice} onChange={set('unitPrice')} inputProps={{ min: 0 }} />
              <TextField label="Кількість *" type="number" value={d.stockQuantity} onChange={set('stockQuantity')} inputProps={{ min: 0 }} />
            </Stack>
          </Stack>
        </DialogContent>}
        <DialogActions>
          <Button onClick={() => setEditing(null)}>Скасувати</Button>
          <Button variant="contained" disabled={!d?.sku.trim() || !d?.name.trim() || d?.unitPrice === '' || Number(d?.unitPrice) < 0
            || Number(d?.stockQuantity) < 0 || save.isPending} onClick={() => { setError(null); editing && save.mutate(editing); }}>Зберегти</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
