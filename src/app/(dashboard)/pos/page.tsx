"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import {
  ArrowLeft,
  Search,
  Barcode,
  Trash2,
  ShoppingCart,
  Loader2,
  X,
  LayoutGrid,
} from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Cart } from "@/components/pos/Cart";
import { CartItemType } from "@/components/pos/CartItem";
import { Product } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { useProducts } from "@/hooks/useProducts";
import { useCurrency } from "@/hooks/useCurrency";
import { useAuthStore } from "@/store/auth.store";

export default function NewSalePage() {
  const [cartItems, setCartItems] = useState<CartItemType[]>([]);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileView, setMobileView] = useState<"products" | "cart">("products");

  const searchInputRef = useRef<HTMLInputElement>(null);
  const { money } = useCurrency();
  const { shop } = useAuthStore();

  const debouncedSearch = useDebounce(searchQuery, 250);
  const { data, isLoading, isError } = useProducts(1, debouncedSearch);
  const products: Product[] = data?.products ?? [];

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of products) {
      if (p.category?.id && p.category?.name) {
        map.set(p.category.id, p.category.name);
      } else if (p.category?.name) {
        map.set(p.category.name, p.category.name);
      }
    }
    return Array.from(map.entries());
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (selectedCategory === "all") return products;
    return products.filter(
      (p) =>
        p.category?.id === selectedCategory ||
        p.category?.name === selectedCategory,
    );
  }, [products, selectedCategory]);

  const cartQuantityByProductId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cartItems) {
      map.set(item.product.id, item.quantity);
    }
    return map;
  }, [cartItems]);

  const pulseAddedItem = (productId: string) => {
    setLastAddedId(productId);
    setTimeout(() => {
      setLastAddedId((curr) => (curr === productId ? null : curr));
    }, 900);
  };

  const handleAddToCart = useCallback((product: Product) => {
    if (product.stockQuantity <= 0) return;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stockQuantity) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });

    pulseAddedItem(product.id);
  }, []);

  const handleIncrease = useCallback((productId: string) => {
    setCartItems((prev) =>
      prev.map((i) =>
        i.product.id === productId && i.quantity < i.product.stockQuantity
          ? { ...i, quantity: i.quantity + 1 }
          : i,
      ),
    );
  }, []);

  const handleDecrease = useCallback((productId: string) => {
    setCartItems((prev) =>
      prev
        .map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity - 1 } : i,
        )
        .filter((i) => i.quantity > 0),
    );
  }, []);

  const handleSetQuantity = useCallback(
    (productId: string, quantity: number) => {
      setCartItems((prev) =>
        prev
          .map((i) => {
            if (i.product.id !== productId) return i;
            const clamped = Math.min(
              Math.max(0, quantity),
              i.product.stockQuantity,
            );
            return { ...i, quantity: clamped };
          })
          .filter((i) => i.quantity > 0),
      );
    },
    [],
  );

  const handleRemove = useCallback((productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const handleClear = useCallback(() => {
    setCartItems([]);
    setLastAddedId(null);
  }, []);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) return;

    const exactMatch = products.find(
      (p) =>
        p.stockQuantity > 0 &&
        ((
          p as Product & { barcode?: string; sku?: string }
        ).barcode?.toLowerCase() === trimmed ||
          (
            p as Product & { barcode?: string; sku?: string }
          ).sku?.toLowerCase() === trimmed ||
          p.name.toLowerCase() === trimmed),
    );

    const candidate =
      exactMatch ??
      (filteredProducts.length === 1 && filteredProducts[0].stockQuantity > 0
        ? filteredProducts[0]
        : null);

    if (candidate) {
      e.preventDefault();
      handleAddToCart(candidate);
      setSearchQuery("");
    }
  };

  const totalItemsCount = useMemo(
    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),
    [cartItems],
  );

  const cartTotal = useMemo(
    () =>
      cartItems.reduce(
        (acc, item) => acc + Number(item.product.sellingPrice) * item.quantity,
        0,
      ),
    [cartItems],
  );

  const shopLabel =
    (shop as { shopName?: string; name?: string } | null)?.shopName ||
    (shop as { shopName?: string; name?: string } | null)?.name ||
    "POS Terminal";

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-[1600px] mx-auto p-2 sm:p-3 gap-2.5 overflow-hidden bg-background">
      {/* Compact Top Bar */}
      <header className="flex items-center justify-between gap-3 bg-card px-3.5 py-2 rounded-xl border border-border/60 shadow-xs shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/sales"
            className={buttonVariants({
              variant: "ghost",
              size: "icon-sm",
              className: "rounded-lg shrink-0",
            })}
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="text-sm sm:text-base font-bold text-foreground truncate">
            {shopLabel}
          </h1>
          <Badge
            variant="outline"
            className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-semibold border-emerald-500/20 shrink-0"
          >
            LIVE
          </Badge>
        </div>

        {/* Mobile View Switcher */}
        <div className="flex lg:hidden items-center bg-muted p-1 rounded-lg border border-border/60">
          <button
            type="button"
            onClick={() => setMobileView("products")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
              mobileView === "products"
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Items
          </button>
          <button
            type="button"
            onClick={() => setMobileView("cart")}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums ${
              mobileView === "cart"
                ? "bg-background text-primary shadow-xs"
                : "text-muted-foreground"
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Order ({totalItemsCount})
          </button>
        </div>

        {/* Desktop Order Quick Status */}
        <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground">
          <span>
            Press{" "}
            <kbd className="px-1.5 py-0.5 bg-muted rounded border text-[10px] font-mono">
              Enter
            </kbd>{" "}
            after scanning
          </span>
        </div>
      </header>

      {/* Main Split Workspace: 6 cols Products / 6 cols Current Order */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* LEFT: Product Catalog (6 cols = 50% width) */}
        <section
          className={`lg:col-span-6 flex-col gap-2.5 min-h-0 ${
            mobileView === "products" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Search + Categories */}
          <div className="bg-card p-2.5 rounded-xl border border-border/60 shadow-xs flex flex-col gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  placeholder="Search product, SKU, or scan barcode..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  className="pl-9 pr-8 bg-background border-border/80 h-9 text-sm"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => searchInputRef.current?.focus()}
                className="shrink-0 h-9 w-9"
                title="Focus scanner input"
              >
                <Barcode className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>

            {categories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={selectedCategory === "all" ? "default" : "secondary"}
                  className="h-7 px-2.5 text-xs rounded-full shrink-0"
                  onClick={() => setSelectedCategory("all")}
                >
                  All
                </Button>
                {categories.map(([id, name]) => (
                  <Button
                    key={id}
                    type="button"
                    size="sm"
                    variant={selectedCategory === id ? "default" : "secondary"}
                    className="h-7 px-2.5 text-xs rounded-full shrink-0"
                    onClick={() => setSelectedCategory(id)}
                  >
                    {name}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {/* Product Grid */}
          <div className="flex-1 bg-card rounded-xl border border-border/60 shadow-xs p-2.5 overflow-y-auto">
            {isLoading ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-sm">Loading products...</span>
              </div>
            ) : isError ? (
              <div className="h-full flex items-center justify-center text-destructive text-sm">
                Failed to load products. Please check connection.
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                No products match your search.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {filteredProducts.map((product) => {
                  const isOutOfStock = product.stockQuantity <= 0;
                  const qtyInCart =
                    cartQuantityByProductId.get(product.id) ?? 0;

                  return (
                    <button
                      key={product.id}
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleAddToCart(product)}
                      className={`group relative flex flex-col justify-between p-2.5 h-24 bg-background border rounded-xl text-left transition-all active:scale-[0.98] ${
                        isOutOfStock
                          ? "opacity-45 cursor-not-allowed border-border/60"
                          : qtyInCart > 0
                            ? "border-primary ring-1 ring-primary/20 bg-primary/[0.03]"
                            : "border-border/70 hover:border-primary/50 hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="text-xs font-semibold text-foreground line-clamp-2 leading-snug">
                          {product.name}
                        </span>
                        {qtyInCart > 0 && (
                          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-bold shrink-0 tabular-nums">
                            {qtyInCart}
                          </span>
                        )}
                      </div>

                      <div className="flex items-end justify-between gap-1 tabular-nums">
                        <span className="text-sm font-bold text-foreground">
                          {money(product.sellingPrice)}
                        </span>
                        <span
                          className={`text-[10px] font-medium ${
                            isOutOfStock
                              ? "text-destructive"
                              : "text-muted-foreground"
                          }`}
                        >
                          {isOutOfStock
                            ? "Out"
                            : `${product.stockQuantity} left`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mobile Sticky Cart Bar */}
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileView("cart")}
              className="lg:hidden flex items-center justify-between bg-primary text-primary-foreground px-4 py-3 rounded-xl font-semibold text-sm shadow-md shrink-0 tabular-nums"
            >
              <span>
                View Order ({totalItemsCount}{" "}
                {totalItemsCount === 1 ? "item" : "items"})
              </span>
              <span>{money(cartTotal)} →</span>
            </button>
          )}
        </section>

        {/* RIGHT: Full-Height Current Order Panel (6 cols = 50% width) */}
        <section
          className={`lg:col-span-6 bg-card rounded-xl border border-border/60 shadow-xs flex-col min-h-0 overflow-hidden ${
            mobileView === "cart" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Single Clean Order Header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-border/60 shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">
                Current Order
              </h2>
              <Badge variant="secondary" className="tabular-nums text-xs">
                {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"}
              </Badge>
            </div>

            {cartItems.length > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </Button>
            )}
          </div>

          {/* Cart Body + Docked Checkout */}
          <Cart
            items={cartItems}
            lastAddedId={lastAddedId}
            onIncrease={handleIncrease}
            onDecrease={handleDecrease}
            onSetQuantity={handleSetQuantity}
            onRemove={handleRemove}
            onClear={handleClear}
          />
        </section>
      </div>
    </div>
  );
}
