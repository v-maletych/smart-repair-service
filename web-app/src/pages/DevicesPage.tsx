import { Alert, Box, Button, Card, CardActionArea, CardContent, FormControl, Grid2 as Grid, InputLabel, MenuItem,
  Select, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deviceApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import type { Device, DeviceType } from '../api/types';
import { DEVICE_TYPE_LABEL, date } from '../utils/labels';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';

export function DeviceForm({ onCreated, compact }: { onCreated: (d: Device) => void; compact?: boolean }) {
  const [type, setType] = useState<DeviceType>('PHONE');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serial, setSerial] = useState('');
  const create = useMutation({
    mutationFn: () => deviceApi.create({ deviceType: type, brand, model, serialNumber: serial || undefined }),
    onSuccess: (d) => { setBrand(''); setModel(''); setSerial(''); onCreated(d); },
  });
  return (
    <Stack spacing={1}>
      {create.error && <Alert severity="error">{errorMessage(create.error)}</Alert>}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <FormControl size="small" sx={{ minWidth: 140 }}>
          <InputLabel>Тип</InputLabel>
          <Select label="Тип" value={type} onChange={(e) => setType(e.target.value as DeviceType)}>
            {Object.entries(DEVICE_TYPE_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </Select>
        </FormControl>
        <TextField size="small" label="Бренд" value={brand} onChange={(e) => setBrand(e.target.value)} />
        <TextField size="small" label="Модель" value={model} onChange={(e) => setModel(e.target.value)} />
        {!compact && <TextField size="small" label="Серійний номер" value={serial} onChange={(e) => setSerial(e.target.value)} />}
        <Button variant="outlined" disabled={!brand.trim() || !model.trim() || create.isPending} onClick={() => create.mutate()}>Додати</Button>
      </Stack>
    </Stack>
  );
}

export function DevicesPage() {
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['devices'], queryFn: () => deviceApi.list() });
  return (
    <Stack spacing={2}>
      <Typography variant="h5" fontWeight={700}>Мої пристрої</Typography>
      <Card><CardContent><DeviceForm onCreated={() => q.refetch()} /></CardContent></Card>
      {q.isLoading && <Loading />}
      <ErrorAlert error={q.error} onRetry={q.refetch} />
      <Grid container spacing={2}>
        {(q.data ?? []).map((d) => (
          <Grid key={d.id} size={{ xs: 12, sm: 6, md: 4 }}>
            <Card><CardActionArea onClick={() => navigate(`/devices/${d.id}`)}><CardContent>
              <Typography variant="h6">{d.brand} {d.model}</Typography>
              <Typography color="text.secondary">{DEVICE_TYPE_LABEL[d.deviceType]} · {d.serialNumber ?? 'без S/N'}</Typography>
              <Typography variant="caption" color="text.secondary">Додано {date(d.createdAt)}</Typography>
            </CardContent></CardActionArea></Card>
          </Grid>
        ))}
      </Grid>
      {q.data?.length === 0 && <Box color="text.secondary">Пристроїв ще немає</Box>}
    </Stack>
  );
}
