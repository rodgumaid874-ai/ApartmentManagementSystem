import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";
import { supabase } from "@/data/supabaseClient";
import { authErrorMessage } from "@/lib/authMessages";
import { validateNewPassword, PASSWORD_MIN_LENGTH } from "@/lib/password";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type ResetStatus = "checking" | "ready" | "expired" | "unavailable";

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal text-white">
        <Building2 className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-lg font-bold leading-tight text-navy">Tahanan Rentals</p>
        <p className="text-[13px] text-muted">Apartment Management</p>
      </div>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        placeholder="Enter a new password"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="pr-12"
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-muted transition hover:bg-pale hover:text-navy"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<ResetStatus>("checking");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setStatus("unavailable");
      return;
    }

    let active = true;
    const hasRecoveryLink =
      window.location.hash.includes("access_token") || window.location.search.includes("code=");

    const { data: listener } = client.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setStatus("ready");
      }
    });

    client.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data.session) setStatus("ready");
        else if (!hasRecoveryLink) setStatus("expired");
      })
      .catch(() => {
        if (active) setStatus("expired");
      });

    // Supabase removes the recovery token from the URL once it is processed.
    // If no session appears shortly after opening a recovery link, it is stale.
    const timer = window.setTimeout(() => {
      if (active) setStatus((current) => (current === "checking" ? "expired" : current));
    }, 4000);

    return () => {
      active = false;
      listener.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const problem = validateNewPassword(password, confirmation);
    if (problem) {
      setError(problem);
      return;
    }

    const client = supabase;
    if (!client) {
      setError("Password recovery needs a Supabase project.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateError } = await client.auth.updateUser({ password });
      if (updateError) throw updateError;
      // End the recovery session so the administrator signs in with the new password.
      await client.auth.signOut();
      navigate("/login?reset=1", { replace: true });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      setError(authErrorMessage(message, "Could not update the password. Please try again."));
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-pale px-4 py-10 sm:px-8">
      <div className="w-full max-w-md">
        <Brand />

        <section className="mt-8 rounded-card border border-line bg-white p-6 sm:p-8">
          {status === "checking" ? (
            <div className="flex flex-col items-center gap-3 py-6 text-muted">
              <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-royal/30 border-t-royal" />
              <p className="text-sm">Checking your reset link…</p>
            </div>
          ) : null}

          {status === "unavailable" ? (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-warning/10 text-warning-dark">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">Password reset is unavailable</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                This copy is running on sample data. Connect a Supabase project to reset passwords
                by email.
              </p>
              <Button asChild size="lg" className="mt-6 w-full">
                <Link to="/login">Back to sign in</Link>
              </Button>
            </>
          ) : null}

          {status === "expired" ? (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-error/10 text-error">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">This link has expired</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                Password reset links can only be used once and only for a short time. Request a new
                one to continue.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Button asChild size="lg">
                  <Link to="/forgot-password">Request a new link</Link>
                </Button>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-royal hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back to sign in
                </Link>
              </div>
            </>
          ) : null}

          {status === "ready" ? (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-royal/10 text-royal">
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">Choose a new password</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                Use at least {PASSWORD_MIN_LENGTH} characters, including a letter and a number.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <Field
                  label="New password"
                  htmlFor="new-password"
                  hint={`At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`}
                  required
                >
                  <PasswordInput id="new-password" value={password} onChange={setPassword} />
                </Field>

                <Field label="Confirm new password" htmlFor="confirm-password" required>
                  <PasswordInput
                    id="confirm-password"
                    value={confirmation}
                    onChange={setConfirmation}
                  />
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
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  {submitting ? "Updating…" : "Update password"}
                </Button>
              </form>

              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-royal hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to sign in
              </Link>
            </>
          ) : null}
        </section>
      </div>
    </div>
  );
}
