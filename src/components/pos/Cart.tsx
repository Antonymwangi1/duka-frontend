"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShoppingCart,
  Loader2,
  Percent,
  Banknote,
  Smartphone,
  StickyNote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CartItem, CartItemType } from "./CartItem";
import api from "@/lib/axios";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrency } from "@/hooks/useCurrency";

interface CartProps {
  items: CartItemType[];
  lastAddedId?: string | null;
  onIncrease: (productId: string) => void;
  onDecrease: (productId: string) => void;
  onSetQuantity: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
  onClear: () => void;
}

export function Cart({
  items,
  lastAddedId,
  onIncrease,
  onDecrease,
  onSetQuantity,
  onRemove,
  onClear,
}: CartProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { money } = useCurrency();
  const listEndRef = useRef<HTMLDivElement>(null);

  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "MPESA">("CASH");
  const [discountInput, setDiscountInput] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [cashGivenInput, setCashGivenInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-scroll to newest item when added
  useEffect(() => {
    if (lastAddedId) {
      listEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [lastAddedId, items.length]);

  const subtotal = items.reduce(
    (sum, item) => sum + Number(item.product.sellingPrice) * item.quantity,
    0,
  );
  const discount = Math.min(100, Math.max(0, Number(discountInput) || 0));
  const discountAmount = (subtotal * discount) / 100;
  const total = Math.max(0, subtotal - discountAmount);

  const parsedCashGiven =
    cashGivenInput.trim() === "" ? total : Number(cashGivenInput);
  const isCashInsufficient =
    paymentMethod === "CASH" &&
    (Number.isNaN(parsedCashGiven) || parsedCashGiven < total);
  const changeDue =
    paymentMethod === "CASH" && !isCashInsufficient
      ? parsedCashGiven - total
      : 0;

  const handleCheckout = async () => {
    if (items.length === 0) return;

    if (isCashInsufficient) {
      setError(`Cash received must be at least ${money(total)}`);
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const response = await api.post("/api/v1/sales", {
        items: items.map((item) => ({
          productId: item.product.id,
          quantity: item.quantity,
        })),
        paymentMethod,
        discount,
        notes: notes.trim() || undefined,
        amountPaid: paymentMethod === "CASH" ? parsedCashGiven : total,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["reports"], exact: false }),
        queryClient.invalidateQueries({ queryKey: ["products"], exact: false }),
      ]);

      onClear();
      router.push(`/sales/${response.data.sale.id}/receipt`);
    } catch (err: any) {
      setError(err.response?.data?.message ?? "Failed to process sale");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 text-center px-6 py-12">
        <div className="bg-muted/80 rounded-2xl p-5 mb-3">
          <ShoppingCart className="h-8 w-8 text-muted-foreground" />
        </div>
        <p className="font-semibold text-base text-foreground">
          No items in order
        </p>
        <p className="text-sm text-muted-foreground mt-1 max-w-[240px]">
          Tap any product on the left or scan a barcode to start ringing up a
          sale.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* Column Headers for Line Items */}
      <div className="grid grid-cols-12 px-4 py-2 bg-muted/40 border-b border-border/60 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground shrink-0">
        <span className="col-span-5">Item</span>
        <span className="col-span-4 text-center">Qty</span>
        <span className="col-span-3 text-right">Amount</span>
      </div>

      {/* Spacious Scrollable Items List (takes all available height) */}
      <div className="flex-1 overflow-y-auto px-4 divide-y divide-border/60">
        {items.map((item) => {
          const isHighlighted = item.product.id === lastAddedId;
          return (
            <div
              key={item.product.id}
              className={`transition-colors duration-300 rounded-md ${
                isHighlighted ? "bg-primary/5 -mx-2 px-2" : ""
              }`}
            >
              <CartItem
                item={item}
                onIncrease={onIncrease}
                onDecrease={onDecrease}
                onSetQuantity={onSetQuantity}
                onRemove={onRemove}
              />
            </div>
          );
        })}
        <div ref={listEndRef} />
      </div>

      {/* Compact Bottom Checkout Dock */}
      <div className="border-t border-border bg-muted/20 p-3.5 space-y-3 shrink-0">
        {/* Payment Method Pill Toggle + Discount + Notes Toggle */}
        <div className="grid grid-cols-12 gap-2 items-center">
          {/* Cash / M-Pesa segmented toggle */}
          <div className="col-span-6 grid grid-cols-2 bg-muted p-1 rounded-lg border border-border/60">
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("CASH");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                paymentMethod === "CASH"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Banknote className="w-3.5 h-3.5" />
              Cash
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentMethod("MPESA");
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
                paymentMethod === "MPESA"
                  ? "bg-background text-emerald-600 shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              M-Pesa
            </button>
          </div>

          {/* Compact Discount input */}
          <div className="col-span-4 relative">
            <Input
              type="number"
              min={0}
              max={100}
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              placeholder="Disc %"
              className="h-9 pr-7 text-xs bg-background"
            />
            <Percent className="w-3.5 h-3.5 text-muted-foreground absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Note toggle button */}
          <Button
            type="button"
            variant={showNotes || notes ? "secondary" : "outline"}
            size="sm"
            onClick={() => setShowNotes((v) => !v)}
            className="col-span-2 h-9 px-0"
            title="Add sale note"
          >
            <StickyNote className="w-4 h-4" />
          </Button>
        </div>

        {/* Cash Tendered + Live Change Strip (only for Cash) */}
        {paymentMethod === "CASH" && (
          <div className="flex items-center gap-2 bg-background p-2 rounded-lg border border-border/70">
            <span className="text-xs font-medium text-muted-foreground shrink-0 pl-1">
              Cash Given:
            </span>
            <Input
              type="number"
              min={0}
              value={cashGivenInput}
              onChange={(e) => {
                setCashGivenInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder={money(total)}
              className="h-8 text-sm font-semibold border-0 shadow-none focus-visible:ring-0 px-1.5 bg-transparent tabular-nums"
            />
            {cashGivenInput.trim() !== "" && (
              <div
                className={`text-xs font-bold px-2.5 py-1 rounded-md shrink-0 tabular-nums ${
                  isCashInsufficient
                    ? "bg-destructive/10 text-destructive"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                }`}
              >
                {isCashInsufficient
                  ? `Short ${money(total - parsedCashGiven)}`
                  : `Change ${money(changeDue)}`}
              </div>
            )}
          </div>
        )}

        {/* Collapsible Notes Field */}
        {showNotes && (
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add customer name or order note..."
            className="h-8 text-xs bg-background"
          />
        )}

        {/* Totals Summary Row */}
        <div className="flex items-baseline justify-between pt-1">
          <div className="text-xs text-muted-foreground space-x-2 tabular-nums">
            <span>Subtotal {money(subtotal)}</span>
            {discount > 0 && (
              <span className="text-amber-600 font-medium">
                (-{discount}% / -{money(discountAmount)})
              </span>
            )}
          </div>
          <div className="text-right tabular-nums">
            <span className="text-xs text-muted-foreground mr-2">Total</span>
            <span className="text-xl font-extrabold text-foreground">
              {money(total)}
            </span>
          </div>
        </div>

        {error && (
          <div className="bg-destructive/10 text-destructive text-xs font-medium rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        {/* Primary Charge CTA */}
        <Button
          className="w-full h-11 text-base font-bold shadow-sm"
          onClick={handleCheckout}
          disabled={isSubmitting || items.length === 0 || isCashInsufficient}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Completing Sale...
            </>
          ) : (
            `Charge ${money(total)}`
          )}
        </Button>
      </div>
    </div>
  );
}
