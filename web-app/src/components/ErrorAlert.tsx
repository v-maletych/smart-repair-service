import { Alert, Button } from '@mui/material';
import { errorMessage } from '../api/client';

export function ErrorAlert({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null;
  return (
    <Alert severity="error" sx={{ my: 2 }}
      action={onRetry && <Button color="inherit" size="small" onClick={onRetry}>Повторити</Button>}>
      {errorMessage(error)}
    </Alert>
  );
}
