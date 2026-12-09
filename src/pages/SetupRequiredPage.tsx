import { Building2, Database, ShieldCheck } from "lucide-react";

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-royal/10 text-sm font-bold text-royal">
        {number}
      </span>
      <div className="space-y-1.5">
        <p className="font-semibold text-navy">{title}</p>
        <div className="text-[14px] leading-relaxed text-muted">{children}</div>
      </div>
    </li>
  );
}

export function SetupRequiredPage() {
  return (
    <div className="min-h-screen bg-pale px-4 py-10 sm:px-8">
      <div className="mx-auto w-full max-w-2xl">
        <header className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-royal text-white">
            <Building2 className="h-7 w-7" aria-hidden="true" />
          </span>
          <div>
            <p className="text-lg font-bold leading-tight text-navy">Tahanan Rentals</p>
            <p className="text-sm text-muted">Apartment Management</p>
          </div>
        </header>

        <section className="mt-8 rounded-card border border-line bg-white p-6 sm:p-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-royal/10 text-royal">
            <Database className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-navy">Connect your Supabase project</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">
            This copy is not connected to a database yet, so there is nothing to sign in to. Follow
            these steps once, then reload the page.
          </p>

          <ol className="mt-6 space-y-5">
            <Step number={1} title="Create the tables">
              Create a project at supabase.com, open the SQL Editor and run{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                supabase/schema.sql
              </code>{" "}
              from this repository. It adds the tables, constraints, indexes and Row Level Security
              policies.
            </Step>

            <Step number={2} title="Create the administrator">
              Add the owner's login under <strong className="text-navy">Authentication → Users</strong>,
              then promote it in the SQL Editor:
              <code className="mt-1.5 block overflow-x-auto rounded bg-pale px-2.5 py-2 font-mono text-[12.5px] leading-relaxed text-navy">
                update public.users set is_admin = true where email = 'owner@example.com';
              </code>
            </Step>

            <Step number={3} title="Allow the reset link">
              In <strong className="text-navy">Authentication → URL Configuration</strong>, set the
              Site URL to this app and add{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                https://your-domain/reset-password
              </code>{" "}
              (and{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                http://localhost:3000/reset-password
              </code>{" "}
              for local work) to the Redirect URLs.
            </Step>

            <Step number={4} title="Add the environment variables">
              Copy{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                .env.example
              </code>{" "}
              to{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                .env
              </code>{" "}
              and fill in{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                VITE_SUPABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                VITE_SUPABASE_PUBLISHABLE_KEY
              </code>{" "}
              (the public key — never the secret or service-role key). Older projects use{" "}
              <code className="rounded bg-pale px-1.5 py-0.5 font-mono text-[13px] text-navy">
                VITE_SUPABASE_ANON_KEY
              </code>{" "}
              instead. Supabase retires that key in early 2027.
            </Step>

            <Step number={5} title="Restart the dev server">
              Stop the terminal running the app, start it again, and reload this page.
            </Step>
          </ol>

          <p className="mt-7 flex items-start gap-2.5 rounded-lg border border-royal/20 bg-pale px-4 py-3 text-[13px] leading-relaxed text-navy">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-royal" aria-hidden="true" />
            <span>
              To open the built-in sample records instead, set{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12.5px]">
                VITE_USE_SAMPLE_DATA=true
              </code>{" "}
              in <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12.5px]">.env.local</code>.
              Sample mode is for development only and never touches Supabase.
            </span>
          </p>
        </section>
      </div>
    </div>
  );
}
