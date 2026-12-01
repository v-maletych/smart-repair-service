import { Box, Button, Card, FormControl, InputAdornment, InputLabel, MenuItem, Select, Stack, Tab, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TableSortLabel, Tabs, TextField, Typography,
  LinearProgress } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import AddIcon from '@mui/icons-material/Add';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { requestApi } from '../api/endpoints';
import type { DeviceType, RequestStatus, RequestSummary } from '../api/types';
import { StatusChip } from '../components/StatusChip';
import { ErrorAlert } from '../components/ErrorAlert';
import { DEVICE_TYPE_LABEL, STATUS_LABEL, dateTime } from '../utils/labels';
import { useAuth } from '../auth/AuthContext';

export function RequestTable({ rows, loading, sort, onSort }: {
  rows: RequestSummary[]; loading?: boolean; sort?: string; onSort?: (field: string) => void;
}) {
  const navigate = useNavigate();
  const [field, dir] = (sort ?? 'createdAt,desc').split(',');
  const head = (key: string, label: string) => onSort ? (
    <TableSortLabel active={field === key} direction={field === key ? (dir as 'asc' | 'desc') : 'desc'}
      onClick={() => onSort(key)}>{label}</TableSortLabel>
  ) : label;
  return (
    <Card>
      {loading && <LinearProgress />}
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{head('number', '№')}</TableCell>
              <TableCell>Пристрій</TableCell>
              <TableCell>Проблема</TableCell>
              <TableCell>Клієнт</TableCell>
              <TableCell>Майстер</TableCell>
              <TableCell>{head('status', 'Статус')}</TableCell>
              <TableCell>{head('createdAt', 'Створено')}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/requests/${r.id}`)}>
                <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{r.number}</TableCell>
                <TableCell>{r.deviceName}<Typography variant="caption" display="block" color="text.secondary">
                  {DEVICE_TYPE_LABEL[r.deviceType]}</Typography></TableCell>
                <TableCell sx={{ maxWidth: 320 }}><Typography variant="body2" noWrap>{r.problemDescription}</Typography></TableCell>
                <TableCell>{r.clientName}</TableCell>
                <TableCell>{r.technicianName ?? '—'}</TableCell>
                <TableCell><StatusChip status={r.status} /></TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{dateTime(r.createdAt)}</TableCell>
              </TableRow>
            ))}
            {!loading && rows.length === 0 && (
              <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Заявок не знайдено</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Card>
  );
}

export function RequestsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') ?? '') as RequestStatus | '';
  const deviceType = (params.get('deviceType') ?? '') as DeviceType | '';
  const scope = params.get('scope') ?? '';
  const sort = params.get('sort') ?? 'createdAt,desc';
  const page = Number(params.get('page') ?? 0);
  const size = Number(params.get('size') ?? 20);
  const [search, setSearch] = useState(params.get('search') ?? '');

  const update = (patch: Record<string, string | number>) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v === '' ? next.delete(k) : next.set(k, String(v))));
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const t = setTimeout(() => { if ((params.get('search') ?? '') !== search) update({ search }); }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const q = useQuery({
    queryKey: ['requests', { status, deviceType, scope, sort, page, size, search: params.get('search') }],
    queryFn: () => requestApi.search({ status, deviceType, scope, sort, page, size, search: params.get('search') ?? '' }),
    placeholderData: keepPreviousData,
    refetchInterval: 15000, // changes made in the mobile app appear without reload
  });

  const onSort = (f: string) => {
    const [cur, dir] = sort.split(',');
    update({ sort: `${f},${cur === f && dir === 'desc' ? 'asc' : 'desc'}` });
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="h5" fontWeight={700}>{user?.role === 'CLIENT' ? 'Мої заявки' : 'Заявки'}</Typography>
        {user?.role === 'CLIENT' && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/requests/new')}>Нова заявка</Button>
        )}
      </Stack>
      {user?.role === 'TECHNICIAN' && (
        <Tabs value={scope} onChange={(_, v) => update({ scope: v })}>
          <Tab value="" label="Усі доступні" />
          <Tab value="queue" label="Черга нових" />
          <Tab value="mine" label="Мої заявки" />
        </Tabs>
      )}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <TextField size="small" placeholder="Пошук: номер, клієнт, модель, опис" value={search}
          onChange={(e) => setSearch(e.target.value)} sx={{ flex: 1 }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> }} />
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel>Статус</InputLabel>
          <Select label="Статус" value={status} onChange={(e) => update({ status: e.target.value })}>
            <MenuItem value="">Усі</MenuItem>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel>Тип пристрою</InputLabel>
          <Select label="Тип пристрою" value={deviceType} onChange={(e) => update({ deviceType: e.target.value })}>
            <MenuItem value="">Усі</MenuItem>
            {Object.entries(DEVICE_TYPE_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>
      <ErrorAlert error={q.error} onRetry={q.refetch} />
      <Box>
        <RequestTable rows={q.data?.content ?? []} loading={q.isFetching} sort={sort} onSort={onSort} />
        <TablePagination component="div" count={q.data?.totalElements ?? 0} page={page} rowsPerPage={size}
          rowsPerPageOptions={[10, 20, 50]} onPageChange={(_, p) => update({ page: p })}
          onRowsPerPageChange={(e) => update({ size: e.target.value })} labelRowsPerPage="На сторінці" />
      </Box>
    </Stack>
  );
}
