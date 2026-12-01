import { Button, Card, List, ListItemButton, ListItemText, Stack, Typography, Box } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../api/endpoints';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { dateTime } from '../utils/labels';

export function NotificationsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => notificationApi.list(), refetchInterval: 15000 });
  const refresh = () => { qc.invalidateQueries({ queryKey: ['notifications'] }); qc.invalidateQueries({ queryKey: ['unread'] }); };
  const readAll = useMutation({ mutationFn: notificationApi.readAll, onSuccess: refresh });
  const read = useMutation({ mutationFn: notificationApi.read, onSuccess: refresh });
  return (
    <Stack spacing={2} sx={{ maxWidth: 900, mx: 'auto' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center">
        <Typography variant="h5" fontWeight={700}>Сповіщення</Typography>
        <Button onClick={() => readAll.mutate()}>Позначити всі прочитаними</Button>
      </Stack>
      {q.isLoading && <Loading />}
      <ErrorAlert error={q.error} onRetry={q.refetch} />
      <Card>
        <List>
          {(q.data?.content ?? []).map((n) => (
            <ListItemButton key={n.id} sx={{ bgcolor: n.read ? 'transparent' : 'action.hover' }}
              onClick={() => { if (!n.read) read.mutate(n.id); if (n.requestId) navigate(`/requests/${n.requestId}`); }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: n.read ? 'transparent' : 'primary.main', mr: 2 }} />
              <ListItemText primary={n.title} secondary={<>{n.message}<br />{dateTime(n.createdAt)}</>}
                primaryTypographyProps={{ fontWeight: n.read ? 400 : 700 }} />
            </ListItemButton>
          ))}
          {q.data?.content.length === 0 && <Typography sx={{ p: 2 }} color="text.secondary">Сповіщень немає</Typography>}
        </List>
      </Card>
    </Stack>
  );
}
