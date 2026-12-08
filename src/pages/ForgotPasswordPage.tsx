import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Building2, CheckCircle2, Mail } from "lucide-react";
import { supabase } from "@/data/supabaseClient";
import { authErrorMessage } from "@/lib/authMessages";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    const address = email.trim();
    if (!EMAIL_PATTERN.test(address)) {
      setError("Enter a valid email address.");
      return;
    }

    const client = supabase;
    if (!client) {
      setError("Password recovery needs a Supabase project. This copy is running on sample data.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: resetError } = await client.auth.resetPasswordForEmail(address, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "";
      setError(authErrorMessage(message, "Could not send the reset email. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-pale px-4 py-10 sm:px-8">
      <div className="w-full max-w-md">
        <Brand />

        <section className="mt-8 rounded-card border border-line bg-white p-6 sm:p-8">
          {sent ? (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-success/10 text-success">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">Check your email</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                If an administrator account uses{" "}
                <span className="font-semibold text-navy">{email.trim()}</span>, a password reset
                link is on its way. Open the link on this device to choose a new password.
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                The email can take a minute to arrive. Check the spam folder if you do not see it.
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <Button asChild size="lg">
                  <Link to="/login">Back to sign in</Link>
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setSent(false);
                    setError(null);
                  }}
                >
                  Use a different email
                </Button>
              </div>
            </>
          ) : (
            <>
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-royal/10 text-royal">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-2xl font-bold text-navy">Forgot your password?</h1>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">
                Enter the email address you use to sign in. We will send a link for choosing a new
                password.
              </p>

              {!supabase ? (
                <div className="mt-5 rounded-lg border border-warning/30 bg-warning/5 px-3.5 py-3 text-[13px] leading-relaxed text-warning-dark">
                  This copy is running on sample data, so reset emails cannot be sent. Connect a
                  Supabase project to use password recovery.
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <Field label="Email address" htmlFor="reset-email" required>
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="username"
                    placeholder="admin@tahanan.ph"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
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
                  <Mail className="h-5 w-5" aria-hidden="true" />
                  {submitting ? "Sending…" : "Send reset link"}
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
          )}
        </section>
      </div>
    </div>
  );
}
