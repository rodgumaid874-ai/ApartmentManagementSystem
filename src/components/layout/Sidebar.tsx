import { NavLink } from "react-router-dom";
import { Building2, ChevronsLeft, ChevronsRight, LogOut, X } from "lucide-react";
import { NAV_ITEMS } from "./navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/data/AuthProvider";
import { Avatar } from "@/components/shared/Avatar";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onCloseMobile }: SidebarProps) {
  const { user, signOut } = useAuth();

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-navy/40 lg:hidden print-hide"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-line bg-white transition-transform duration-200 print-hide",
          "lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          collapsed ? "lg:w-[88px]" : "lg:w-[270px]",
        )}
        aria-label="Main navigation"
      >
        <div
          className={cn(
            "relative flex items-center gap-3 px-5 py-5 pr-12 lg:pr-5",
            collapsed && "lg:justify-center lg:px-3",
          )}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-royal text-white">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className={cn("min-w-0", collapsed && "lg:hidden")}>
            <p className="truncate text-lg font-bold leading-tight text-navy">Tahanan Rentals</p>
            <p className="truncate text-[13px] text-muted">Apartment Management</p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="absolute right-2 top-3 rounded-lg p-2 text-muted transition hover:bg-pale lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-4 pt-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] font-medium transition-colors",
                  isActive
                    ? "bg-royal-light text-royal-dark"
                    : "text-muted hover:bg-pale hover:text-navy",
                  collapsed && "lg:justify-center lg:px-0",
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <span className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r bg-eggplant" />
                  ) : null}
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className={cn(collapsed && "lg:hidden")}>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className={cn("border-t border-line px-4 py-4", collapsed && "lg:px-2")}>
          <div className={cn("flex items-center gap-3 rounded-lg bg-pale p-3", collapsed && "lg:justify-center lg:bg-transparent lg:p-0")}>
            <Avatar name={user?.full_name ?? "Administrator"} tone="eggplant" className="h-9 w-9" />
            <div className={cn("min-w-0", collapsed && "lg:hidden")}>
              <p className="truncate text-sm font-semibold text-navy">{user?.full_name}</p>
              <p className="truncate text-[12px] text-muted">Administrator</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className={cn(
              "mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-pale hover:text-navy",
              collapsed && "lg:justify-center lg:px-0",
            )}
            title={collapsed ? "Sign out" : undefined}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span className={cn(collapsed && "lg:hidden")}>Sign out</span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapsed}
            className="mt-2 hidden w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-pale hover:text-navy lg:flex lg:justify-center"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronsRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
                Collapse menu
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
