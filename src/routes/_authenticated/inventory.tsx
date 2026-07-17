import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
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
  const [selected, setSelected] = useState<Perfume | null>(null);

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
      [p.name, p.brand, p.category, p.notes, p.sku].some((v) => v?.toLowerCase().includes(q)),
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
            <PerfumeCard key={p.id} perfume={p} onClick={() => setSelected(p)} />
          ))}
        </div>
      )}

      <PerfumeDetailsDialog perfume={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function PerfumeDetailsDialog({
  perfume,
  onClose,
}: {
  perfume: Perfume | null;
  onClose: () => void;
}) {
  const isLow = perfume ? perfume.quantity <= perfume.low_stock_threshold : false;
  const isOut = perfume ? perfume.quantity === 0 : false;

  return (
    <Dialog open={!!perfume} onOpenChange={(open) => !open && onClose()}>
      <DialogContent id="perfume-details-dialog" className="max-w-lg">
        {perfume && (
          <>
            <div className="aspect-[4/3] -mx-6 -mt-6 mb-2 bg-gradient-to-br from-accent to-muted flex items-center justify-center overflow-hidden rounded-t-lg">
              {perfume.image_url ? (
                <img
                  src={perfume.image_url}
                  alt={perfume.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Droplet className="h-20 w-20 text-gold opacity-60" />
              )}
            </div>
            <DialogHeader>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">
                {perfume.brand}
              </p>
              <DialogTitle className="font-display text-2xl">{perfume.name}</DialogTitle>
              <DialogDescription className="font-display text-xl text-gold">
                ${Number(perfume.price).toFixed(2)}
              </DialogDescription>
            </DialogHeader>

            {perfume.notes && (
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                  Notes
                </p>
                <p className="text-sm">{perfume.notes}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-sm">
              {perfume.category && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">
                    Category
                  </p>
                  <p>{perfume.category}</p>
                </div>
              )}
              {perfume.volume_ml && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Volume</p>
                  <p>{perfume.volume_ml} ml</p>
                </div>
              )}
              {perfume.sku && (
                <div>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">SKU</p>
                  <p className="font-mono text-xs">{perfume.sku}</p>
                </div>
              )}
              <div>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">Stock</p>
                {isOut ? (
                  <Badge variant="destructive">Out of stock</Badge>
                ) : isLow ? (
                  <Badge className="bg-gold text-primary-foreground">Low: {perfume.quantity}</Badge>
                ) : (
                  <Badge variant="outline">In stock: {perfume.quantity}</Badge>
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PerfumeCard({ perfume, onClick }: { perfume: Perfume; onClick: () => void }) {
  const isLow = perfume.quantity <= perfume.low_stock_threshold;
  const isOut = perfume.quantity === 0;

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className="perfume-card overflow-hidden transition hover:shadow-md hover:-translate-y-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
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
            <p className="text-xs uppercase tracking-widest text-muted-foreground">
              {perfume.brand}
            </p>
            <h3 className="font-display text-xl mt-1">{perfume.name}</h3>
          </div>
          <span className="font-display text-lg text-gold">
            ${Number(perfume.price).toFixed(2)}
          </span>
        </div>
        {perfume.notes && (
          <p className="text-sm text-muted-foreground mt-3 line-clamp-2">{perfume.notes}</p>
        )}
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
        {perfume.sku && (
          <p className="mt-3 text-[11px] text-muted-foreground font-mono">SKU {perfume.sku}</p>
        )}
      </CardContent>
    </Card>
  );
}
