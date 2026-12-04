// Products page — searchable table with add / edit / delete and image upload.

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Upload, Package } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { productsApi } from "../lib/api";
import type { Product } from "../lib/types";
import { useToast } from "../context/ToastContext";
import { Badge, statusTone } from "../components/Badge";
import { Modal } from "../components/Modal";
import { ConfirmModal } from "../components/ConfirmModal";
import { SearchInput } from "../components/SearchInput";
import { Spinner } from "../components/Spinner";
import { EmptyState } from "../components/EmptyState";

const emptyForm: Omit<Product, "id" | "createdAt"> = {
  name: "",
  team: "",
  category: "Football Jerseys",
  mrp: undefined,
  price: 0,
  stock: 0,
  sku: "",
  mainImage: "",
  optionalImages: [],
  status: "Out of Stock",
  tag: "",
  sizes: [],
  sizeStock: undefined,
  description: "",
  brand: "",
  jerseyYear: "",
};
const tags: Product["tag"][] = ["", "New", "Sale", "Hot", "Trendy", "IPL", "EXCLUSIVE", "FIFA"];
const JERSEY_VERSIONS = ["Club", "Player", "Retro", "Master"];
const JERSEY_YEARS = ["2026", "2025", "2024", "2023"];
const JERSEY_SIZES = ["xs", "s", "m", "l", "xl"];

export function Products() {
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  // Form modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [mainCategory, setMainCategory] = useState<"Jersey" | "Boots" | "Oversized T Shirt" | "Socks" | "Shin Guards" | "Complete Kit" | "Jackets" | "Others">("Jersey");
  const [subCategory, setSubCategory] = useState<string>("Football");
  const [applyToAllStock, setApplyToAllStock] = useState(false);
  const [applyAllQty, setApplyAllQty] = useState("");

  function handleMainCategoryChange(val: "Jersey" | "Boots" | "Oversized T Shirt" | "Socks" | "Shin Guards" | "Complete Kit" | "Jackets" | "Others") {
    setMainCategory(val);
    setApplyToAllStock(false);
    setApplyAllQty("");
    if (val === "Boots") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Football Boots", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else if (val === "Oversized T Shirt") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Oversized T Shirt", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else if (val === "Socks") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Socks", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else if (val === "Shin Guards") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Shin Guards", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else if (val === "Complete Kit") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Complete Kit", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else if (val === "Jackets") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Jackets", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else if (val === "Others") {
      setSubCategory("");
      setForm((f) => ({ ...f, category: "Others", mrp: undefined, price: undefined, stock: undefined, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
    else {
      setSubCategory("Football");
      setForm((f) => ({ ...f, category: "Football Jerseys", mrp: undefined, price: 0, stock: 0, sizes: [], sizeStock: undefined, brand: "", jerseyYear: "" }));
    }
  }

  function handleSubCategoryChange(val: string) {
    setSubCategory(val);
    const isVersion = JERSEY_VERSIONS.includes(val);
    setForm((f) => ({
      ...f,
      category: `${val} Jerseys`,
      ...(!isVersion ? { jerseyYear: "" } : {}),
    }));
  }

  function applyUniformJerseyStock(qtyValue: string) {
    const qty = qtyValue === "" ? 0 : Math.max(0, parseInt(qtyValue, 10) || 0);
    setForm((f) => {
      const targetSizes = f.sizes && f.sizes.length > 0 ? f.sizes : JERSEY_SIZES;
      const nextSizeStock: Record<string, number> = {};
      targetSizes.forEach((s) => {
        nextSizeStock[s] = qty;
      });
      const totalStock = Object.values(nextSizeStock).reduce((sum, n) => sum + n, 0);
      return {
        ...f,
        sizes: targetSizes,
        sizeStock: nextSizeStock,
        stock: totalStock,
        status: totalStock === 0 ? "Out of Stock" : (f.status === "Draft" ? "Draft" : "Active"),
      };
    });
  }

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const unsubscribe = productsApi.subscribe((data) => {
      setProducts(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Filter products by search query (name, team, sku, category, brand, jerseyYear).
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.team, p.sku, p.category, p.brand || "", p.jerseyYear || ""].some((field) => field.toLowerCase().includes(q))
    );
  }, [products, query]);

  function openCreate() {
    setEditingId(null);
    setApplyToAllStock(false);
    setApplyAllQty("");
    setForm({
      ...emptyForm,
      category: "Football Jerseys",
      jerseyYear: "",
      sizeStock: undefined,
    });
    setMainCategory("Jersey");
    setSubCategory("Football");
    setFormOpen(true);
  }


  useEffect(() => {
    if (location.state?.openAdd) {
      openCreate();
      // Clear the state so it doesn't reopen if they refresh or click back
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  function openEdit(product: Product) {
    setEditingId(product.id);
    setApplyToAllStock(false);
    setApplyAllQty("");
    const { id, createdAt, ...rest } = product;
    void id; void createdAt;
    setForm({
      sizes: [],
      description: "",
      brand: "",
      ...rest,
      sizeStock: product.sizeStock ? { ...product.sizeStock } : undefined,
      jerseyYear: product.jerseyYear ? String(product.jerseyYear) : "",
    });

    const cat = rest.category || "";
    const lower = cat.toLowerCase();
    if (lower.includes("boot")) {
      setMainCategory("Boots");
      setSubCategory("");
    } else if (lower.includes("oversized")) {
      setMainCategory("Oversized T Shirt");
      setSubCategory("");
    } else if (lower.includes("socks")) {
      setMainCategory("Socks");
      setSubCategory("");
    } else if (lower.includes("shin guard")) {
      setMainCategory("Shin Guards");
      setSubCategory("");
    } else if (lower.includes("complete kit")) {
      setMainCategory("Complete Kit");
      setSubCategory("");
    } else if (lower.includes("jacket")) {
      setMainCategory("Jackets");
      setSubCategory("");
    } else if (lower.includes("other")) {
      setMainCategory("Others");
      setSubCategory("");
    } else if (lower.includes("t shirt")) {
      setMainCategory("Oversized T Shirt");
      setSubCategory("");
    } else {
      setMainCategory("Jersey");
      if (lower.includes("cricket")) {
        setSubCategory("Cricket");
      } else if (lower.includes("player")) {
        setSubCategory("Player");
      } else if (lower.includes("club") || lower.includes("fan")) {
        setSubCategory("Club");
      } else if (lower.includes("retro")) {
        setSubCategory("Retro");
      } else if (lower.includes("master")) {
        setSubCategory("Master");
      } else {
        setSubCategory("Football");
      }
    }
    setFormOpen(true);
  }

  // Compress image before saving to prevent hitting Firestore limits
  async function resizeImage(file: File): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let { width, height } = img;
          const MAX = 800;
          if (width > height) {
            if (width > MAX) { height *= MAX / width; width = MAX; }
          } else {
            if (height > MAX) { width *= MAX / height; height = MAX; }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/jpeg", 0.7));
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  }

  // Convert an uploaded image file to a base64 data URL for preview/storage.
  async function handleImageUpload(file: File) {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB");
      return;
    }
    const compressed = await resizeImage(file);
    setForm((f) => ({ ...f, mainImage: compressed }));
  }

  async function handleOptionalImagesUpload(files: FileList | null) {
    if (!files) return;
    const fileArray = Array.from(files);

    let errorShown = false;
    for (const file of fileArray) {
      if (file.size > 5 * 1024 * 1024) {
        if (!errorShown) {
          toast.error("Images must be under 5MB");
          errorShown = true;
        }
        continue;
      }
      const compressed = await resizeImage(file);
      setForm((f) => ({
        ...f,
        optionalImages: [...(f.optionalImages || []), compressed]
      }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const isBoot = mainCategory === "Boots";
    if (isBoot) {
      if (!form.name.trim() || !form.category || !form.brand) {
        toast.error("Please fill in name, category and brand");
        return;
      }
    } else {
      if (!form.name.trim() || typeof form.price !== "number" || !form.category) {
        toast.error("Please fill in name, price and category");
        return;
      }
      if (form.price < 0) {
        toast.error("Selling Price must be a positive number");
        return;
      }
      if (form.mrp !== undefined && form.mrp !== null) {
        if (form.mrp < 0) {
          toast.error("MRP must be a positive number");
          return;
        }
        if (form.price > form.mrp) {
          toast.error("Selling Price cannot be greater than MRP");
          return;
        }
      }
    }
    setSaving(true);
    try {
      const isJerseyVersion = mainCategory === "Jersey" && JERSEY_VERSIONS.includes(subCategory);
      let normalizedSizeStock: Record<string, number> | undefined = undefined;
      let resolvedStock = form.stock;
      if (mainCategory === "Jersey" && form.sizeStock !== undefined) {
        normalizedSizeStock = {};
        for (const s of form.sizes || []) {
          normalizedSizeStock[s] = Math.max(0, Number(form.sizeStock[s]) || 0);
        }
        resolvedStock = Object.values(normalizedSizeStock).reduce((sum, n) => sum + n, 0);
      }
      const productPayload = {
        ...form,
        stock: resolvedStock,
        sizeStock: mainCategory === "Jersey" ? normalizedSizeStock : undefined,
        jerseyYear: isJerseyVersion && form.jerseyYear ? String(form.jerseyYear) : "",
      };

      if (editingId) {
        const updated = await productsApi.update(editingId, productPayload);
        setProducts((prev) => prev.map((p) => (p.id === editingId ? updated : p)));
        toast.success("Product updated successfully");
      } else {
        const created = await productsApi.create(productPayload);
        setProducts((prev) => [created, ...prev]);
        toast.success("Product added successfully");
      }
      setFormOpen(false);
    } catch (err) {
      console.error("Error updating product:", err);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productsApi.remove(deleteTarget.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      toast.success("Product deleted");
      setDeleteTarget(null);
    } catch {
      toast.error("Could not delete product");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={query} onChange={setQuery} placeholder="Search products…" />
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Spinner className="h-7 w-7" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No products found"
            description={query ? "Try a different search term." : "Add your first product to get started."}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold">Price</th>
                  <th className="px-5 py-3 font-semibold">Stock</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((p) => (
                  <tr key={p.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.mainImage || p.image || `${import.meta.env.BASE_URL}images/products/jersey1.jpg`}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-700">{p.name}</p>
                          <p className="truncate text-xs text-slate-400">
                            {p.brand ? `${p.brand} · ` : ""}{p.team} · {p.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{p.category}</td>
                    <td className="px-5 py-3 font-semibold text-slate-700">
                      {p.price !== undefined && p.price !== null ? (
                        <div className="flex flex-col">
                          {p.mrp ? <span className="text-xs text-slate-400 line-through font-normal">MRP: Rs.{p.mrp.toFixed(2)}</span> : null}
                          <span>Rs.{p.price.toFixed(2)}</span>
                        </div>
                      ) : "Contact for Price"}
                    </td>
                    <td className="px-5 py-3">
                      <span className={p.stock === 0 ? "font-semibold text-rose-500" : "text-slate-600"}>
                        {p.stock !== undefined && p.stock !== null ? p.stock : "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(p)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-sky-50 hover:text-sky-600"
                          aria-label="Edit product"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(p)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete product"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? "Edit Product" : "Add Product"}
        size="lg"
        footer={
          <>
            <button
              onClick={() => setFormOpen(false)}
              disabled={saving}
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-form"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-50"
            >
              {saving ? <Spinner className="h-4 w-4 text-white" /> : <Package className="h-4 w-4" />}
              {editingId ? "Save Changes" : "Add Product"}
            </button>
          </>
        }
      >
        <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
          {/* Main Image upload */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Main Image</label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
                {(form.mainImage || form.image) ? (
                  <img src={(form.mainImage || form.image)!} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-300">
                    <Upload className="h-6 w-6" />
                  </div>
                )}
              </div>
              <label className="cursor-pointer rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-medium text-slate-500 transition hover:border-sky-400 hover:text-sky-600">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                />
                Upload image
              </label>
              {(form.mainImage || form.image) && (
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, mainImage: "", image: "" }))}
                  className="text-xs font-medium text-rose-500 hover:text-rose-600"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Optional Images upload */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Optional Images</label>
            <div className="flex flex-wrap items-center gap-4">
              {form.optionalImages?.map((img, idx) => (
                <div key={idx} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200 group">
                  <img src={img} alt={`Optional ${idx}`} className="h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => setForm(f => ({ ...f, optionalImages: f.optionalImages?.filter((_, i) => i !== idx) }))}
                      className="text-white hover:text-rose-400 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              <label className="cursor-pointer flex h-20 w-20 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-xs font-medium text-slate-500 transition hover:border-sky-400 hover:bg-sky-50 hover:text-sky-600">
                <Upload className="h-5 w-5 mb-1 text-slate-400" />
                <span>Add</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleOptionalImagesUpload(e.target.files)}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Product Name" required>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input"
                placeholder="Red Devils Home Jersey"
              />
            </Field>
            <Field label="Team / Club">
              <input
                value={form.team}
                onChange={(e) => setForm({ ...form, team: e.target.value })}
                className="form-input"
                placeholder="Manchester United"
              />
            </Field>
            <Field label="Category" required>
              <select
                value={mainCategory}
                onChange={(e) => handleMainCategoryChange(e.target.value as any)}
                className="form-input"
              >
                <option value="Jersey">Jersey</option>
                <option value="Boots">Boots</option>
                <option value="Oversized T Shirt">Oversized T Shirt</option>
                <option value="Socks">Socks</option>
                <option value="Shin Guards">Shin Guards</option>
                <option value="Complete Kit">Complete Kit</option>
                <option value="Jackets">Jackets</option>
                <option value="Others">Others</option>
              </select>
            </Field>
            {mainCategory === "Jersey" && (
              <Field label="Sub Category" required>
                <select
                  value={subCategory}
                  onChange={(e) => handleSubCategoryChange(e.target.value)}
                  className="form-input"
                >
                  <option value="Football">Football</option>
                  <option value="Cricket">Cricket</option>
                  <option value="Player">Player Version</option>
                  <option value="Club">Fan Version</option>
                  <option value="Retro">Retro Version</option>
                  <option value="Master">Master Version</option>

                </select>
              </Field>
            )}
            {mainCategory === "Jersey" && JERSEY_VERSIONS.includes(subCategory) && (
              <Field label="Jersey Year">
                <select
                  value={form.jerseyYear || ""}
                  onChange={(e) => setForm({ ...form, jerseyYear: e.target.value })}
                  className="form-input"
                >
                  <option value="">Select Year</option>
                  {JERSEY_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </Field>
            )}
            {mainCategory === "Boots" && (
              <Field label="Brand" required>
                <select
                  value={form.brand || ""}
                  onChange={(e) => {
                    const selectedBrand = e.target.value;
                    const isSpecialBrand = ["anza", "puks", "spika"].includes(selectedBrand.toLowerCase());
                    const prevWasSpecial = ["anza", "puks", "spika"].includes((form.brand || "").toLowerCase());
                    let newStatus = form.status;
                    if (isSpecialBrand) {
                      newStatus = "Active";
                    } else if (prevWasSpecial && form.status === "Active") {
                      newStatus = "Out of Stock";
                    }
                    setForm({ ...form, brand: selectedBrand, status: newStatus });
                  }}
                  className="form-input"
                >
                  <option value="">Select Brand</option>
                  <option value="Nike">Nike</option>
                  <option value="Puma">Puma</option>
                  <option value="Adidas">Adidas</option>
                  <option value="Sega">Sega</option>
                  <option value="Anza">Anza</option>
                  <option value="Spika">Spika</option>
                  <option value="Puks">Puks</option>
                  <option value="Local">Local</option>
                  <option value="Mizuno">Mizuno</option>
                </select>
              </Field>
            )}

            <div className="col-span-1 sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Available Sizes</label>
              {mainCategory === "Jersey" ? (
                <div className="space-y-3 mt-2">
                  <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={applyToAllStock}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setApplyToAllStock(checked);
                          if (checked) applyUniformJerseyStock(applyAllQty);
                        }}
                        className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 h-4 w-4"
                      />
                      <span>Apply to all</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={!applyToAllStock}
                      value={applyAllQty}
                      onChange={(e) => {
                        const val = e.target.value;
                        setApplyAllQty(val);
                        if (applyToAllStock) applyUniformJerseyStock(val);
                      }}
                      placeholder="Stock qty"
                      className="form-input w-28 py-1 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {JERSEY_SIZES.map((size) => {
                      const isChecked = form.sizes?.includes(size) || false;
                      return (
                        <div key={size} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                const checked = e.target.checked;
                                const nextSizes = checked
                                  ? [...(form.sizes || []), size]
                                  : (form.sizes || []).filter((s) => s !== size);
                                const nextSizeStock = { ...(form.sizeStock || {}) };
                                nextSizes.forEach((s) => {
                                  if (nextSizeStock[s] === undefined) {
                                    nextSizeStock[s] = applyToAllStock
                                      ? Math.max(0, parseInt(applyAllQty, 10) || 0)
                                      : 0;
                                  }
                                });
                                if (!checked) {
                                  delete nextSizeStock[size];
                                }
                                const hasSizes = nextSizes.length > 0;
                                const totalStock = Object.values(nextSizeStock).reduce((sum, n) => sum + (Number(n) || 0), 0);
                                setForm((f) => ({
                                  ...f,
                                  sizes: nextSizes,
                                  sizeStock: hasSizes ? nextSizeStock : undefined,
                                  stock: totalStock,
                                  status: totalStock === 0 ? "Out of Stock" : (f.status === "Draft" ? "Draft" : "Active"),
                                }));
                              }}
                              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 h-4 w-4"
                            />
                            <span className="text-sm font-medium text-slate-700 uppercase w-5">{size}</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            disabled={!isChecked}
                            value={isChecked ? (form.sizeStock?.[size] === undefined ? "" : form.sizeStock[size]) : ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (applyToAllStock) setApplyToAllStock(false);
                              const nextSizeStock: Record<string, number> = { ...(form.sizeStock || {}) };
                              (form.sizes || []).forEach((s) => {
                                if (s !== size && nextSizeStock[s] === undefined) nextSizeStock[s] = 0;
                              });
                              if (val === "") {
                                delete nextSizeStock[size];
                              } else {
                                nextSizeStock[size] = Math.max(0, parseInt(val, 10) || 0);
                              }
                              const totalStock = Object.values(nextSizeStock).reduce((sum, n) => sum + (Number(n) || 0), 0);
                              setForm((f) => ({
                                ...f,
                                sizeStock: nextSizeStock,
                                stock: totalStock,
                                status: totalStock === 0 ? "Out of Stock" : (f.status === "Draft" ? "Draft" : "Active"),
                              }));
                            }}
                            placeholder="Qty"
                            className="form-input w-20 py-1 text-sm disabled:bg-slate-100 disabled:text-slate-400"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-4 mt-2">
                  {(mainCategory === "Boots"
                    ? ["38(EU)", "39(EU)", "40(EU)", "41(EU)", "42(EU)", "43(EU)", "44(EU)", "45(EU)"]
                    : JERSEY_SIZES
                  ).map((size) => {
                    const isChecked = form.sizes?.includes(size) || false;
                    return (
                      <label key={size} className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => {
                            const nextSizes = e.target.checked
                              ? [...(form.sizes || []), size]
                              : (form.sizes || []).filter((s) => s !== size);
                            setForm({ ...form, sizes: nextSizes });
                          }}
                          className="rounded border-slate-300 text-sky-600 focus:ring-sky-500 h-4 w-4"
                        />
                        <span className="text-sm text-slate-700 uppercase">{size}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
            <Field label="SKU" >
              <input
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="form-input"
                placeholder="KIT-MU-001"
              />
            </Field>

            <Field label="MRP (Rs.)" required={false}>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.mrp === undefined || form.mrp === null ? "" : form.mrp}
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = parseFloat(val);
                  setForm({
                    ...form,
                    mrp: val === "" || isNaN(parsed) ? undefined : parsed
                  });
                }}
                className="form-input"
                placeholder="999"
              />
            </Field>
            <Field label="Selling Price (Rs.)" required={mainCategory !== "Boots"}>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price === undefined || form.price === null ? "" : form.price}
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = parseFloat(val);
                  setForm({
                    ...form,
                    price: val === "" || isNaN(parsed) ? undefined : parsed
                  });
                }}
                className="form-input"
                placeholder="799"
              />
            </Field>
            <Field label={mainCategory === "Jersey" && form.sizeStock !== undefined ? "Total Stock (Auto)" : "Stock"} required={mainCategory !== "Boots"}>
              <input
                type="number"
                min="0"
                readOnly={mainCategory === "Jersey" && form.sizeStock !== undefined}
                value={form.stock === undefined || form.stock === null ? "" : form.stock}
                onChange={(e) => {
                  if (mainCategory === "Jersey" && form.sizeStock !== undefined) return;
                  const val = e.target.value;
                  if (mainCategory === "Boots") {
                    const parsed = parseInt(val, 10);
                    const stock = val === "" || isNaN(parsed) ? undefined : parsed;
                    setForm({
                      ...form,
                      stock,
                      status: stock === 0 ? "Out of Stock" : form.status
                    });
                  } else {
                    const stock = parseInt(val, 10) || 0;
                    setForm({
                      ...form,
                      stock,
                      status: stock === 0 ? "Out of Stock" : "Active"
                    });
                  }
                }}
                className={`form-input ${mainCategory === "Jersey" && form.sizeStock !== undefined ? "bg-slate-50 text-slate-500 cursor-not-allowed" : ""}`}
                placeholder="42"
              />
            </Field>
            <Field label="Status">
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Product["status"] })}
                className="form-input"
              >
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>
            </Field>
            <Field label="Tag">
              <select
                value={form.tag || ""}
                onChange={(e) => setForm({ ...form, tag: e.target.value as Product["tag"] })}
                className="form-input"
              >
                {tags.map((t) => (
                  <option key={t || "none"} value={t}>
                    {t || "None"}
                  </option>
                ))}
              </select>
            </Field>

            <div className="col-span-1 sm:col-span-2">
              <Field label="Product Description">
                <textarea
                  value={form.description || ""}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="form-input min-h-[100px] py-2"
                  placeholder="Enter product details, material, care instructions, etc..."
                />
              </Field>
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmModal
        open={!!deleteTarget}
        title="Delete product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// Small helper for labelled form fields.
function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">
        {label} {required && <span className="text-rose-500">*</span>}
      </label>
      {children}
    </div>
  );
}
