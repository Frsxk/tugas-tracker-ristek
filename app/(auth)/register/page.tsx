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

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(100, 'Keep your name under 100 characters.'),
  username: z
    .string()
    .trim()
    .min(3, 'Usernames are at least 3 characters.')
    .max(30, 'Usernames are at most 30 characters.')
    .regex(/^[A-Za-z0-9._-]+$/, 'Use only letters, numbers, dots, dashes and underscores.'),
  email: z.email('Enter a valid email address.'),
  password: z
    .string()
    .min(6, 'Use at least 6 characters for your password.')
    // bcrypt on the server reads only the first 72 bytes.
    .refine((value) => new TextEncoder().encode(value).length <= 72, 'Keep your password under 72 characters.'),
});

const fields = [
  { id: 'name', label: 'Full name', type: 'text', autoComplete: 'name' },
  { id: 'username', label: 'Username', type: 'text', autoComplete: 'username' },
  { id: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { id: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', support: 'At least 6 characters' },
] as const;

type FormData = Record<(typeof fields)[number]['id'], string>;

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<FormData>({ name: '', username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const validation = registerSchema.safeParse(formData);
    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setLoading(true);
    try {
      const response = await api.register(validation.data);
      localStorage.setItem('user', JSON.stringify(response.user));
      toast(`Welcome, ${response.user.name}`);
      router.push('/course-management');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Couldn’t create your account. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Add your courses, then your tasks. The countdowns take it from there."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {fields.map((field) => (
          <TextField
            key={field.id}
            id={field.id}
            label={field.label}
            type={field.type}
            autoComplete={field.autoComplete}
            autoCapitalize={field.id === 'name' ? undefined : 'none'}
            support={'support' in field ? field.support : undefined}
            required
            value={formData[field.id]}
            onChange={(e) => setFormData((p) => ({ ...p, [field.id]: e.target.value }))}
          />
        ))}
        {error && (
          <p role="alert" className="type-body-md flex items-start gap-2 rounded-shape-md bg-error-container px-4 py-3 text-on-error-container">
            <Icon name="error" size={20} />
            {error}
          </p>
        )}
        <button type="submit" disabled={loading} className="btn btn-filled btn-lg w-full">
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
