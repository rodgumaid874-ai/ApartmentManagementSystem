import { useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, ChevronDown, LogOut, Menu, Settings as SettingsIcon } from "lucide-react";
import { pageTitle } from "./navigation";
import { useAuth } from "@/data/AuthProvider";
import { Avatar } from "@/components/shared/Avatar";
import {
  DropdownItem,
  DropdownLabel,
  DropdownMenu,
  DropdownSeparator,
} from "@/components/ui/dropdown-menu";

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const today = new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur print-hide">
      <div className="flex h-[72px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="rounded-lg p-2.5 text-navy transition hover:bg-pale lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-6 w-6" />
        </button>

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-semibold text-navy sm:text-xl">
            {pageTitle(pathname)}
          </h2>
          <p className="hidden items-center gap-1.5 text-[13px] text-muted sm:flex">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {today}
          </p>
        </div>

        <DropdownMenu
          trigger={
            <button
              type="button"
              className="flex items-center gap-2.5 rounded-lg border border-transparent px-2 py-1.5 transition hover:border-line hover:bg-pale"
              aria-label="Open administrator menu"
            >
              <Avatar name={user?.full_name ?? "Administrator"} />
              <span className="hidden text-left sm:block">
                <span className="block max-w-[160px] truncate text-sm font-semibold text-navy">
                  {user?.full_name}
                </span>
                <span className="block text-[12px] text-muted">Administrator</span>
              </span>
              <ChevronDown className="hidden h-4 w-4 text-muted sm:block" aria-hidden="true" />
            </button>
          }
        >
          <DropdownLabel>{user?.email}</DropdownLabel>
          <DropdownSeparator />
          <DropdownItem onSelect={() => navigate("/settings")}>
            <SettingsIcon className="h-4 w-4 text-muted" aria-hidden="true" />
            Account settings
          </DropdownItem>
          <DropdownItem onSelect={() => void signOut()}>
            <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
            Log out
          </DropdownItem>
        </DropdownMenu>
      </div>
    </header>
  );
}
