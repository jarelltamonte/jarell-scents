import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Trash2, Plus, ImagePlus } from "lucide-react";
import type { Perfume } from "./inventory";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
});

const perfumeSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  brand: z.string().trim().min(1, "Brand is required").max(120),
  category: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(500).optional(),
  volume_ml: z.number().int().min(0).max(10000).optional(),
  sku: z.string().trim().max(60).optional(),
  quantity: z.number().int().min(0).max(1000000),
  low_stock_threshold: z.number().int().min(0).max(1000000),
  price: z.number().min(0).max(1000000),
});

const emptyForm = {
  name: "", brand: "", category: "", notes: "",
  volume_ml: "", sku: "", quantity: "0", low_stock_threshold: "5", price: "0",
};

function AdminPage() {
  const { role, loading, user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ ...emptyForm });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: perfumes = [] } = useQuery({
    queryKey: ["perfumes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("perfumes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as Perfume[];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("perfumes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Perfume removed.");
      queryClient.invalidateQueries({ queryKey: ["perfumes"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading) return <div className="p-10 text-muted-foreground">Loading…</div>;
  if (role !== "admin") return <Navigate to="/inventory" replace />;

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile || !user) return null;
    const ext = imageFile.name.split(".").pop() ?? "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("perfume-images").upload(path, imageFile);
    if (error) throw error;
    const { data } = await supabase.storage.from("perfume-images").createSignedUrl(path, 60 * 60 * 24 * 365);
    return data?.signedUrl ?? null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsed = perfumeSchema.parse({
        name: form.name,
        brand: form.brand,
        category: form.category || undefined,
        notes: form.notes || undefined,
        volume_ml: form.volume_ml ? Number(form.volume_ml) : undefined,
        sku: form.sku || undefined,
        quantity: Number(form.quantity),
        low_stock_threshold: Number(form.low_stock_threshold),
        price: Number(form.price),
      });

      const image_url = await uploadImage();

      const { error } = await supabase.from("perfumes").insert({
        ...parsed,
        image_url,
        created_by: user?.id,
      });
      if (error) throw error;

      toast.success("Perfume added.");
      setForm({ ...emptyForm });
      setImageFile(null);
      queryClient.invalidateQueries({ queryKey: ["perfumes"] });
    } catch (err) {
      const msg = err instanceof z.ZodError ? err.issues[0].message : err instanceof Error ? err.message : "Failed to add";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="admin-page" className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="font-display text-4xl font-semibold">Manage catalog</h1>
      <p className="mt-1 text-muted-foreground">Add new perfumes and remove existing ones.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[420px,1fr]">
        <Card id="add-perfume-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-2xl">
              <Plus className="h-5 w-5 text-gold" /> Add perfume
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" id="add-perfume-form">
              <Field label="Name" id="perfume-name">
                <Input id="perfume-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </Field>
              <Field label="Brand" id="perfume-brand">
                <Input id="perfume-brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} required />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category" id="perfume-category">
                  <Input id="perfume-category" placeholder="Floral, Woody…" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </Field>
                <Field label="Volume (ml)" id="perfume-volume">
                  <Input id="perfume-volume" type="number" min="0" value={form.volume_ml} onChange={(e) => setForm({ ...form, volume_ml: e.target.value })} />
                </Field>
              </div>
              <Field label="Notes" id="perfume-notes">
                <Textarea id="perfume-notes" rows={3} placeholder="Top: bergamot; Heart: rose; Base: musk" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="SKU" id="perfume-sku">
                  <Input id="perfume-sku" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
                </Field>
                <Field label="Price" id="perfume-price">
                  <Input id="perfume-price" type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Quantity" id="perfume-quantity">
                  <Input id="perfume-quantity" type="number" min="0" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
                </Field>
                <Field label="Low-stock at" id="perfume-threshold">
                  <Input id="perfume-threshold" type="number" min="0" value={form.low_stock_threshold} onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })} required />
                </Field>
              </div>
              <Field label="Image" id="perfume-image">
                <label htmlFor="perfume-image" className="flex items-center gap-2 rounded-md border border-dashed border-border bg-muted/40 px-3 py-3 cursor-pointer text-sm text-muted-foreground hover:bg-muted">
                  <ImagePlus className="h-4 w-4" />
                  {imageFile ? imageFile.name : "Choose an image (optional)"}
                  <input
                    id="perfume-image"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </Field>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? "Adding…" : "Add perfume"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card id="catalog-table-card">
          <CardHeader>
            <CardTitle className="font-display text-2xl">Catalog ({perfumes.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table id="catalog-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {perfumes.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-8">No perfumes yet.</TableCell></TableRow>
                  ) : perfumes.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-muted-foreground">{p.brand}</TableCell>
                      <TableCell className="text-right">{p.quantity}</TableCell>
                      <TableCell className="text-right">${Number(p.price).toFixed(2)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${p.name}`}
                          onClick={() => {
                            if (confirm(`Delete "${p.name}"?`)) deleteMutation.mutate(p.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
