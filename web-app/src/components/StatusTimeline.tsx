import { Box, Stack, Typography } from '@mui/material';
import type { StatusHistory } from '../api/types';
import { ROLE_LABEL, STATUS_COLOR, dateTime } from '../utils/labels';

export function StatusTimeline({ items }: { items: StatusHistory[] }) {
  return (
    <Stack spacing={0}>
      {items.map((h, i) => (
        <Box key={h.id} sx={{ display: 'flex', gap: 1.5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: STATUS_COLOR[h.toStatus], mt: 0.5 }} />
            {i < items.length - 1 && <Box sx={{ flex: 1, width: 2, bgcolor: 'divider', minHeight: 24 }} />}
          </Box>
          <Box sx={{ pb: 1.5 }}>
            <Typography variant="body2" fontWeight={600}>{h.toStatusLabel}</Typography>
            <Typography variant="caption" color="text.secondary">
              {dateTime(h.changedAt)} · {h.changedByName} ({ROLE_LABEL[h.changedByRole]})
            </Typography>
            {h.comment && <Typography variant="body2" color="text.secondary">«{h.comment}»</Typography>}
          </Box>
        </Box>
      ))}
    </Stack>
  );
}
