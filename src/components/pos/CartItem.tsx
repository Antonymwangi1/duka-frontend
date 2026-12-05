"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Product } from "@/types";
import { useCurrency } from "@/hooks/useCurrency";

export interface CartItemType {
  product: Product;
  quantity: number;
  onSetQuantity?: (productId: string, quantity: number) => void;
}

interface CartItemProps {
  item: CartItemType;
  onIncrease: (productId: string) => void;
  onDecrease: (productId: string) => void;
  onRemove: (productId: string) => void;
  onSetQuantity?: (productId: string, quantity: number) => void;
}

export function CartItem({
  item,
  onIncrease,
  onDecrease,
  onRemove,
  onSetQuantity,
}: CartItemProps) {
  const { money } = useCurrency();
  const unitPrice = Number(item.product.sellingPrice);
  const subtotal = unitPrice * item.quantity;
  const maxStock = Number(item.product.stockQuantity);
  const isAtMaxStock = item.quantity >= maxStock;
  const isLowStockRemaining = maxStock - item.quantity <= 3 && maxStock > 0;

  const [qtyDraft, setQtyDraft] = useState(String(item.quantity));

  useEffect(() => {
    setQtyDraft(String(item.quantity));
  }, [item.quantity]);

  const commitQuantity = () => {
    if (!onSetQuantity) {
      setQtyDraft(String(item.quantity));
      return;
    }

    const parsed = Math.floor(Number(qtyDraft));
    if (Number.isNaN(parsed) || parsed <= 0) {
      setQtyDraft(String(item.quantity));
      return;
    }

    const clamped = Math.min(parsed, Math.max(1, maxStock));
    setQtyDraft(String(clamped));
    if (clamped !== item.quantity) {
      onSetQuantity(item.product.id, clamped);
    }
  };

  return (
    <div className="flex items-center gap-2.5 py-2.5 border-b border-border last:border-0">
      {/* Product info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium leading-tight truncate">
          {item.product.name}
        </p>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 tabular-nums">
          <span>
            {money(unitPrice)} / {item.product.unit || "pc"}
          </span>
          {isLowStockRemaining && (
            <span className="text-amber-600 font-medium">
              • {maxStock} left
            </span>
          )}
        </div>
      </div>

      {/* Quantity stepper / direct input */}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-7 w-7"
          aria-label={`Decrease quantity of ${item.product.name}`}
          onClick={() => onDecrease(item.product.id)}
        >
          <Minus className="h-3 w-3" />
        </Button>

        {onSetQuantity ? (
          <Input
            type="number"
            min={1}
            max={maxStock}
            value={qtyDraft}
            aria-label={`Quantity of ${item.product.name}`}
            onChange={(e) => setQtyDraft(e.target.value)}
            onBlur={commitQuantity}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.currentTarget.blur();
              }
            }}
            className="h-7 w-11 px-1 text-center text-sm font-medium tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        ) : (
          <span className="w-8 text-center text-sm font-medium tabular-nums">
            {item.quantity}
          </span>
        )}

        <Button
          type="button"
          variant="outline"
          size="icon"
          className="h-7 w-7"
          disabled={isAtMaxStock}
          aria-label={`Increase quantity of ${item.product.name}`}
          onClick={() => onIncrease(item.product.id)}
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>

      {/* Subtotal */}
      <div className="text-right shrink-0 w-20 tabular-nums">
        <p className="text-sm font-semibold">{money(subtotal)}</p>
      </div>

      {/* Remove */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
        aria-label={`Remove ${item.product.name} from cart`}
        onClick={() => onRemove(item.product.id)}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
