# Direct vendor payments, seller contact details and Contact Us: design

Status: built on `feat/direct-vendor-payments` in both repositories, 2026-12-27. Not merged.
Supersedes the "who receives the money" decision in `2026-10-16-manual-payments-design.md`.

## Why

The product owner relayed that vendors want shoppers to see their store details (phone and payment
details) and that a Contact Us block with GrottoMore's email and numbers should sit at the top of the
opening page. The team then decided that shoppers pay each vendor directly instead of paying
GrottoMore. Later, vendors and shoppers will pay GrottoMore subscription fees for perks; that is out of
scope here.

## Decisions made with the team

- Shoppers pay each seller directly. Checkout already creates one order per seller; each order is paid
  separately to that seller.
- The seller confirms each payment (not GrottoMore admins).
- Payment numbers appear only after the order is placed, never on the product page.
- The product page shows a "Sold by" box: store name and logo, location, about, call and WhatsApp
  buttons. Vendors get a separate WhatsApp number field.
- A Contact Us bar sits at the top of every page (not just the homepage), collapsing to a "Contact us"
  toggle on phones; the same details go in the footer.
- Approach A: extend the existing payments app (an optional vendor on `PaymentAccount`) rather than a
  parallel vendor-payments model or payment fields on `Vendor`.

## What was built

### Backend (`discount-ecommerce-api`)

- `PaymentAccount.vendor` (nullable FK). Null = GrottoMore's own account, used for orders of products
  GrottoMore sells itself (orders with no vendor). Set = that seller's account.
- `Vendor.whatsapp`.
- Seller endpoints (approved vendor admins only, scoped to their own vendor):
  - `GET/POST /api/payments/vendor/accounts/`, `GET/PATCH/DELETE /api/payments/vendor/accounts/<id>/`
  - `GET /api/payments/vendor/submissions/` (filter `status`)
  - `POST /api/payments/vendor/submissions/<id>/confirm/`, `.../reject/` (reason required)
- A proof must be paid into an account belonging to the order's own seller (`account.vendor ==
  order.vendor` for every order). So one proof can't cover two sellers' orders.
- `GET /api/payments/accounts/` (public) now lists GrottoMore's accounts only.
- `OrderSerializer.payment_accounts`: the active accounts for that order's seller, returned only to the
  shopper who placed it and only while the order is pending. Checkout returns it too.
- `OrderSerializer.vendor` adds `phone` and `whatsapp`, so a shopper can reach a seller who hasn't added
  payment details.
- `ProductVendorSerializer` adds `logo`, `about`, `address`, `phone`, `whatsapp`, `business_email`.
- Notifications: a new proof notifies the seller's owners (or platform admins for GrottoMore accounts);
  review messages name the seller ("Ama's Kitchenware received your payment…").
- Seller owners are emailed whenever one of their payment accounts is added, changed, removed or moved
  to another store, by them or by an admin.
- Admin endpoints keep working; admins can still confirm/reject any payment (disputes) and edit any
  account. Admin account list accepts `?vendor__isnull=true` / `?vendor=<id>`.

### Frontend (`grottomore-frontend`)

- `SellerPayment` component: one order's payment, showing that seller's accounts, the exact amount, and
  the proof form for that order only. If the seller has no accounts, it shows their phone/WhatsApp.
- Checkout: the "How to pay" step explains sellers are paid directly; after placing, one payment card
  per seller.
- Order page: pays the order's own seller from `payment_accounts`.
- Vendor dashboard: a Payments section (proof review queue + "Where shoppers pay you" accounts),
  reusing the admin `PaymentsAdmin` and `ResourceManager` screens; a warning banner when an approved
  seller has no active account; WhatsApp and Location fields on the store profile.
- Product page: "Sold by" box (internal vendor products only, not external retailer deals).
- `ContactBar` in `Layout` (top of every page) and a Contact us column in the footer, driven by
  `VITE_CONTACT_EMAIL`, `VITE_CONTACT_PHONE`, `VITE_CONTACT_WHATSAPP`.
- Admin "Payment accounts" screen now shows GrottoMore's own accounts only.

## Calls made by the builder (check these)

1. **Contact details come from deployment env vars, not code.** Anything unset is hidden, and if all
   are unset the bar is hidden. This means no placeholder number can ever go live, but the real details
   must be set in Vercel before the bar appears.
2. **Seller with no payment account:** checkout still lets the shopper place the order; the order shows
   the seller's phone/WhatsApp and the seller sees a dashboard warning. Checkout is not blocked.
3. **GrottoMore's own accounts stay** for products with no vendor; they are no longer shown for
   vendor orders.
4. **Existing pending orders** for vendors now show that vendor's accounts. Proofs already submitted
   against GrottoMore accounts can still be confirmed by admins as before.
5. **Admins can still review any payment** and edit any account through the API, as a dispute
   fallback. There is no admin UI yet for editing a specific seller's accounts.
6. **Account-change emails** go to the seller's owners on every add/change/remove/move, to make a
   hijacked seller login redirecting payments visible.
7. **Seller contact fields aren't validated** (matches the existing `phone` field). WhatsApp links
   convert local `0XXXXXXXXX` numbers to `233XXXXXXXXX`.
8. **Business email is public** on the product payload (the owner asked for store details); the UI
   shows only phone, WhatsApp and location.

## Open issues for the team

- **Coupons now cost the seller.** Checkout splits a GrottoMore coupon's discount across the sellers'
  orders, so a seller paid directly receives less. Decide who funds coupons (seller-specific coupons,
  GrottoMore reimbursing, or disabling coupons on seller orders).
- **Disputes.** GrottoMore no longer holds the money; if a seller never delivers, admins can see the
  proof but can't refund. A policy (and maybe a "report a seller" flow) is needed.
- **Real contact details** for the env vars.
- Subscriptions (planned) are not started.

## Verification

- Backend: 248 passed, 1 failed (`test_phone_verification_invalid`, also fails on master; unrelated).
  24 new tests in `api/payments/tests/test_vendor_payments.py`.
- Frontend: `npm test` 35/35, `vite build` passes, eslint clean on changed files. `tsc` reports 3
  errors, all in files this change doesn't touch.
- Clicked through locally (backend + frontend in containers, seeded data): product page "Sold by" and
  Contact bar (desktop and phone); two-seller checkout showing one payment card per seller; proof
  submitted to seller A; seller A confirmed it in the dashboard; order became paid; seller and shopper
  notifications and emails had the right recipients and wording; seller B (no account) showed their
  phone instead.
