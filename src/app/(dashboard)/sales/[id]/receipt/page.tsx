"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import api from "@/lib/axios";
import { useAuthStore } from "@/store/auth.store";
import Link from "next/link";

interface ReceiptItem {
  name: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  subtotal: number;
}

interface ReceiptData {
  receiptNumber: string;
  date: string;
  cashier: string;
  paymentMethod: string;
  mpesaCode?: string;
  currency: string;
  shopName?: string;
  shopAddress?: string;
  shopPhone?: string;
  shopPin?: string;
  items: ReceiptItem[];
  subtotal: number;
  discount?: number;
  tax?: number;
  amountPaid?: number;
  changeDue?: number;
  totalAmount: number;

}

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { shop } = useAuthStore();

  const { data: receipt, isLoading } = useQuery<ReceiptData>({
    queryKey: ["receipt", id],
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await api.get(`/api/v1/sales/${id}/receipt`);
      return response.data.receipt;
    },
  });

  const handlePrint = () => window.print();

  if (isLoading) {
    return (
      <div className="max-w-sm mx-auto space-y-3 p-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-96 w-full rounded-md" />
      </div>
    );
  }

  if (!receipt) {
    return (
      <div className="max-w-sm mx-auto text-center py-16 px-4">
        <p className="text-sm text-muted-foreground">Receipt not found.</p>
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={() => router.push("/pos")}
        >
          Back to POS
        </Button>
      </div>
    );
  }

  const currency = receipt.currency || "KES";
  const shopName = receipt.shopName || shop?.shopName || "DUKA";
  const shopAddress = receipt.shopAddress || shop?.address;
  const shopPhone = receipt.shopPhone || shop?.shopPhone;
  const discount = receipt.discount ?? 0;
  const tax = receipt.tax ?? 0;
  const amountPaid = receipt.amountPaid ?? 0;
  const changeDue =
    receipt.changeDue !== undefined
      ? receipt.changeDue
      : receipt.paymentMethod === "CASH" && amountPaid > receipt.totalAmount
        ? amountPaid - receipt.totalAmount
        : 0;

  const formattedDate = new Date(receipt.date).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });

  const formattedTime = new Date(receipt.date).toLocaleTimeString("en-KE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <div className="min-h-screen bg-muted/40 py-6 px-3 print:bg-white print:p-0">
      <div className="max-w-[380px] mx-auto space-y-4 print:max-w-none print:w-[80mm]">
        {/* Toolbar — hidden on print */}
        <div className="flex items-center justify-between gap-2 print:hidden">
          <Link href="/pos">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              POS
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-1.5" />
              Print Receipt
            </Button>
            <Link href="/pos">
              <Button size="sm">
                <ShoppingCart className="h-4 w-4 mr-1.5" />
                New Sale
              </Button>
            </Link>
          </div>
        </div>

        {/* Paper Receipt */}
        <article className="bg-white text-zinc-900 border border-zinc-200 shadow-sm rounded-sm px-5 py-6 font-mono text-xs leading-relaxed print:border-none print:shadow-none print:px-1 print:py-2">
          {/* Business Header */}
          <header className="text-center space-y-0.5">
            <h1 className="text-base font-bold tracking-wider uppercase">
              {shopName}
            </h1>
            {shopAddress && (
              <p className="text-[11px] text-zinc-600">{shopAddress}</p>
            )}
            {shopPhone && (
              <p className="text-[11px] text-zinc-600">Tel: {shopPhone}</p>
            )}
            {receipt.shopPin && (
              <p className="text-[11px] text-zinc-600">PIN: {receipt.shopPin}</p>
            )}
            <p className="text-[10px] tracking-widest uppercase pt-1 font-semibold text-zinc-700">
              *** OFFICIAL RECEIPT ***
            </p>
          </header>

          <div className="border-t border-dashed border-zinc-400 my-3" />

          {/* Transaction Metadata */}
          <section className="space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span className="text-zinc-600">RECEIPT NO:</span>
              <span className="font-semibold">{receipt.receiptNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">DATE / TIME:</span>
              <span>
                {formattedDate} {formattedTime}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">SERVED BY:</span>
              <span className="uppercase">{receipt.cashier}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">PAY METHOD:</span>
              <span className="font-semibold uppercase">
                {receipt.paymentMethod}
              </span>
            </div>
            {receipt.mpesaCode && (
              <div className="flex justify-between">
                <span className="text-zinc-600">M-PESA REF:</span>
                <span className="font-semibold uppercase">
                  {receipt.mpesaCode}
                </span>
              </div>
            )}
          </section>

          <div className="border-t border-dashed border-zinc-400 my-3" />

          {/* Line Items */}
          <section>
            <div className="grid grid-cols-12 text-[10px] font-bold uppercase text-zinc-600 pb-1.5 border-b border-zinc-300">
              <span className="col-span-6">Item</span>
              <span className="col-span-2 text-right">Qty</span>
              <span className="col-span-2 text-right">Price</span>
              <span className="col-span-2 text-right">Total</span>
            </div>

            <div className="divide-y divide-dashed divide-zinc-200">
              {receipt.items.map((item, index) => (
                <div key={index} className="py-2">
                  <div className="grid grid-cols-12 items-start gap-1">
                    <span className="col-span-6 font-medium text-zinc-900 break-words">
                      {item.name}
                    </span>
                    <span className="col-span-2 text-right text-zinc-700 tabular-nums">
                      {item.quantity}
                    </span>
                    <span className="col-span-2 text-right text-zinc-700 tabular-nums">
                      {item.unitPrice.toLocaleString()}
                    </span>
                    <span className="col-span-2 text-right font-semibold text-zinc-900 tabular-nums">
                      {item.subtotal.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="border-t border-dashed border-zinc-400 my-3" />

          {/* Totals & Payment Breakdown */}
          <section className="space-y-1 text-[11px] tabular-nums">
            <div className="flex justify-between">
              <span className="text-zinc-600">ITEMS COUNT:</span>
              <span>
                {receipt.items.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </div>

            <div className="flex justify-between">
              <span className="text-zinc-600">SUBTOTAL:</span>
              <span>
                {currency} {receipt.subtotal.toLocaleString()}
              </span>
            </div>

            {discount > 0 && (
              <div className="flex justify-between text-zinc-800">
                <span>DISCOUNT:</span>
                <span>
                  -{currency} {discount.toLocaleString()}
                </span>
              </div>
            )}

            {tax > 0 && (
              <div className="flex justify-between text-zinc-700">
                <span>TAX / VAT:</span>
                <span>
                  {currency} {tax.toLocaleString()}
                </span>
              </div>
            )}

            <div className="border-t border-zinc-800 my-1.5" />

            <div className="flex justify-between text-sm font-bold text-zinc-950">
              <span>TOTAL DUE:</span>
              <span>
                {currency} {receipt.totalAmount.toLocaleString()}
              </span>
            </div>

            {receipt.paymentMethod === "CASH" && amountPaid > 0 && (
              <>
                <div className="flex justify-between pt-1">
                  <span className="text-zinc-600">CASH TENDERED:</span>
                  <span>
                    {currency} {amountPaid.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-semibold">
                  <span className="text-zinc-600">CHANGE:</span>
                  <span>
                    {currency} {Math.max(0, changeDue).toLocaleString()}
                  </span>
                </div>
              </>
            )}
          </section>

          <div className="border-t border-dashed border-zinc-400 my-3" />

          {/* Receipt Footer */}
          <footer className="text-center space-y-1">
            <p className="font-semibold text-zinc-800">
              THANK YOU FOR SHOPPING WITH US!
            </p>
            <p className="text-[10px] text-zinc-500">
              Goods sold are not returnable unless defective.
            </p>
            <p className="text-[10px] text-zinc-500 pt-1">
              Powered by Duka
            </p>
          </footer>
        </article>
      </div>
    </div>
  );
}