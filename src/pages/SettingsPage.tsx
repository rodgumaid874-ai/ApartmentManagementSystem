import { useState } from "react";
import type { FormEvent } from "react";
import {
  Building2,
  CheckCircle2,
  Database,
  FlaskConical,
  Info,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/data/AuthProvider";
import { useData } from "@/data/DataProvider";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/shared/PageHeader";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";

export function SettingsPage() {
  const { user, signOut, updateLocalUser } = useAuth();
  const { data, mode: dataMode, updateProfile, resetSampleData } = useData();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please enter the administrator's name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!user) return;

    setSaving(true);
    try {
      await updateProfile(user.id, { full_name: fullName.trim(), email: email.trim() });
      updateLocalUser({ full_name: fullName.trim(), email: email.trim() });
      toast({ title: "Profile saved", description: "The administrator details were updated." });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the profile.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    try {
      await resetSampleData();
      toast({
        title: "Sample data restored",
        description: "The demo rooms, tenants and payments have been reset to their starting state.",
      });
      setResetOpen(false);
    } catch (caught) {
      toast({
        title: "Could not reset sample data",
        description: caught instanceof Error ? caught.message : undefined,
        variant: "error",
      });
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Settings"
        description="Your administrator details, the data source, and how this app is set up."
      />

      <div className="space-y-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Administrator profile</CardTitle>
              <p className="mt-1 text-sm text-muted">
                This name is shown in the app and saved with every payment you record.
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-muted" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4" noValidate>
              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-error/25 bg-error/5 px-3.5 py-3 text-sm text-error"
                >
                  {error}
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="settings-name" required>
                  <Input
                    id="settings-name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </Field>
                <Field
                  label="Email address"
                  htmlFor="settings-email"
                  required
                  hint={
                    dataMode === "supabase"
                      ? "Changing this does not change the sign-in email. Update that in Supabase Auth."
                      : "Used as your sign-in email for this preview."
                  }
                >
                  <Input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {saving ? "Saving…" : "Save profile"}
                </Button>
                <Button type="button" variant="secondary" onClick={() => void signOut()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Log out
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Data source</CardTitle>
              <p className="mt-1 text-sm text-muted">
                Where the rooms, tenants and payments are saved right now.
              </p>
            </div>
            {dataMode === "supabase" ? (
              <Badge className="border-success/20 bg-success/10 text-success">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Supabase connected
              </Badge>
            ) : (
              <Badge className="border-warning/30 bg-warning/10 text-warning-dark">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Sample data
              </Badge>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {dataMode === "sample" ? (
              <>
                <div className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-[15px] leading-relaxed text-warning-deeper">
                  <p className="font-semibold">This app is showing sample records.</p>
                  <p className="mt-1 text-[14px]">
                    They are stored in this browser so you can try every feature. They are not the
                    owner's real records, and they do not leave this device.
                  </p>
                </div>

                <div className="space-y-3 text-[15px] leading-relaxed text-navy">
                  <p className="font-medium">To switch to the real database:</p>
                  <ol className="list-decimal space-y-2 pl-5 text-[14px] text-muted">
                    <li>
                      Create a project at{" "}
                      <span className="font-medium text-navy">supabase.com</span>.
                    </li>
                    <li>
                      Run the SQL in{" "}
                      <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                        supabase/schema.sql
                      </code>{" "}
                      in the Supabase SQL editor. It creates the tables, indexes, constraints, views
                      and Row Level Security policies.
                    </li>
                    <li>
                      Create the administrator login under Supabase{" "}
                      <span className="font-medium text-navy">Authentication → Users</span>. The
                      database trigger creates the matching profile row.
                    </li>
                    <li>
                      Copy{" "}
                      <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                        .env.example
                      </code>{" "}
                      to{" "}
                      <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                        .env
                      </code>{" "}
                      and fill in your project URL and publishable key (older projects: the anon
                      key), then restart the app.
                    </li>
                  </ol>
                  <pre className="overflow-x-auto rounded-lg bg-navy px-4 py-3 text-[13px] leading-relaxed text-white">
{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-key`}
                  </pre>
                  <p className="text-[13px] text-muted">
                    Only the public publishable key (or the legacy anon key) belongs in the browser.
                    Never put the secret or service-role key in this project — Row Level Security
                    protects the records instead.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
                  <Button variant="secondary" onClick={() => setResetOpen(true)}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Reset sample data
                  </Button>
                  <span className="text-[13px] text-muted">
                    Restores the demo rooms, tenants and payments.
                  </span>
                </div>
              </>
            ) : (
              <div className="space-y-3 text-[15px] leading-relaxed text-navy">
                <p className="flex items-center gap-2 text-success">
                  <Database className="h-4 w-4" aria-hidden="true" />
                  <span className="font-medium">Records are being read from and saved to Supabase.</span>
                </p>
                <p className="text-[14px] text-muted">
                  Every table is protected by Row Level Security, so only a signed-in administrator
                  can read or change rental records.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Application details</CardTitle>
              <p className="mt-1 text-sm text-muted">How this workspace is currently set up.</p>
            </div>
            <Info className="h-5 w-5 text-muted" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
                  Currency
                </dt>
                <dd className="mt-1 text-[15px] text-navy">Philippine peso (₱)</dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
                  Dates
                </dt>
                <dd className="mt-1 text-[15px] text-navy">Month day, year (December 8, 2026)</dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
                  Rooms on record
                </dt>
                <dd className="mt-1 flex items-center gap-2 text-[15px] text-navy">
                  <Building2 className="h-4 w-4 text-muted" aria-hidden="true" />
                  {data.rooms.length}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
                  Tenants on record
                </dt>
                <dd className="mt-1 flex items-center gap-2 text-[15px] text-navy">
                  <Users className="h-4 w-4 text-muted" aria-hidden="true" />
                  {data.tenants.length}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
                  Payment transactions
                </dt>
                <dd className="mt-1 flex items-center gap-2 text-[15px] text-navy">
                  <Wallet className="h-4 w-4 text-muted" aria-hidden="true" />
                  {data.payments.length}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
                  Version
                </dt>
                <dd className="mt-1 text-[15px] text-navy">1.0.0</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset the sample data?"
        description="This replaces the demo rooms, tenants, agreements and payments with the original sample set. Any changes you made while trying the app will be lost. This does not touch a real database."
        confirmLabel="Reset sample data"
        variant="danger"
        busy={resetting}
        onConfirm={handleReset}
      />
    </div>
  );
}
