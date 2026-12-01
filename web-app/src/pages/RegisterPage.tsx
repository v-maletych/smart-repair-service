import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../api/client';
import { AuthCard } from './LoginPage';

export const passwordRule = z.string().regex(/^(?=.*[A-Za-z])(?=.*\d).{8,100}$/,
  'Мінімум 8 символів, літера та цифра');
export const phoneRule = z.string().regex(/^\+?[0-9 ()-]{7,20}$/, 'Невірний номер').optional().or(z.literal(''));

const schema = z.object({
  fullName: z.string().trim().min(2, 'Мінімум 2 символи').max(150),
  email: z.string().email('Невірний email'),
  phone: phoneRule,
  password: passwordRule,
  confirm: z.string(),
}).refine((f) => f.password === f.confirm, { path: ['confirm'], message: 'Паролі не збігаються' });
type Form = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) });

  const onSubmit = async (f: Form) => {
    setError(null);
    try {
      await signUp({ email: f.email, password: f.password, fullName: f.fullName, phone: f.phone || undefined });
      navigate('/requests', { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <AuthCard title="Реєстрація клієнта">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="Ім'я та прізвище" {...register('fullName')} error={!!errors.fullName} helperText={errors.fullName?.message} />
          <TextField label="Email" type="email" {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
          <TextField label="Телефон" placeholder="+380..." {...register('phone')} error={!!errors.phone} helperText={errors.phone?.message} />
          <TextField label="Пароль" type="password" {...register('password')} error={!!errors.password}
            helperText={errors.password?.message ?? 'Мінімум 8 символів, літера та цифра'} />
          <TextField label="Повторіть пароль" type="password" {...register('confirm')} error={!!errors.confirm} helperText={errors.confirm?.message} />
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>Зареєструватися</Button>
          <Typography variant="body2">Вже є обліковий запис? <Link component={RouterLink} to="/login">Увійти</Link></Typography>
        </Stack>
      </form>
    </AuthCard>
  );
}
