"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, Search, X, Pencil, ImageOff, Check } from "lucide-react";
import { fetchProducts, createProduct, deleteProduct, updateProduct } from "@/lib/api/products";
import { fetchCategories } from "@/lib/api/categories";
import { uploadFile } from "@/lib/api/storage";
import { Category, Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { Loader } from "@/components/ui/Loader";
import { useToast } from "@/context/ToastContext";

const EMPTY_FORM = {
  name: "",
  sku: "",
  unit: "Unit",
  price: "",
  wholesalePrice: "",
  moq: "10",
  description: "",
  categoryId: "",
  subcategoryId: "",
  imageUrl: "",
  stock: true,
  featured: false,
  imageFile: null as File | null,
};

type FormState = typeof EMPTY_FORM;

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { addToast } = useToast();

  useEffect(() => {
    loadProducts();
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadCategories = async () => {
    try {
      setCategories(await fetchCategories());
    } catch {
      console.error("Failed to load categories");
    }
  };

  const loadProducts = async () => {
    try {
      setLoading(true);
      setProducts(await fetchProducts());
    } catch {
      addToast("Failed to load products", "error");
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku || "",
      unit: product.unit || "Unit",
      price: String(product.price),
      wholesalePrice: product.wholesalePrice ? String(product.wholesalePrice) : "",
      moq: product.moq ? String(product.moq) : "10",
      description: product.description,
      categoryId: product.categoryId || "",
      subcategoryId: product.subcategoryId || "",
      imageUrl: product.images?.[0] ?? "",
      stock: product.inStock,
      featured: product.featured ?? false,
      imageFile: null,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    let finalImageUrl = form.imageUrl.trim();

    if (form.imageFile) {
      try {
        setIsUploading(true);
        const cleanName = form.name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "");
        const customPath = `products/main/${cleanName}-${Date.now()}`;
        finalImageUrl = await uploadFile(form.imageFile, "products", customPath);
        addToast("Image uploaded successfully!", "success");
      } catch {
        addToast("Image upload failed. Using URL fallback.", "error");
      } finally {
        setIsUploading(false);
      }
    }

    const images = finalImageUrl ? [finalImageUrl] : [];
    const payload: Omit<Product, "id"> = {
      name: form.name,
      sku: form.sku.trim() || undefined,
      unit: form.unit.trim() || "Unit",
      price: parseFloat(form.price),
      wholesalePrice: form.wholesalePrice ? parseFloat(form.wholesalePrice) : undefined,
      moq: form.moq ? parseInt(form.moq, 10) : 1,
      gstRate: undefined,
      description: form.description || "Enterprise supply catalog product.",
      categoryId: form.categoryId || undefined,
      subcategoryId: form.subcategoryId || undefined,
      images,
      inStock: form.stock,
      featured: form.featured,
      category: "",
      subcategory: undefined,
      tags: [],
    };

    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setProducts(products.map((p) => (p.id === editingId ? updated : p)));
        addToast(`"${payload.name}" updated!`, "success");
      } else {
        const saved = await createProduct(payload);
        setProducts([saved, ...products]);
        addToast(`"${saved.name}" added to catalog!`, "success");
      }
      setIsModalOpen(false);
      setForm(EMPTY_FORM);
      setEditingId(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      addToast(`Failed: ${msg}`, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStock = async (product: Product) => {
    setTogglingId(product.id);
    try {
      const updated = await updateProduct(product.id, { inStock: !product.inStock });
      setProducts(products.map((p) => (p.id === product.id ? updated : p)));
      addToast(
        `"${product.name}" marked ${updated.inStock ? "In Stock" : "Out of Stock"}`,
        "success"
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to update stock status";
      addToast(msg, "error");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this product permanently? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await deleteProduct(id);
      setProducts(products.filter((p) => p.id !== id));
      addToast("Product deleted", "success");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("violates foreign key constraint") || msg.includes("order_items")) {
        addToast("Product is part of past orders. Mark it Out of Stock instead.", "error");
      } else {
        addToast(msg || "Failed to delete product", "error");
      }
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold">Products &amp; Wholesale Tiers</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Manage retail rates, wholesale MOQ pricing, stock status, and SKUs.
            </p>
          </div>
          <button
            onClick={openAddModal}
            className="bg-navy text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-slate-ink transition-colors flex items-center gap-2 text-sm shadow-xs"
          >
            <Plus className="w-4 h-4" /> Add Product
          </button>
        </div>

        <div className="bg-white rounded-xl border border-secondary shadow-sm overflow-hidden">
          <div className="p-4 border-b border-secondary flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by product name, SKU, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-secondary rounded-md text-sm focus:outline-none focus:border-gold"
              />
            </div>
            <span className="text-sm text-muted-foreground">
              {filtered.length} product{filtered.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y divide-secondary">
            {loading ? (
              <div className="p-10 flex justify-center">
                <Loader size="md" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                {searchQuery
                  ? "No products match your search."
                  : 'No products yet. Click "Add Product" to get started.'}
              </div>
            ) : (
              filtered.map((product) => (
                <div key={product.id} className="p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-14 h-14 rounded-lg border border-secondary overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
                      {product.images?.[0] ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageOff className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-foreground leading-snug">
                        {product.name}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                        {product.sku && <span className="font-mono">{product.sku}</span>}
                        {product.category && <span className="uppercase">{product.category}</span>}
                        {product.featured && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
                            <Check className="w-3 h-3" /> Featured
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 tabular-nums">
                        <span className="font-bold text-sm text-foreground">
                          {formatPrice(product.price)}
                          <span className="text-xs font-normal text-muted-foreground">
                            /{product.unit || "Unit"}
                          </span>
                        </span>
                        {product.wholesalePrice && product.moq && (
                          <span className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                            Bulk {formatPrice(product.wholesalePrice)} ({product.moq}+)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={togglingId === product.id}
                      onClick={() => handleToggleStock(product)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors disabled:opacity-50 ${
                        product.inStock
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-200"
                          : "bg-red-50 text-red-700 border-red-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                      }`}
                    >
                      {togglingId === product.id
                        ? "Updating..."
                        : product.inStock
                          ? "In Stock (Mark Out)"
                          : "Out of Stock (Restock)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold border border-secondary bg-white hover:bg-muted text-foreground inline-flex items-center gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === product.id}
                      onClick={() => handleDelete(product.id)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 inline-flex items-center gap-1.5 disabled:opacity-50 ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {deletingId === product.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop & Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-primary uppercase text-[11px] font-semibold text-muted-foreground border-b border-secondary">
                <tr>
                  <th className="px-4 py-3.5">Product / SKU</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Rates &amp; MOQ</th>
                  <th className="px-4 py-3.5">Stock Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-secondary">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <Loader size="md" className="mx-auto" />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                      {searchQuery
                        ? "No products match your search."
                        : 'No products yet. Click "Add Product" to get started.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((product) => (
                    <tr key={product.id} className="hover:bg-primary/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-md border border-secondary overflow-hidden bg-muted flex-shrink-0 flex items-center justify-center">
                            {product.images?.[0] ? (
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageOff className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold block max-w-[220px] truncate text-foreground">
                              {product.name}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              {product.sku && (
                                <span className="text-[11px] font-mono text-muted-foreground">
                                  {product.sku}
                                </span>
                              )}
                              {product.featured && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                  <Check className="w-2.5 h-2.5" /> Featured
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 uppercase tracking-wider text-xs text-muted-foreground">
                        {product.category || "—"}
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <div className="font-semibold text-foreground">
                          {formatPrice(product.price)}{" "}
                          <span className="text-xs font-normal text-muted-foreground">
                            /{product.unit || "Unit"}
                          </span>
                        </div>
                        {product.wholesalePrice && product.moq ? (
                          <span className="inline-block mt-1 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                            {formatPrice(product.wholesalePrice)} (MOQ {product.moq}+)
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">Retail only</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          disabled={togglingId === product.id}
                          onClick={() => handleToggleStock(product)}
                          title={
                            product.inStock
                              ? "Click to mark Out of Stock"
                              : "Click to mark In Stock"
                          }
                          className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wider border transition-colors whitespace-nowrap disabled:opacity-50 ${
                            product.inStock
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                              : "bg-red-50 text-red-700 border-red-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200"
                          }`}
                        >
                          {togglingId === product.id
                            ? "Updating..."
                            : product.inStock
                              ? "In Stock"
                              : "Out of Stock"}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            className="px-2.5 py-1.5 text-xs font-semibold border border-secondary bg-white hover:bg-muted text-foreground rounded-md transition-colors inline-flex items-center gap-1"
                            title="Edit Product"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === product.id}
                            onClick={() => handleDelete(product.id)}
                            className="px-2.5 py-1.5 text-xs font-semibold border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 rounded-md transition-colors inline-flex items-center gap-1 disabled:opacity-50"
                            title="Delete Product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            {deletingId === product.id ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg border border-secondary flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-secondary flex justify-between items-center">
              <h2 className="font-serif font-bold text-xl">
                {editingId ? "Edit Catalog Product" : "Add Enterprise Product"}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 hover:bg-muted rounded-full text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Product Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  placeholder="e.g. Heavy-Duty 5-Ply Dispatch Cartons"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    SKU Code
                  </label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm font-mono outline-none focus:border-gold"
                    placeholder="RME-PKG-001"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Selling Unit
                  </label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                    placeholder="Unit / Box / Carton / Kit"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold resize-none"
                  placeholder="Specifications, dimensions, material grade..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Retail Price (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Wholesale Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.wholesalePrice}
                    onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
                    placeholder="Optional bulk tier"
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Wholesale MOQ (Units)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.moq}
                    onChange={(e) => setForm({ ...form, moq: e.target.value })}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) =>
                      setForm({ ...form, categoryId: e.target.value, subcategoryId: "" })
                    }
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Subcategory
                  </label>
                  <select
                    value={form.subcategoryId}
                    onChange={(e) => setForm({ ...form, subcategoryId: e.target.value })}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  >
                    <option value="">None</option>
                    {categories
                      .find((c) => c.id === form.categoryId)
                      ?.subcategories?.map((sub) => (
                        <option key={sub.id} value={sub.id}>
                          {sub.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-muted-foreground">
                  Upload Product Image or External URL
                </label>
                <div className="relative border-2 border-dashed border-secondary rounded-lg p-4 hover:border-gold transition-all cursor-pointer text-center">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file) {
                        setForm({
                          ...form,
                          imageFile: file,
                          imageUrl: URL.createObjectURL(file),
                        });
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <p className="text-xs font-medium text-muted-foreground">
                    {form.imageFile ? form.imageFile.name : "Click to upload image (PNG, JPG, WebP)"}
                  </p>
                </div>

                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm({ ...form, imageUrl: e.target.value, imageFile: null })
                  }
                  className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  placeholder="Or paste https://images.unsplash.com/..."
                />
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.checked })}
                    className="w-4 h-4 accent-navy rounded"
                  />
                  <span className="text-sm font-medium">In Stock</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="w-4 h-4 accent-navy rounded"
                  />
                  <span className="text-sm font-medium">Featured</span>
                </label>
              </div>

              <div className="pt-4 border-t border-secondary flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="bg-navy text-white px-6 py-2 rounded-md font-semibold hover:bg-gold transition-colors min-w-[130px] disabled:opacity-70"
                >
                  {isUploading ? "Uploading..." : isSubmitting ? <Loader size="sm" /> : editingId ? "Save Changes" : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
