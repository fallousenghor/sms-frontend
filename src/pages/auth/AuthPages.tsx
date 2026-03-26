import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { MessageSquare, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../../api';
import { useAuth } from '../../store/auth';
import { Spinner } from '../../components/ui';

// ── Login ─────────────────────────────────────────────────────────────────────
const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});
type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginForm) {
    try {
      const res = await authApi.login(data.email, data.password);
      login(res.data.data.user, res.data.data.token);
      toast.success(`Bienvenue, ${res.data.data.user.name}!`);
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Erreur de connexion';
      toast.error(msg);
    }
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold text-surface-900 mb-1">Connexion</h1>
      <p className="text-surface-500 text-sm mb-7">Accédez à votre plateforme SMS</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            placeholder="admin@example.com"
            className={errors.email ? 'input-error' : 'input'}
            {...register('email')}
          />
          {errors.email && <p className="error-msg">{errors.email.message}</p>}
        </div>

        <div>
          <label className="label">Mot de passe</label>
          <div className="relative">
            <input
              type={showPwd ? 'text' : 'password'}
              placeholder="••••••••"
              className={`${errors.password ? 'input-error' : 'input'} pr-10`}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPwd(v => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
            >
              {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.password && <p className="error-msg">{errors.password.message}</p>}
        </div>

        <button type="submit" className="btn-primary w-full justify-center py-2.5" disabled={isSubmitting}>
          {isSubmitting ? <Spinner size={16} className="text-white" /> : null}
          Se connecter
        </button>
      </form>

      <p className="text-center text-sm text-surface-500 mt-6">
        Pas de compte ?{' '}
        <Link to="/register" className="text-brand-600 font-semibold hover:underline">
          Créer un compte
        </Link>
      </p>
    </AuthShell>
  );
}

// ── Register ──────────────────────────────────────────────────────────────────
const registerSchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  email: z.string().email('Email invalide'),
  password: z.string().min(8, 'Minimum 8 caractères'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: 'Les mots de passe ne correspondent pas',
  path: ['confirmPassword'],
});
type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  async function onSubmit(data: RegisterForm) {
    try {
      const res = await authApi.register(data.name, data.email, data.password);
      login(res.data.data.user, res.data.data.token);
      toast.success('Compte créé avec succès!');
      navigate('/');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Erreur lors de la création';
      toast.error(msg);
    }
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold text-surface-900 mb-1">Créer un compte</h1>
      <p className="text-surface-500 text-sm mb-7">Rejoignez la plateforme SMS Bulk</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="label">Nom complet</label>
          <input type="text" placeholder="Jean Dupont" className={errors.name ? 'input-error' : 'input'} {...register('name')} />
          {errors.name && <p className="error-msg">{errors.name.message}</p>}
        </div>
        <div>
          <label className="label">Email</label>
          <input type="email" placeholder="jean@example.com" className={errors.email ? 'input-error' : 'input'} {...register('email')} />
          {errors.email && <p className="error-msg">{errors.email.message}</p>}
        </div>
        <div>
          <label className="label">Mot de passe</label>
          <div className="relative">
            <input
              type={showPwd ? 'text' : 'password'}
              placeholder="Min. 8 caractères"
              className={`${errors.password ? 'input-error' : 'input'} pr-10`}
              {...register('password')}
            />
            <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400">
              {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          {errors.password && <p className="error-msg">{errors.password.message}</p>}
        </div>
        <div>
          <label className="label">Confirmer le mot de passe</label>
          <input type="password" placeholder="••••••••" className={errors.confirmPassword ? 'input-error' : 'input'} {...register('confirmPassword')} />
          {errors.confirmPassword && <p className="error-msg">{errors.confirmPassword.message}</p>}
        </div>

        <button type="submit" className="btn-primary w-full justify-center py-2.5" disabled={isSubmitting}>
          {isSubmitting && <Spinner size={16} className="text-white" />}
          Créer mon compte
        </button>
      </form>

      <p className="text-center text-sm text-surface-500 mt-6">
        Déjà un compte ?{' '}
        <Link to="/login" className="text-brand-600 font-semibold hover:underline">Se connecter</Link>
      </p>
    </AuthShell>
  );
}

// ── Shared auth shell ─────────────────────────────────────────────────────────
function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Left decorative panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-brand-950 p-12">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-brand-500 rounded-xl flex items-center justify-center">
            <MessageSquare size={18} className="text-white" />
          </div>
          <span className="text-white font-bold text-lg">SMS Bulk</span>
        </div>

        <div className="space-y-6">
          <h2 className="text-4xl font-bold text-white leading-tight">
            Atteignez tous<br />vos clients en<br />
            <span className="text-brand-400">un seul clic.</span>
          </h2>
          <p className="text-brand-300 text-base leading-relaxed max-w-sm">
            Envoyez des SMS groupés, gérez vos contacts et analysez vos campagnes — le tout depuis une seule plateforme.
          </p>

          {/* Stats pills */}
          <div className="flex gap-3 flex-wrap">
            {[
              { label: 'Taux de livraison', value: '98%' },
              { label: 'Clients gérés', value: '10K+' },
              { label: 'SMS envoyés', value: '1M+' },
            ].map(s => (
              <div key={s.label} className="bg-brand-900 rounded-xl px-4 py-2.5">
                <p className="text-brand-300 text-xs">{s.label}</p>
                <p className="text-white font-bold text-lg num">{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="text-brand-700 text-xs">© 2025 SMS Bulk. Tous droits réservés.</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-brand-600 rounded-xl flex items-center justify-center">
              <MessageSquare size={15} className="text-white" />
            </div>
            <span className="font-bold text-surface-900">SMS Bulk</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
