import { Alert, Box, Button, Card, CardContent, Chip, FormControl, InputLabel, MenuItem, Select, Stack, TextField,
  Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deviceApi, requestApi } from '../api/endpoints';
import { errorMessage } from '../api/client';
import { DeviceForm } from './DevicesPage';

export function NewRequestPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const devices = useQuery({ queryKey: ['devices'], queryFn: () => deviceApi.list() });
  const [deviceId, setDeviceId] = useState<number | ''>('');
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('APP');
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const submit = useMutation({
    mutationFn: async () => {
      const r = await requestApi.create({ deviceId: Number(deviceId), problemDescription: description, contactPreference: contact });
      const failed: string[] = [];
      for (const f of files) {
        try { await requestApi.upload(r.id, f); } catch (e) { failed.push(`${f.name}: ${errorMessage(e)}`); }
      }
      return { r, failed };
    },
    onSuccess: ({ r, failed }) => {
      qc.invalidateQueries({ queryKey: ['requests'] });
      navigate(`/requests/${r.id}`, { state: { uploadErrors: failed } });
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const tooShort = description.trim().length < 10;
  return (
    <Card sx={{ maxWidth: 720, mx: 'auto' }}>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={700}>Нова заявка на ремонт</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <FormControl fullWidth>
            <InputLabel>Пристрій *</InputLabel>
            <Select label="Пристрій *" value={deviceId} onChange={(e) => setDeviceId(e.target.value as number)}>
              {(devices.data ?? []).map((d) => <MenuItem key={d.id} value={d.id}>{d.brand} {d.model} {d.serialNumber && `(${d.serialNumber})`}</MenuItem>)}
            </Select>
          </FormControl>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>Немає потрібного пристрою? Додайте його:</Typography>
            <DeviceForm compact onCreated={(d) => { qc.invalidateQueries({ queryKey: ['devices'] }); setDeviceId(d.id); }} />
          </Box>
          <TextField label="Опис проблеми *" multiline minRows={4} value={description} onChange={(e) => setDescription(e.target.value)}
            error={description.length > 0 && tooShort} helperText={`${description.trim().length}/2000, мінімум 10 символів`}
            inputProps={{ maxLength: 2000 }} />
          <FormControl>
            <InputLabel>Зв'язок</InputLabel>
            <Select label="Зв'язок" value={contact} onChange={(e) => setContact(e.target.value)}>
              <MenuItem value="APP">Сповіщення в застосунку</MenuItem>
              <MenuItem value="PHONE">Телефон</MenuItem>
              <MenuItem value="EMAIL">Email</MenuItem>
            </Select>
          </FormControl>
          <Box>
            <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png"
              onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [])].slice(0, 5)); e.target.value = ''; }} />
            <Button variant="outlined" onClick={() => input.current?.click()} disabled={files.length >= 5}>Додати фото (до 5)</Button>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
              {files.map((f, i) => <Chip key={i} label={f.name} onDelete={() => setFiles(files.filter((_, j) => j !== i))} />)}
            </Stack>
          </Box>
          <Button variant="contained" size="large" disabled={!deviceId || tooShort || submit.isPending} onClick={() => submit.mutate()}>
            Надіслати заявку
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
