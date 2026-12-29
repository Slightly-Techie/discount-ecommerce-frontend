import { Info } from "lucide-react";

import { PaymentAccountsList } from "@/components/PaymentAccountsList";
import { PaymentProofForm } from "@/components/PaymentProofForm";
import { phoneHref, whatsappHref } from "@/lib/contact";
import type { PaymentAccount, PaymentSubmission } from "@/types/payments";

export interface PayableOrder {
  id: string;
  total: string;
  vendor?: { name: string; phone?: string | null; whatsapp?: string | null } | null;
  payment_accounts?: PaymentAccount[];
}

interface Props {
  order: PayableOrder;
  defaultSenderName?: string;
  onSubmitted: (submission: PaymentSubmission) => void;
}

/**
 * How to pay one order. Sellers are paid directly, so the accounts are that seller's
 * own (or GrottoMore's, for products GrottoMore sells itself), and the proof covers
 * this order only.
 */
export function SellerPayment({ order, defaultSenderName, onSubmitted }: Props) {
  const accounts = order.payment_accounts ?? [];
  const payee = order.vendor?.name || "GrottoMore";

  if (accounts.length === 0) {
    const phone = order.vendor?.phone;
    const whatsapp = order.vendor?.whatsapp;
    return (
      <div className="flex items-start gap-2 rounded-md bg-deal-subtle p-3 text-sm text-deal-strong">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>
          {payee} hasn’t added payment details yet.
          {phone || whatsapp ? " Contact them to arrange payment: " : " Please check back soon."}
          {phone && (
            <a href={phoneHref(phone)} className="font-semibold underline">
              call {phone}
            </a>
          )}
          {phone && whatsapp && " or "}
          {whatsapp && (
            <a href={whatsappHref(whatsapp)} target="_blank" rel="noreferrer" className="font-semibold underline">
              WhatsApp {whatsapp}
            </a>
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PaymentAccountsList accounts={accounts} amount={order.total} payee={payee} />
      <h3 className="text-base font-bold">Paid {payee} already? Send the details.</h3>
      <PaymentProofForm
        accounts={accounts}
        target={{ orderIds: [order.id] }}
        defaultSenderName={defaultSenderName}
        onSubmitted={onSubmitted}
      />
    </div>
  );
}
