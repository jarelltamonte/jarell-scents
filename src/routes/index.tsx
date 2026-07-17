import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { Sparkles, PackageSearch, FileBarChart, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { session, loading } = useAuth();

  if (!loading && session) return <Navigate to="/inventory" replace />;

  return (
    <div id="landing-page" className="min-h-screen flex flex-col">
      <header className="mx-auto max-w-6xl w-full px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-gold" />
          <span className="font-display text-xl font-semibold">Jarell Scent</span>
        </div>
        <Link to="/auth">
          <Button variant="outline">Sign in</Button>
        </Link>
      </header>

      <main className="flex-1">
        <section id="hero" className="mx-auto max-w-4xl px-6 pt-16 pb-24 text-center">
          <span className="inline-block rounded-full border border-border bg-card/60 px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
            Fragrance Inventory
          </span>
          <h1 className="mt-6 font-display text-5xl md:text-6xl font-semibold leading-tight">
            Curate your collection, <span className="text-gold">bottle by bottle.</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            A refined inventory workspace for perfume boutiques. Track stock, manage every scent,
            and generate reports — all in one place.
          </p>
          <div className="mt-10 flex flex-wrap gap-3 justify-center">
            <Link to="/auth">
              <Button size="lg">Get started</Button>
            </Link>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl px-6 pb-24 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: PackageSearch,
              title: "Live inventory",
              copy: "Browse every perfume with brand, notes, volume, and current stock.",
            },
            {
              icon: ShieldCheck,
              title: "Role-based access",
              copy: "Admins manage the catalog. Staff can view and search stock.",
            },
            {
              icon: FileBarChart,
              title: "Instant reports",
              copy: "Totals, low-stock alerts, and brand breakdowns in one click.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <f.icon className="h-6 w-6 text-gold" />
              <h3 className="mt-4 font-display text-xl">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.copy}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="mx-auto max-w-6xl w-full px-6 py-8 text-xs text-muted-foreground">
        © {new Date().getFullYear()} Jarell Scent
      </footer>
    </div>
  );
}
