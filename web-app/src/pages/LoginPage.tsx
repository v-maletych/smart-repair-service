import { Alert, Box, Button, Card, CardContent, Link, Stack, TextField, Typography } from '@mui/material';
import BuildCircleIcon from '@mui/icons-material/BuildCircle';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../api/client';

const schema = z.object({
  email: z.string().email('Невірний email'),
  password: z.string().min(1, 'Введіть пароль'),
});
type Form = z.infer<typeof schema>;

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', bgcolor: 'grey.100', p: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 420 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 3 }}>
            <BuildCircleIcon color="primary" fontSize="large" />
            <Typography variant="h5" fontWeight={700}>Smart Repair</Typography>
          </Stack>
          <Typography variant="h6" sx={{ mb: 2 }}>{title}</Typography>
          {children}
        </CardContent>
      </Card>
    </Box>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (f: Form) => {
    setError(null);
    try {
      const user = await login(f.email, f.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from ?? (user.role === 'CLIENT' ? '/requests' : '/'), { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <AuthCard title="Вхід">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Email" type="email" autoComplete="email" {...register('email')}
            error={!!errors.email} helperText={errors.email?.message} />
          <TextField label="Пароль" type="password" autoComplete="current-password" {...register('password')}
            error={!!errors.password} helperText={errors.password?.message} />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>Увійти</Button>
          <Typography variant="body2">
            Немає облікового запису? <Link component={RouterLink} to="/register">Зареєструватися</Link>
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Демо: tech@repair.local / Tech123! · client@repair.local / Client123! · admin@repair.local / Admin123!
          </Typography>
        </Stack>
      </form>
    </AuthCard>
  );
}
