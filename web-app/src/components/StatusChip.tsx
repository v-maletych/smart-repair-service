import { Chip } from '@mui/material';
import type { RequestStatus } from '../api/types';
import { STATUS_COLOR, STATUS_LABEL } from '../utils/labels';

export function StatusChip({ status, size = 'small' }: { status: RequestStatus; size?: 'small' | 'medium' }) {
  return (
    <Chip size={size} label={STATUS_LABEL[status]}
      sx={{ bgcolor: STATUS_COLOR[status], color: '#fff', fontWeight: 600 }} />
  );
}
