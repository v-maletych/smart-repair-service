import { Box, Button, Card, CardContent, CardHeader, Grid2 as Grid, List, ListItemButton, ListItemText, Stack,
  Typography } from '@mui/material';
import PrintIcon from '@mui/icons-material/Print';
import { QRCodeSVG } from 'qrcode.react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { deviceApi } from '../api/endpoints';
import { StatusChip } from '../components/StatusChip';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { DEVICE_TYPE_LABEL, date } from '../utils/labels';

/** QR payload scanned by the mobile app: smartrepair://device/{qrToken} → GET /api/devices/qr/{token}. */
export const qrPayload = (token: string) => `smartrepair://device/${token}`;

export function DeviceDetailPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const q = useQuery({ queryKey: ['device', id], queryFn: () => deviceApi.get(id) });
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorAlert error={q.error} onRetry={q.refetch} />;
  const { device: d, repairs } = q.data;
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 5 }}>
        <Card>
          <CardHeader title="QR-етикетка пристрою" action={
            <Button startIcon={<PrintIcon />} onClick={() => window.print()}>Друк</Button>} />
          <CardContent>
            <Box id="qr-label" sx={{ border: '2px dashed', borderColor: 'grey.400', p: 2, display: 'inline-flex', gap: 2, alignItems: 'center' }}>
              <QRCodeSVG value={qrPayload(d.qrToken)} size={140} level="M" />
              <Stack>
                <Typography fontWeight={700}>Smart Repair</Typography>
                <Typography>{d.brand} {d.model}</Typography>
                <Typography variant="body2">S/N: {d.serialNumber ?? '—'}</Typography>
                <Typography variant="body2">Власник: {d.clientName}</Typography>
              </Stack>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Клієнт сканує етикетку в мобільному застосунку, щоб відкрити історію ремонтів.
            </Typography>
          </CardContent>
        </Card>
      </Grid>
      <Grid size={{ xs: 12, md: 7 }}>
        <Card>
          <CardHeader title={`${d.brand} ${d.model}`} subheader={`${DEVICE_TYPE_LABEL[d.deviceType]} · додано ${date(d.createdAt)}`} />
          <CardContent>
            <Typography variant="subtitle2">Історія ремонтів ({repairs.length})</Typography>
            <List>
              {repairs.map((r) => (
                <ListItemButton key={r.requestId} onClick={() => navigate(`/requests/${r.requestId}`)}>
                  <ListItemText primary={`${r.number} · ${date(r.createdAt)}`} secondary={r.problemDescription} />
                  <StatusChip status={r.status} />
                </ListItemButton>
              ))}
            </List>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
