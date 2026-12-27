import { Landmark } from "lucide-react";
import { adminApi, vendorPaymentsApi } from "@/lib/api";
import type { ListParams } from "@/types/api";
import type { PaymentAccount } from "@/types/payments";
import { ColumnConfig, FieldConfig, ResourceManager } from "./ResourceManager";

const FIELDS: FieldConfig[] = [
  {
    name: "kind",
    label: "Type",
    type: "select",
    required: true,
    defaultValue: "momo",
    options: [
      { value: "momo", label: "Mobile money" },
      { value: "bank", label: "Bank account" },
    ],
  },
  {
    name: "provider",
    label: "Network or bank",
    type: "text",
    required: true,
    placeholder: "MTN MoMo, Telecel Cash, AirtelTigo Money, or the bank name",
  },
  { name: "account_name", label: "Account name", type: "text", required: true, help: "The name shoppers will see when sending" },
  { name: "account_number", label: "Account or MoMo number", type: "text", required: true },
  { name: "branch", label: "Branch (banks only)", type: "text" },
  { name: "instructions", label: "Instructions for shoppers", type: "textarea", placeholder: "e.g. Use your order number as the reference" },
  { name: "sort_order", label: "Display order", type: "number", defaultValue: 0, help: "Lower numbers show first" },
  { name: "is_active", label: "Show to shoppers", type: "boolean", defaultValue: true },
];

const COLUMNS: ColumnConfig<PaymentAccount>[] = [
  { header: "Account", render: (a) => <span className="font-medium">{a.provider}</span> },
  { header: "Name", render: (a) => a.account_name },
  { header: "Number", render: (a) => <span className="font-mono text-xs">{a.account_number}</span> },
  { header: "Type", render: (a) => (a.kind === "bank" ? "Bank" : "MoMo") },
  { header: "Shoppers", render: (a) => (a.is_active ? "Shown" : "Hidden") },
];

// GrottoMore's own accounts only: they're used for products GrottoMore sells itself.
// Sellers' accounts are managed by each seller (see SellerPaymentAccounts).
const platformAccountsApi = {
  ...adminApi.paymentAccounts,
  list: (params?: ListParams) => adminApi.paymentAccounts.list({ ...params, vendor__isnull: true }),
};

export function PaymentAccountsAdmin() {
  return (
    <ResourceManager<PaymentAccount>
      title="GrottoMore payment accounts"
      icon={<Landmark className="h-5 w-5" />}
      singular="Payment account"
      queryKey={["admin", "payment-accounts"]}
      api={platformAccountsApi}
      columns={COLUMNS}
      fields={FIELDS}
      searchPlaceholder="Search accounts…"
    />
  );
}

/** A seller's own accounts: shoppers see them on orders from this seller and pay into them directly. */
export function SellerPaymentAccounts() {
  return (
    <ResourceManager<PaymentAccount>
      title="Where shoppers pay you"
      icon={<Landmark className="h-5 w-5" />}
      singular="Payment account"
      queryKey={["vendor", "payment-accounts"]}
      api={vendorPaymentsApi.accounts}
      columns={COLUMNS}
      fields={FIELDS.map((f) =>
        f.name === "account_name" ? { ...f, help: "The name shoppers see when they send you money" } : f,
      )}
      searchPlaceholder="Search accounts…"
    />
  );
}
