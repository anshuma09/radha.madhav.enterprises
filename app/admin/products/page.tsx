"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, Search, X, Pencil, ImageOff, Check, RefreshCw, FolderPlus } from "lucide-react";
import { fetchProducts, createProduct, deleteProduct, updateProduct } from "@/lib/api/products";
import { fetchCategories, createCategory, createSubcategory } from "@/lib/api/categories";
import { uploadFile } from "@/lib/api/storage";
import { generateNextProductSku, getCategorySkuPrefix } from "@/lib/sku";
import { Category, Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { Loader } from "@/components/ui/Loader";
import { useToast } from "@/context/ToastContext";

interface GalleryImageItem {
  id: string;
  url: string;
  file?: File;
}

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
  gallery: [] as GalleryImageItem[],
  pendingImageUrl: "",
  stock: true,
  featured: false,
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
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Inline quick category / subcategory inside Product modal
  const [inlineCatOpen, setInlineCatOpen] = useState(false);
  const [inlineCatName, setInlineCatName] = useState("");
  const [savingInlineCat, setSavingInlineCat] = useState(false);
  const [inlineSubOpen, setInlineSubOpen] = useState(false);
  const [inlineSubName, setInlineSubName] = useState("");
  const [savingInlineSub, setSavingInlineSub] = useState(false);

  // Quick Add Category / Subcategory modal from page toolbar
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catModalMode, setCatModalMode] = useState<"category" | "subcategory">("category");
  const [catModalName, setCatModalName] = useState("");
  const [catModalParentId, setCatModalParentId] = useState("");
  const [savingCatModal, setSavingCatModal] = useState(false);

  const { addToast } = useToast();

  useEffect(() => {
    loadProducts();
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadCategories = async () => {
    try {
      const fresh = await fetchCategories();
      setCategories(fresh);
      return fresh;
    } catch {
      console.error("Failed to load categories");
      return categories;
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
    setSkuManuallyEdited(false);
    setInlineCatOpen(false);
    setInlineSubOpen(false);
    setInlineCatName("");
    setInlineSubName("");
    setForm(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setSkuManuallyEdited(Boolean(product.sku));
    setInlineCatOpen(false);
    setInlineSubOpen(false);
    setInlineCatName("");
    setInlineSubName("");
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
      gallery: (product.images || []).filter(Boolean).map((url, idx) => ({
        id: `existing-${idx}-${Date.now()}`,
        url,
      })),
      pendingImageUrl: "",
      stock: product.inStock,
      featured: product.featured ?? false,
    });
    setIsModalOpen(true);
  };

  const handleAddImageFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const additions: GalleryImageItem[] = Array.from(files).map((file, idx) => ({
      id: `file-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      url: URL.createObjectURL(file),
      file,
    }));
    setForm((prev) => ({ ...prev, gallery: [...prev.gallery, ...additions] }));
  };

  const handleAddImageUrl = () => {
    const trimmed = form.pendingImageUrl.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      gallery: [
        ...prev.gallery,
        {
          id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: trimmed,
        },
      ],
      pendingImageUrl: "",
    }));
  };

  const handleRemoveImage = (imageId: string) => {
    setForm((prev) => {
      const target = prev.gallery.find((g) => g.id === imageId);
      if (target?.url.startsWith("blob:")) {
        URL.revokeObjectURL(target.url);
      }
      return {
        ...prev,
        gallery: prev.gallery.filter((g) => g.id !== imageId),
      };
    });
  };

  const handleSetCoverImage = (imageId: string) => {
    setForm((prev) => {
      const selected = prev.gallery.find((g) => g.id === imageId);
      if (!selected) return prev;
      return {
        ...prev,
        gallery: [selected, ...prev.gallery.filter((g) => g.id !== imageId)],
      };
    });
  };

  const applyCategoryChange = (
    nextCategoryId: string,
    nextSubcategoryId = "",
    catList: Category[] = categories,
    forceAuto = false
  ) => {
    setForm((prev) => {
      const shouldAuto = forceAuto || (!editingId && !skuManuallyEdited);
      const nextSku = shouldAuto
        ? generateNextProductSku({
            products,
            categories: catList,
            categoryId: nextCategoryId,
            subcategoryId: nextSubcategoryId,
          })
        : prev.sku;
      return {
        ...prev,
        categoryId: nextCategoryId,
        subcategoryId: nextSubcategoryId,
        sku: nextSku,
      };
    });
  };

  const handleRegenerateSku = () => {
    setSkuManuallyEdited(false);
    const nextSku = generateNextProductSku({
      products,
      categories,
      categoryId: form.categoryId,
      subcategoryId: form.subcategoryId,
    });
    setForm((prev) => ({ ...prev, sku: nextSku }));
  };

  const handleCreateInlineCategory = async () => {
    const trimmed = inlineCatName.trim();
    if (!trimmed) return;
    setSavingInlineCat(true);
    try {
      const created = await createCategory({
        name: trimmed,
        slug: "",
        description: "",
        image: "",
        displayOrder: categories.length + 1,
      });
      const updatedCats = await loadCategories();
      setInlineCatName("");
      setInlineCatOpen(false);
      setSkuManuallyEdited(false);
      applyCategoryChange(created.id, "", updatedCats, true);
      addToast(`Category "${trimmed}" added! SKU updated.`, "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create category", "error");
    } finally {
      setSavingInlineCat(false);
    }
  };

  const handleCreateInlineSubcategory = async () => {
    const trimmed = inlineSubName.trim();
    if (!trimmed || !form.categoryId) return;
    setSavingInlineSub(true);
    try {
      const parentCat = categories.find((c) => c.id === form.categoryId);
      const created = await createSubcategory({
        categoryId: form.categoryId,
        name: trimmed,
        slug: "",
        description: "",
        displayOrder: (parentCat?.subcategories?.length || 0) + 1,
      });
      const updatedCats = await loadCategories();
      setInlineSubName("");
      setInlineSubOpen(false);
      setSkuManuallyEdited(false);
      applyCategoryChange(form.categoryId, created.id, updatedCats, true);
      addToast(`Subcategory "${trimmed}" added! SKU updated.`, "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to create subcategory", "error");
    } finally {
      setSavingInlineSub(false);
    }
  };

  const handleCreateFromToolbarModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = catModalName.trim();
    if (!trimmed) return;
    if (catModalMode === "subcategory" && !catModalParentId) {
      addToast("Please select a parent category", "error");
      return;
    }

    setSavingCatModal(true);
    try {
      if (catModalMode === "category") {
        await createCategory({
          name: trimmed,
          slug: "",
          description: "",
          image: "",
          displayOrder: categories.length + 1,
        });
        addToast(`Category "${trimmed}" created!`, "success");
      } else {
        const parentCat = categories.find((c) => c.id === catModalParentId);
        await createSubcategory({
          categoryId: catModalParentId,
          name: trimmed,
          slug: "",
          description: "",
          displayOrder: (parentCat?.subcategories?.length || 0) + 1,
        });
        addToast(`Subcategory "${trimmed}" created!`, "success");
      }
      await loadCategories();
      setCatModalName("");
      setIsCatModalOpen(false);
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to save", "error");
    } finally {
      setSavingCatModal(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const hasPendingFiles = form.gallery.some((item) => Boolean(item.file));
    if (hasPendingFiles) {
      setIsUploading(true);
    }

    const cleanName =
      form.name.toLowerCase().replace(/ /g, "-").replace(/[^\w-]+/g, "") || "product";

    let failedUploads = 0;
    const uploadedUrls = await Promise.all(
      form.gallery.map(async (item, idx) => {
        if (!item.file) return item.url.trim();
        try {
          const customPath = `products/main/${cleanName}-${Date.now()}-${idx}`;
          return await uploadFile(item.file, "products", customPath);
        } catch {
          failedUploads += 1;
          return null;
        }
      })
    );

    if (hasPendingFiles) {
      setIsUploading(false);
      if (failedUploads > 0) {
        addToast(
          `${failedUploads} photo upload failed. Please check Supabase Storage or retry.`,
          "error"
        );
      } else {
        addToast("Product photos uploaded successfully!", "success");
      }
    }

    const pendingDirectUrl = form.pendingImageUrl.trim();
    const images = [
      ...uploadedUrls.filter((u): u is string => Boolean(u && !u.startsWith("blob:"))),
      ...(pendingDirectUrl ? [pendingDirectUrl] : []),
    ];

    const autoFilledSku =
      form.sku.trim() ||
      generateNextProductSku({
        products,
        categories,
        categoryId: form.categoryId,
        subcategoryId: form.subcategoryId,
      });

    const payload: Omit<Product, "id"> = {
      name: form.name,
      sku: autoFilledSku,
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
      setSkuManuallyEdited(false);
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
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message?: unknown }).message || "")
            : "";
      if (
        msg.includes("23503") ||
        msg.includes("foreign key") ||
        msg.includes("order_items")
      ) {
        addToast(
          "This product is linked to past orders and cannot be deleted. Mark it Out of Stock instead.",
          "error"
        );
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
              Manage retail rates, wholesale MOQ pricing, stock status, categories, and auto-generated SKUs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCatModalMode("category");
                setCatModalName("");
                setCatModalParentId(categories[0]?.id || "");
                setIsCatModalOpen(true);
              }}
              className="border border-secondary bg-white text-foreground px-3.5 py-2.5 rounded-lg font-semibold hover:bg-muted transition-colors flex items-center gap-2 text-sm shadow-xs"
            >
              <FolderPlus className="w-4 h-4 text-gold" /> Add Category / Subcategory
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="bg-navy text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-slate-ink transition-colors flex items-center gap-2 text-sm shadow-xs"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-muted-foreground">
                      SKU Code {skuManuallyEdited ? "" : "(Auto)"}
                    </label>
                    <button
                      type="button"
                      onClick={handleRegenerateSku}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy hover:text-gold transition-colors"
                      title="Auto-generate next sequential SKU from category"
                    >
                      <RefreshCw className="w-3 h-3" /> Auto
                    </button>
                  </div>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => {
                      setSkuManuallyEdited(true);
                      setForm({ ...form, sku: e.target.value.toUpperCase() });
                    }}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm font-mono outline-none focus:border-gold"
                    placeholder="Select category to auto-generate"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-muted-foreground">
                      Category *
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setInlineCatOpen(!inlineCatOpen);
                        setInlineSubOpen(false);
                      }}
                      className="text-[11px] font-semibold text-navy hover:text-gold inline-flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" /> New Category
                    </button>
                  </div>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => applyCategoryChange(e.target.value, "")}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                  >
                    <option value="">Select Category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>

                  {inlineCatOpen && (
                    <div className="mt-2 p-2.5 rounded-lg bg-primary/50 border border-secondary flex items-center gap-1.5">
                      <input
                        type="text"
                        value={inlineCatName}
                        onChange={(e) => setInlineCatName(e.target.value)}
                        placeholder="New category name"
                        className="flex-1 min-w-0 border border-secondary rounded px-2.5 py-1.5 bg-white text-xs outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        disabled={savingInlineCat || !inlineCatName.trim()}
                        onClick={handleCreateInlineCategory}
                        className="px-2.5 py-1.5 rounded bg-navy text-white text-xs font-semibold hover:bg-gold disabled:opacity-50 shrink-0"
                      >
                        {savingInlineCat ? "..." : "Save"}
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-muted-foreground">
                      Subcategory
                    </label>
                    {form.categoryId && (
                      <button
                        type="button"
                        onClick={() => {
                          setInlineSubOpen(!inlineSubOpen);
                          setInlineCatOpen(false);
                        }}
                        className="text-[11px] font-semibold text-navy hover:text-gold inline-flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> New Subcategory
                      </button>
                    )}
                  </div>
                  <select
                    value={form.subcategoryId}
                    disabled={!form.categoryId}
                    onChange={(e) => applyCategoryChange(form.categoryId, e.target.value)}
                    className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold disabled:bg-muted/40"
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

                  {inlineSubOpen && form.categoryId && (
                    <div className="mt-2 p-2.5 rounded-lg bg-primary/50 border border-secondary flex items-center gap-1.5">
                      <input
                        type="text"
                        value={inlineSubName}
                        onChange={(e) => setInlineSubName(e.target.value)}
                        placeholder="New subcategory name"
                        className="flex-1 min-w-0 border border-secondary rounded px-2.5 py-1.5 bg-white text-xs outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        disabled={savingInlineSub || !inlineSubName.trim()}
                        onClick={handleCreateInlineSubcategory}
                        className="px-2.5 py-1.5 rounded bg-navy text-white text-xs font-semibold hover:bg-gold disabled:opacity-50 shrink-0"
                      >
                        {savingInlineSub ? "..." : "Save"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-muted-foreground">
                    Product Photos ({form.gallery.length}) — First image is Main Cover
                  </label>
                </div>

                {form.gallery.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {form.gallery.map((item, idx) => (
                      <div
                        key={item.id}
                        className="relative group aspect-square rounded-lg border border-secondary overflow-hidden bg-muted"
                      >
                        <img
                          src={item.url}
                          alt={`Product photo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-navy text-white text-[10px] font-semibold shadow-xs">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetCoverImage(item.id)}
                            className="absolute bottom-1 left-1 right-1 py-0.5 rounded bg-black/70 text-white text-[10px] font-medium hover:bg-navy transition-colors"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(item.id)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white hover:bg-red-600 flex items-center justify-center transition-colors"
                          title="Remove photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="relative border-2 border-dashed border-secondary rounded-lg p-3.5 hover:border-gold transition-all cursor-pointer text-center">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      handleAddImageFiles(e.target.files);
                      e.target.value = "";
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <p className="text-xs font-medium text-muted-foreground">
                    Click to select one or multiple photos (PNG, JPG, WebP)
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="url"
                    value={form.pendingImageUrl}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, pendingImageUrl: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddImageUrl();
                      }
                    }}
                    className="flex-1 min-w-0 border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                    placeholder="Or paste image URL (https://...)"
                  />
                  <button
                    type="button"
                    disabled={!form.pendingImageUrl.trim()}
                    onClick={handleAddImageUrl}
                    className="px-3.5 py-2 rounded-md border border-secondary bg-muted/60 hover:bg-navy hover:text-white text-xs font-semibold transition-colors disabled:opacity-50 shrink-0"
                  >
                    + Add URL
                  </button>
                </div>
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

      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md border border-secondary overflow-hidden">
            <div className="p-4 border-b border-secondary flex justify-between items-center">
              <h2 className="font-serif font-bold text-lg">Add Category / Subcategory</h2>
              <button
                type="button"
                onClick={() => setIsCatModalOpen(false)}
                className="p-1 hover:bg-muted rounded-full text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFromToolbarModal} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 bg-muted rounded-lg">
                <button
                  type="button"
                  onClick={() => setCatModalMode("category")}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                    catModalMode === "category"
                      ? "bg-white text-navy shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  New Category
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCatModalMode("subcategory");
                    if (!catModalParentId && categories[0]) {
                      setCatModalParentId(categories[0].id);
                    }
                  }}
                  className={`py-2 rounded-md text-xs font-semibold transition-colors ${
                    catModalMode === "subcategory"
                      ? "bg-white text-navy shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  New Subcategory
                </button>
              </div>

              {catModalMode === "subcategory" && (
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1">
                    Parent Category *
                  </label>
                  <select
                    required
                    value={catModalParentId}
                    onChange={(e) => setCatModalParentId(e.target.value)}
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
              )}

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  {catModalMode === "category" ? "Category Name *" : "Subcategory Name *"}
                </label>
                <input
                  required
                  type="text"
                  value={catModalName}
                  onChange={(e) => setCatModalName(e.target.value)}
                  placeholder={
                    catModalMode === "category"
                      ? "e.g. Festive Decor"
                      : "e.g. BOPP Packing Tapes"
                  }
                  className="w-full border border-secondary rounded-md px-3.5 py-2 bg-white text-sm outline-none focus:border-gold"
                />
              </div>

              {catModalName.trim() && (
                <div className="rounded-lg bg-primary/60 border border-secondary px-3 py-2 text-xs text-muted-foreground">
                  Auto SKU format:{" "}
                  <span className="font-mono font-semibold text-navy">
                    {catModalMode === "category"
                      ? `${getCategorySkuPrefix(
                          [
                            ...categories,
                            {
                              id: "__preview__",
                              name: catModalName.trim(),
                              slug: catModalName.trim().toLowerCase().replace(/\s+/g, "-"),
                              description: "",
                              image: "",
                            },
                          ],
                          "__preview__"
                        )}001`
                      : `${getCategorySkuPrefix(
                          categories.map((c) =>
                            c.id === catModalParentId
                              ? {
                                  ...c,
                                  subcategories: [
                                    ...(c.subcategories || []),
                                    {
                                      id: "__preview_sub__",
                                      categoryId: c.id,
                                      name: catModalName.trim(),
                                      slug: catModalName.trim().toLowerCase().replace(/\s+/g, "-"),
                                    },
                                  ],
                                }
                              : c
                          ),
                          catModalParentId,
                          "__preview_sub__"
                        )}001`}
                  </span>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-muted-foreground hover:bg-muted rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCatModal || !catModalName.trim()}
                  className="bg-navy text-white px-5 py-2 rounded-md text-sm font-semibold hover:bg-gold transition-colors disabled:opacity-60"
                >
                  {savingCatModal ? "Saving..." : catModalMode === "category" ? "Create Category" : "Create Subcategory"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
