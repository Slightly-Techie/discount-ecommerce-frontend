export interface PaymentAccount {
  id: string;
  /** The seller this account belongs to; null for GrottoMore's own accounts. */
  vendor: string | null;
  /** Admin views only. */
  vendor_name?: string | null;
  kind: 'bank' | 'momo';
  provider: string;
  account_name: string;
  account_number: string;
  branch: string;
  instructions: string;
  is_active: boolean;
  sort_order: number;
}

/** The fields a shopper sees, e.g. on a seller's product page. */
export type PublicPaymentAccount = Pick<
  PaymentAccount,
  'id' | 'kind' | 'provider' | 'account_name' | 'account_number' | 'branch' | 'instructions'
>;

export type PaymentStatus = 'submitted' | 'confirmed' | 'rejected';

export interface OrderPayment {
  status: PaymentStatus;
  rejection_reason: string;
}

export interface PaymentSubmission {
  id: string;
  status: PaymentStatus;
  amount_expected: string;
  account: PaymentAccount;
  reference: string;
  sender_name: string;
  sender_number: string;
  screenshot_url: string | null;
  rejection_reason: string;
  reviewed_at: string | null;
  created_at: string;
  orders: string[];
}

export interface AdminPaymentSubmission extends PaymentSubmission {
  user_email: string;
  user_name: string;
  order_details: { id: string; total: string; status: string }[];
}
