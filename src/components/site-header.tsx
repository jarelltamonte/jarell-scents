import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut, Sparkles } from "lucide-react";
import type { AppRole } from "@/lib/use-auth";

interface SiteHeaderProps {
  email: string;
  role: AppRole | null;
}

export function SiteHeader({ email, role }: SiteHeaderProps) {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const links = [
    { to: "/inventory", label: "Inventory", show: true },
    { to: "/admin", label: "Manage", show: role === "admin" },
    { to: "/reports", label: "Reports", show: role === "admin" },
  ] as const;

  return (
    <header id="site-header" className="border-b border-border bg-card/70 backdrop-blur">
      <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
        <Link to="/inventory" className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-gold" />
          <span className="font-display text-xl font-semibold">Jarell Scent</span>
        </Link>
        <nav id="primary-nav" className="flex flex-wrap items-center gap-1">
          {links
            .filter((l) => l.show)
            .map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className={`px-3 py-2 rounded-md text-sm transition-colors ${
                  pathname === l.to
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {l.label}
              </Link>
            ))}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-sm font-medium">{email}</span>
            <span className="text-xs text-muted-foreground capitalize">{role ?? "…"}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={handleSignOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
