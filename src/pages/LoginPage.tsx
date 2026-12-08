import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LayoutList,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/data/AuthProvider";
import { SAMPLE_ADMIN } from "@/lib/sample-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";

export function LoginPage() {
  const { user, signIn, mode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const from = (location.state as { from?: string } | null)?.from ?? "/";
  const passwordUpdated = searchParams.get("reset") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={from} replace />;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(from, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-pale lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-royal px-12 py-12 text-white lg:flex">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-eggplant/25"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <Building2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold leading-tight">Tahanan Rentals</p>
            <p className="text-sm text-white/75">Apartment Management</p>
          </div>
        </div>

        <div className="relative max-w-lg">
          <h1 className="text-balance text-4xl font-bold leading-tight">
            Your notebook, made easier to read and search.
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-white/85">
            Keep every room, tenant and monthly payment in one calm, clear place — with the totals
            already added up for you.
          </p>

          <ul className="mt-8 space-y-4 text-[15px] text-white/90">
            {[
              { icon: LayoutList, text: "See which rooms are free or occupied at a glance." },
              { icon: Wallet, text: "Record full or partial rent and the balance updates itself." },
              { icon: ShieldCheck, text: "Payment history is kept safely, even after a tenant leaves." },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-white/70">
          Built for a small family-run apartment business · Philippine peso
        </p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal text-white">
              <Building2 className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-bold leading-tight text-navy">Tahanan Rentals</p>
              <p className="text-[13px] text-muted">Apartment Management</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-navy">Welcome back</h2>
          <p className="mt-1 text-[15px] text-muted">
            Sign in to manage rooms, tenants and monthly rent.
          </p>

          {passwordUpdated ? (
            <div
              role="status"
              className="mt-5 flex items-start gap-2 rounded-lg border border-success/25 bg-success/5 px-3.5 py-3 text-sm font-medium text-success"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Your password has been updated. Sign in with your new password.
            </div>
          ) : null}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <Field label="Email address" htmlFor="email" required>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="admin@tahanan.ph"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </Field>

            <Field label="Password" htmlFor="password" required>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted transition hover:bg-pale hover:text-navy"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-royal hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </Field>

            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-error/25 bg-error/5 px-3.5 py-3 text-sm font-medium text-error"
              >
                {error}
              </div>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={submitting}>
              <KeyRound className="h-5 w-5" aria-hidden="true" />
              {submitting ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          {mode === "sample" ? (
            <div className="mt-6 rounded-card border border-royal/20 bg-white p-4">
              <p className="text-sm font-semibold text-navy">Sample data preview</p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">
                This copy is running on demo records. Sign in with the sample administrator
                account below.
              </p>
              <dl className="mt-3 space-y-1 text-[13px] text-navy">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Email</dt>
                  <dd className="font-medium">{SAMPLE_ADMIN.email}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Password</dt>
                  <dd className="font-medium">{SAMPLE_ADMIN.password}</dd>
                </div>
              </dl>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-3 w-full"
                onClick={() => {
                  setEmail(SAMPLE_ADMIN.email);
                  setPassword(SAMPLE_ADMIN.password);
                  setError(null);
                }}
              >
                Fill sample login details
              </Button>
            </div>
          ) : null}

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-[13px] text-muted">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Administrator access only. Records are protected.
          </p>
        </div>
      </section>
    </div>
  );
}
