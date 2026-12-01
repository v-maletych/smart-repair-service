import { Card, CardContent, CardHeader, FormControl, Grid2 as Grid, InputLabel, MenuItem, Select, Stack, Table,
  TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsApi } from '../api/endpoints';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { DEVICE_TYPE_LABEL, FAULT_LABEL, money } from '../utils/labels';
import type { DeviceType, FaultCategory } from '../api/types';

const COLORS = ['#1565c0', '#2e7d32', '#ed6c02', '#7b1fa2', '#00897b', '#c62828', '#5d4037', '#455a64', '#f9a825', '#6d4c41', '#0097a7'];
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

function Kpi({ label, value }: { label: string; value: string | number }) {
  return (
    <Card sx={{ height: '100%' }}><CardContent>
      <Typography variant="h4" fontWeight={700}>{value}</Typography>
      <Typography color="text.secondary">{label}</Typography>
    </CardContent></Card>
  );
}

export function AnalyticsPage() {
  const [from, setFrom] = useState(isoDay(new Date(Date.now() - 180 * 86400000)));
  const [to, setTo] = useState(isoDay(new Date()));
  const [deviceType, setDeviceType] = useState('');
  const q = useQuery({
    queryKey: ['analytics', from, to, deviceType],
    queryFn: () => analyticsApi.failures({
      from: from ? new Date(from).toISOString() : undefined,
      to: to ? new Date(new Date(to).getTime() + 86400000).toISOString() : undefined,
      deviceType,
    }),
  });
  const a = q.data;
  const byCategory = (a?.byCategory ?? []).map((c) => ({ name: FAULT_LABEL[c.key as FaultCategory] ?? c.key, count: c.count }));
  const byType = (a?.byDeviceType ?? []).map((c) => ({ name: DEVICE_TYPE_LABEL[c.key as DeviceType] ?? c.key, value: c.count }));

  return (
    <Stack spacing={2}>
      <Typography variant="h5" fontWeight={700}>Аналітика несправностей</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <TextField size="small" type="date" label="З" value={from} onChange={(e) => setFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
        <TextField size="small" type="date" label="По" value={to} onChange={(e) => setTo(e.target.value)} InputLabelProps={{ shrink: true }} />
        <FormControl size="small" sx={{ minWidth: 180 }}>
          <InputLabel>Тип пристрою</InputLabel>
          <Select label="Тип пристрою" value={deviceType} onChange={(e) => setDeviceType(e.target.value)}>
            <MenuItem value="">Усі</MenuItem>
            {Object.entries(DEVICE_TYPE_LABEL).map(([k, v]) => <MenuItem key={k} value={k}>{v}</MenuItem>)}
          </Select>
        </FormControl>
      </Stack>
      <ErrorAlert error={q.error} onRetry={q.refetch} />
      {q.isLoading && <Loading />}
      {a && (
        <>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 2.4 }}><Kpi label="Діагностовано" value={a.totalDiagnosed} /></Grid>
            <Grid size={{ xs: 6, md: 2.4 }}><Kpi label="Відремонтовано" value={a.completedRepairs} /></Grid>
            <Grid size={{ xs: 6, md: 2.4 }}><Kpi label="Сер. час ремонту" value={a.avgRepairHours != null ? `${a.avgRepairHours} год` : '—'} /></Grid>
            <Grid size={{ xs: 6, md: 2.4 }}><Kpi label="Погоджено кошторисів" value={a.approvalRate != null ? `${a.approvalRate}%` : '—'} /></Grid>
            <Grid size={{ xs: 12, md: 2.4 }}><Kpi label="Середній чек" value={money(a.avgApprovedAmount)} /></Grid>
          </Grid>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 7 }}>
              <Card><CardHeader title="Несправності за категоріями" /><CardContent sx={{ height: 320 }}>
                <ResponsiveContainer>
                  <BarChart data={byCategory} layout="vertical" margin={{ left: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={150} /><Tooltip />
                    <Bar dataKey="count" name="Кількість" fill="#1565c0" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Card><CardHeader title="За типом пристрою" /><CardContent sx={{ height: 320 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={byType} dataKey="value" nameKey="name" outerRadius={110} label>
                      {byType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, md: 7 }}>
              <Card><CardHeader title="Динаміка звернень по місяцях" /><CardContent sx={{ height: 280 }}>
                <ResponsiveContainer>
                  <LineChart data={a.categoryByMonth.map((m) => ({ month: m.key, count: m.count }))}>
                    <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip />
                    <Line type="monotone" dataKey="count" name="Діагностик" stroke="#2e7d32" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent></Card>
            </Grid>
            <Grid size={{ xs: 12, md: 5 }}>
              <Card><CardHeader title="Бренди та запчастини" /><CardContent>
                <Table size="small">
                  <TableHead><TableRow><TableCell>Бренд</TableCell><TableCell align="right">Несправностей</TableCell></TableRow></TableHead>
                  <TableBody>{a.byBrand.map((b) => <TableRow key={b.key}><TableCell>{b.key}</TableCell><TableCell align="right">{b.count}</TableCell></TableRow>)}</TableBody>
                </Table>
                <Typography variant="subtitle2" sx={{ mt: 2 }}>Топ запчастин (погоджені кошториси)</Typography>
                <Table size="small">
                  <TableBody>{a.topParts.map((p) => <TableRow key={p.sku}><TableCell>{p.name}</TableCell><TableCell align="right">{p.quantity} шт.</TableCell></TableRow>)}</TableBody>
                </Table>
              </CardContent></Card>
            </Grid>
          </Grid>
        </>
      )}
    </Stack>
  );
}
