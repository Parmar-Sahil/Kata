import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError } from '../api/client';
import { AuthLayout } from '../components/AuthLayout';
import { ErrorAlert, TextField } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import {
  compactErrors,
  emailError,
  MAX_NAME_LENGTH,
  MAX_PASSWORD_BYTES,
  MIN_PASSWORD_LENGTH,
  passwordError,
  requiredError,
  type FieldErrors,
} from '../utils/validation';

type Field = 'name' | 'email' | 'password';

/** Server error codes that belong to a specific field rather than the whole form. */
const FIELD_FOR_ERROR_CODE: Record<string, Field> = { EMAIL_TAKEN: 'email' };

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field: Field) => (value: string) => setForm((current) => ({ ...current, [field]: value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    const found = compactErrors<Field>({
      name:
        requiredError(form.name, 'Name') ??
        (form.name.trim().length > MAX_NAME_LENGTH ? `Name must be at most ${MAX_NAME_LENGTH} characters` : undefined),
      email: emailError(form.email),
      password: passwordError(form.password),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/', { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        const field = FIELD_FOR_ERROR_CODE[error.code];
        if (field) setErrors({ [field]: error.message });
        else if (Object.keys(error.fieldErrors).length > 0) setErrors(error.fieldErrors);
        else setFormError(error.message);
      } else {
        setFormError('Could not create your account. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="It takes less than a minute.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {formError && <ErrorAlert message={formError} />}
        <TextField
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="Asha Patel"
          value={form.name}
          onChange={(e) => update('name')(e.target.value)}
          error={errors.name}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => update('email')(e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => update('password')(e.target.value)}
          error={errors.password}
          hint={`${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_BYTES} characters`}
        />
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
