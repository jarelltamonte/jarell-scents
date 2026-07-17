import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Search, PackageX, Droplet } from "lucide-react";

export const Route = createFileRoute("/_authenticated/inventory")({
  component: InventoryPage,
});

export interface Perfume {
  id: string;
  name: string;
  brand: string;
  category: string | null;
  notes: string | null;
  volume_ml: number | null;
  sku: string | null;
  quantity: number;
  low_stock_threshold: number;
  price: number;
  image_url: string | null;
}

function InventoryPage() {
  const [search, setSearch] = useState("");

  const { data: perfumes = [], isLoading } = useQuery({
    queryKey: ["perfumes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfumes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Perfume[];
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return perfumes;
    return perfumes.filter((p) =>
      [p.name, p.brand, p.category, p.notes, p.sku].some((v) => v?.toLowerCase().includes(q))
    );
  }, [perfumes, search]);

  return (
    <div id="inventory-page" className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-4xl font-semibold">Inventory</h1>
          <p className="mt-1 text-muted-foreground">Every fragrance in the boutique.</p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="inventory-search"
            placeholder="Search by name, brand, notes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Loading perfumes…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/50 p-16 text-center">
          <PackageX className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-4 font-display text-xl">No perfumes yet</p>
          <p className="text-sm text-muted-foreground mt-1">
            {perfumes.length === 0 ? "An admin can add the first one." : "Try a different search."}
          </p>
        </div>
      ) : (
        <div id="perfume-grid" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <PerfumeCard key={p.id} perfume={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function PerfumeCard({ perfume }: { perfume: Perfume }) {
  const isLow = perfume.quantity <= perfume.low_stock_threshold;
  const isOut = perfume.quantity === 0;

  return (
    <Card className="perfume-card overflow-hidden transition hover:shadow-md">
      <div className="aspect-[4/3] bg-gradient-to-br from-accent to-muted flex items-center justify-center overflow-hidden">
        {perfume.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={perfume.image_url} alt={perfume.name} className="w-full h-full object-cover" />
        ) : (
          <Droplet className="h-16 w-16 text-gold opacity-60" />
        )}
      </div>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">{perfume.brand}</p>
            <h3 className="font-display text-xl mt-1">{perfume.name}</h3>
          </div>
          <span className="font-display text-lg text-gold">${Number(perfume.price).toFixed(2)}</span>
        </div>
        {perfume.notes && <p className="text-sm text-muted-foreground mt-3 line-clamp-2">{perfume.notes}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {perfume.category && <Badge variant="secondary">{perfume.category}</Badge>}
          {perfume.volume_ml && <Badge variant="outline">{perfume.volume_ml} ml</Badge>}
          {isOut ? (
            <Badge variant="destructive">Out of stock</Badge>
          ) : isLow ? (
            <Badge className="bg-gold text-primary-foreground">Low: {perfume.quantity}</Badge>
          ) : (
            <Badge variant="outline">In stock: {perfume.quantity}</Badge>
          )}
        </div>
        {perfume.sku && <p className="mt-3 text-[11px] text-muted-foreground font-mono">SKU {perfume.sku}</p>}
      </CardContent>
    </Card>
  );
}
