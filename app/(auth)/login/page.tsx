'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type SubmitEvent } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import { AuthShell } from '@/components/layout/auth-shell';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { api } from '@/lib/api';

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter your email or username.'),
  password: z.string().min(6, 'Passwords are at least 6 characters.'),
});

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const validation = loginSchema.safeParse(formData);
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const identifier = validation.data.identifier;
      const payload = identifier.includes('@')
        ? { email: identifier, password: formData.password }
        : { username: identifier, password: formData.password };

      const response = await api.login(payload);
      localStorage.setItem('user', JSON.stringify(response.user));
      toast(`Welcome back, ${response.user.name}`);
      router.push('/task-tracker');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Couldn’t log you in. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Log in"
      subtitle="Pick up where you left off."
      footer={
        <>
          New here?{' '}
          <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          id="identifier"
          label="Email or username"
          autoComplete="username"
          autoCapitalize="none"
          required
          value={formData.identifier}
          onChange={(e) => setFormData((p) => ({ ...p, identifier: e.target.value }))}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={formData.password}
          onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
        />
        {error && (
          <p role="alert" className="type-body-md flex items-start gap-2 rounded-shape-md bg-error-container px-4 py-3 text-on-error-container">
            <Icon name="error" size={20} />
            {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn btn-filled btn-lg w-full">
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}
