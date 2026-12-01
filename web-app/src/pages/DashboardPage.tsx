import { Card, CardActionArea, CardContent, Grid2 as Grid, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { analyticsApi, requestApi } from '../api/endpoints';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { STATUS_COLOR, STATUS_LABEL } from '../utils/labels';
import type { RequestStatus } from '../api/types';
import { RequestTable } from './RequestsPage';
import { useAuth } from '../auth/AuthContext';

function Stat({ label, value, color, onClick }: { label: string; value: number | string; color?: string; onClick?: () => void }) {
  return (
    <Card sx={{ height: '100%', borderTop: 4, borderColor: color ?? 'primary.main' }}>
      <CardActionArea onClick={onClick} disabled={!onClick} sx={{ height: '100%' }}>
        <CardContent>
          <Typography variant="h4" fontWeight={700}>{value}</Typography>
          <Typography color="text.secondary">{label}</Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const dash = useQuery({ queryKey: ['dashboard'], queryFn: analyticsApi.dashboard, refetchInterval: 15000 });
  const queue = useQuery({
    queryKey: ['requests', 'queue-dashboard'], refetchInterval: 15000,
    queryFn: () => requestApi.search({ scope: hasRole('TECHNICIAN') ? 'queue' : undefined, status: hasRole('ADMIN') ? 'SUBMITTED' : '', size: 5 }),
  });
  if (dash.isLoading) return <Loading />;
  if (dash.error) return <ErrorAlert error={dash.error} onRetry={dash.refetch} />;
  const d = dash.data!;
  const statuses = Object.keys(STATUS_LABEL) as RequestStatus[];

  return (
    <Stack spacing={3}>
      <Typography variant="h5" fontWeight={700}>Дашборд</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Нові сьогодні" value={d.newToday} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Активні заявки" value={d.activeRequests} /></Grid>
        <Grid size={{ xs: 6, md: 3 }}>
          <Stat label="Очікують погодження" value={d.awaitingApproval} color={STATUS_COLOR.AWAITING_APPROVAL}
            onClick={() => navigate('/requests?status=AWAITING_APPROVAL')} />
        </Grid>
        <Grid size={{ xs: 6, md: 3 }}><Stat label="Видано за 30 днів" value={d.completedLast30Days} color={STATUS_COLOR.COMPLETED} /></Grid>
      </Grid>
      <Typography variant="h6">Заявки за статусами</Typography>
      <Grid container spacing={1.5}>
        {statuses.map((s) => (
          <Grid key={s} size={{ xs: 6, sm: 4, md: 2 }}>
            <Stat label={STATUS_LABEL[s]} value={d.byStatus[s] ?? 0} color={STATUS_COLOR[s]}
              onClick={() => navigate(`/requests?status=${s}`)} />
          </Grid>
        ))}
      </Grid>
      <Typography variant="h6">Черга нових заявок</Typography>
      {queue.error ? <ErrorAlert error={queue.error} /> :
        <RequestTable rows={queue.data?.content ?? []} loading={queue.isLoading} />}
    </Stack>
  );
}
