import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Download, Package, DollarSign, AlertTriangle, Tags } from "lucide-react";
import type { Perfume } from "./inventory";

export const Route = createFileRoute("/_authenticated/reports")({
  component: ReportsPage,
});

function ReportsPage() {
  const { role, loading } = useAuth();

  const { data: perfumes = [] } = useQuery({
    queryKey: ["perfumes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfumes").select("*").order("brand");
      if (error) throw error;
      return data as Perfume[];
    },
  });

  const stats = useMemo(() => {
    const totalItems = perfumes.reduce((s, p) => s + p.quantity, 0);
    const totalValue = perfumes.reduce((s, p) => s + p.quantity * Number(p.price), 0);
    const uniqueBrands = new Set(perfumes.map((p) => p.brand)).size;
    const lowStock = perfumes.filter((p) => p.quantity <= p.low_stock_threshold);
    const byBrand = new Map<string, { count: number; qty: number; value: number }>();
    for (const p of perfumes) {
      const entry = byBrand.get(p.brand) ?? { count: 0, qty: 0, value: 0 };
      entry.count += 1;
      entry.qty += p.quantity;
      entry.value += p.quantity * Number(p.price);
      byBrand.set(p.brand, entry);
    }
    const byCategory = new Map<string, { count: number; qty: number }>();
    for (const p of perfumes) {
      const key = p.category || "Uncategorized";
      const entry = byCategory.get(key) ?? { count: 0, qty: 0 };
      entry.count += 1;
      entry.qty += p.quantity;
      byCategory.set(key, entry);
    }
    return { totalItems, totalValue, uniqueBrands, lowStock, byBrand, byCategory };
  }, [perfumes]);

  if (loading) return <div className="p-10 text-muted-foreground">Loading…</div>;
  if (role !== "admin") return <Navigate to="/inventory" replace />;

  const exportCSV = () => {
    const rows = [
      ["Name", "Brand", "Category", "SKU", "Volume (ml)", "Quantity", "Low-stock at", "Price", "Stock value"],
      ...perfumes.map((p) => [
        p.name, p.brand, p.category ?? "", p.sku ?? "", p.volume_ml ?? "",
        p.quantity, p.low_stock_threshold, Number(p.price).toFixed(2),
        (p.quantity * Number(p.price)).toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `perfume-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="reports-page" className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl font-semibold">Reports</h1>
          <p className="mt-1 text-muted-foreground">Inventory summary and stock health.</p>
        </div>
        <Button onClick={exportCSV} disabled={perfumes.length === 0} id="export-csv-btn">
          <Download className="h-4 w-4 mr-2" /> Export CSV
        </Button>
      </div>

      <div id="stat-cards" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Total items in stock" value={stats.totalItems.toString()} />
        <StatCard icon={DollarSign} label="Total stock value" value={`$${stats.totalValue.toFixed(2)}`} />
        <StatCard icon={Tags} label="Unique brands" value={stats.uniqueBrands.toString()} />
        <StatCard icon={AlertTriangle} label="Low-stock items" value={stats.lowStock.length.toString()} highlight={stats.lowStock.length > 0} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <Card id="low-stock-card">
          <CardHeader>
            <CardTitle className="font-display text-2xl flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-gold" /> Low stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            {stats.lowStock.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everything is well-stocked.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Perfume</TableHead>
                    <TableHead className="text-right">On hand</TableHead>
                    <TableHead className="text-right">Threshold</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.lowStock.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.brand}</div>
                      </TableCell>
                      <TableCell className="text-right">
                        {p.quantity === 0 ? (
                          <Badge variant="destructive">Out</Badge>
                        ) : (
                          <span className="font-medium">{p.quantity}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">{p.low_stock_threshold}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card id="by-brand-card">
          <CardHeader>
            <CardTitle className="font-display text-2xl">By brand</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Brand</TableHead>
                  <TableHead className="text-right">SKUs</TableHead>
                  <TableHead className="text-right">Units</TableHead>
                  <TableHead className="text-right">Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...stats.byBrand.entries()].sort((a, b) => b[1].value - a[1].value).map(([brand, s]) => (
                  <TableRow key={brand}>
                    <TableCell className="font-medium">{brand}</TableCell>
                    <TableCell className="text-right">{s.count}</TableCell>
                    <TableCell className="text-right">{s.qty}</TableCell>
                    <TableCell className="text-right">${s.value.toFixed(2)}</TableCell>
                  </TableRow>
                ))}
                {stats.byBrand.size === 0 && (
                  <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">No data yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card id="by-category-card" className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-display text-2xl">By category</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">SKUs</TableHead>
                  <TableHead className="text-right">Units in stock</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...stats.byCategory.entries()].sort((a, b) => b[1].qty - a[1].qty).map(([cat, s]) => (
                  <TableRow key={cat}>
                    <TableCell className="font-medium">{cat}</TableCell>
                    <TableCell className="text-right">{s.count}</TableCell>
                    <TableCell className="text-right">{s.qty}</TableCell>
                  </TableRow>
                ))}
                {stats.byCategory.size === 0 && (
                  <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground py-6">No data yet.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon, label, value, highlight,
}: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; highlight?: boolean }) {
  return (
    <Card className={`stat-card ${highlight ? "border-gold" : ""}`}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">{label}</span>
          <Icon className={`h-4 w-4 ${highlight ? "text-gold" : "text-muted-foreground"}`} />
        </div>
        <p className="mt-2 font-display text-3xl">{value}</p>
      </CardContent>
    </Card>
  );
}
