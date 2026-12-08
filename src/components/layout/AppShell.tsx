import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { FlaskConical, X } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { useData } from "@/data/DataProvider";
import { cn } from "@/lib/utils";

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { mode, loading, error } = useData();
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="min-h-screen bg-pale">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200 lg:pl-[270px] print:pl-0",
          collapsed && "lg:pl-[88px]",
        )}
      >
        <Topbar onOpenMobileNav={() => setMobileOpen(true)} />

        {mode === "sample" && !bannerDismissed ? (
          <div className="print-hide flex items-start gap-3 border-b border-warning/30 bg-warning/10 px-4 py-3 sm:px-6 lg:px-8">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-warning-dark" aria-hidden="true" />
            <p className="flex-1 text-[13px] leading-relaxed text-warning-deeper sm:text-sm">
              <span className="font-semibold">Sample data for preview</span> — these demo rooms,
              tenants and payments are not the owner's real records.{" "}
              <Link to="/settings" className="font-semibold underline underline-offset-2">
                Connect Supabase
              </Link>{" "}
              to use the real database.
            </p>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              className="rounded p-1 text-warning-deeper transition hover:bg-warning/20"
              aria-label="Dismiss sample data notice"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {error ? (
          <div className="border-b border-error/20 bg-error/5 px-4 py-3 text-sm text-error sm:px-6 lg:px-8">
            {error}
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 print:max-w-none print:p-0">
          {loading ? (
            <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted">
              <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-royal/30 border-t-royal" />
              <p className="text-sm">Loading records…</p>
            </div>
          ) : (
            <Outlet />
          )}
        </main>

        <footer className="print-hide border-t border-line px-4 py-4 text-center text-[13px] text-muted sm:px-6 lg:px-8">
          Tahanan Rentals · Apartment management for a small family business
        </footer>
      </div>
    </div>
  );
}
