import { Layout } from "@/components/Layout";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { authKeys, useIsAuthenticated } from "@/hooks/useAuth";
import { useVendorMe, useUpdateVendorMe } from "@/hooks/useVendors";
import { useMarkAllNotificationsRead, useNotifications } from "@/hooks/useNotifications";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { AlertTriangle, Store, Info, Package, User as UserIcon, BarChart3, Bell, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VendorProductsPanel } from "@/components/VendorProductsPanel";
import { SellerPaymentAccounts } from "@/components/admin/PaymentAccountsAdmin";
import { PaymentsAdmin, type PaymentReviewSource } from "@/components/admin/PaymentsAdmin";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { productApi, vendorPaymentsApi } from "@/lib/api";
import { productKeys } from "@/hooks/useProducts";
import { isVendorAdmin } from "@/lib/roles";

const SELLER_PAYMENTS: PaymentReviewSource = { key: "vendor", ...vendorPaymentsApi.submissions };

export default function VendorDashboard() {
  const { isAuthenticated, isLoading: authLoading, user } = useIsAuthenticated();
  const { data: vendor, isLoading, error, refetch } = useVendorMe(true, true);
  const updateVendor = useUpdateVendorMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: notificationsPage } = useNotifications({ page_size: 5 }, isAuthenticated);
  const markAllRead = useMarkAllNotificationsRead();
  const notifications = notificationsPage?.results ?? [];
  const hasUnread = notifications.some((n) => !n.is_read);

  // When an admin approves the account while this page is open, unlock it immediately
  const previousStatus = useRef<string | undefined>();
  useEffect(() => {
    const prev = previousStatus.current;
    if (prev && prev !== vendor?.status && vendor?.status === "approved") {
      toast({
        title: "Your vendor account has been approved!",
        description: "You now have full access to your vendor dashboard.",
      });
      queryClient.invalidateQueries({ queryKey: authKeys.user });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    }
    previousStatus.current = vendor?.status;
  }, [vendor?.status, toast, queryClient]);
  const [activeSection, setActiveSection] = useState<"overview" | "products" | "payments" | "profile">("overview");

  // Shoppers can't pay a seller who hasn't said where to send the money.
  const { data: paymentAccounts } = useQuery({
    queryKey: ["vendor", "payment-accounts", "check"],
    queryFn: () => vendorPaymentsApi.accounts.list({ page_size: 1, is_active: true }),
    enabled: vendor?.status === "approved",
  });
  const missingPaymentDetails = vendor?.status === "approved" && paymentAccounts?.count === 0;

  const { data: vendorProducts } = useQuery({
    queryKey: productKeys.list({ vendor: vendor?.id }),
    queryFn: () => productApi.getProducts({ vendor: vendor!.id }),
    enabled: !!vendor?.id,
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    // Wait for the current-user request before deciding, so a page refresh doesn't bounce to login
    if (!authLoading && !isAuthenticated) {
      navigate("/login");
    } else if (!authLoading && user && !isVendorAdmin(user)) {
      navigate("/");
    }
  }, [authLoading, isAuthenticated, user, navigate]);

  const status = vendor?.status;

  const isBlocked = status === "pending" || status === "suspended" || status === "rejected";

  if (!isAuthenticated || (user && !isVendorAdmin(user))) return null;

  return (
    <Layout>
      <div className="flex flex-col md:flex-row min-h-[calc(100vh-var(--header-height,4rem))] bg-gray-100">
        {/* Sidebar on desktop; a scrollable tab strip on phones */}
        <aside className="md:w-64 md:shrink-0 bg-white border-b md:border-b-0 md:shadow-lg flex flex-col">
          <div className="hidden md:block px-6 py-5 border-b">
            <div className="flex items-center gap-2">
              {vendor?.logo ? (
                <img src={vendor.logo} alt="" className="h-8 w-8 rounded object-cover" />
              ) : (
                <Store className="h-5 w-5 text-primary" />
              )}
              <div>
                <h1 className="text-lg font-bold">Vendor Dashboard</h1>
                <p className="text-xs text-muted-foreground truncate">
                  {vendor?.name || user?.email}
                </p>
              </div>
            </div>
          </div>

          <nav className="flex md:flex-col md:flex-1 gap-2 overflow-x-auto px-4 py-3 md:py-6">
            <button
              onClick={() => setActiveSection("overview")}
              className={`flex shrink-0 items-center md:w-full whitespace-nowrap px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === "overview"
                  ? "bg-primary text-white shadow-md"
                  : "hover:bg-gray-100 text-gray-700"
              }`}
            >
              <BarChart3 className="w-4 h-4 mr-3" />
              Overview
            </button>
            <button
              onClick={() => setActiveSection("products")}
              disabled={status !== "approved"}
              className={`flex shrink-0 items-center md:w-full whitespace-nowrap px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === "products"
                  ? "bg-primary text-white shadow-md"
                  : "hover:bg-gray-100 text-gray-700"
              } ${status !== "approved" ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              <Package className="w-4 h-4 mr-3" />
              Products
            </button>
            <button
              onClick={() => setActiveSection("payments")}
              disabled={status !== "approved"}
              className={`flex shrink-0 items-center md:w-full whitespace-nowrap px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === "payments"
                  ? "bg-primary text-white shadow-md"
                  : "hover:bg-gray-100 text-gray-700"
              } ${status !== "approved" ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              <Wallet className="w-4 h-4 mr-3" />
              Payments
            </button>
            <button
              onClick={() => setActiveSection("profile")}
              className={`flex shrink-0 items-center md:w-full whitespace-nowrap px-4 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === "profile"
                  ? "bg-primary text-white shadow-md"
                  : "hover:bg-gray-100 text-gray-700"
              }`}
            >
              <UserIcon className="w-4 h-4 mr-3" />
              Store Profile
            </button>
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="max-w-6xl mx-auto px-4 py-6 md:px-6 md:py-8">
            {/* Page header */}
            <div className="mb-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Store className="hidden sm:block h-8 w-8 text-primary" />
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold">
                    {vendor?.name || "Vendor Dashboard"}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Manage your store, profile, and products.
                  </p>
                </div>
              </div>
            </div>

            {/* Loading / error / status banners */}
            {isLoading && (
              <Card className="mb-6">
                <CardContent className="py-8 text-center text-muted-foreground">
                  Loading your vendor profile…
                </CardContent>
              </Card>
            )}

            {error && (
              <Card className="mb-6">
                <CardContent className="py-6 flex flex-col items-center gap-3">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                  <p className="text-sm text-destructive">
                    Could not load your vendor profile.
                  </p>
                  <Button variant="outline" size="sm" onClick={() => refetch()}>
                    Retry
                  </Button>
                </CardContent>
              </Card>
            )}

            {vendor && isBlocked && (
              <Card className="mb-6 border-amber-300 bg-amber-50/80">
                <CardHeader className="flex flex-row items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <div>
                    <CardTitle className="text-base">
                      {status === "pending" && "Your vendor account is pending approval"}
                      {status === "suspended" && "Your vendor account is suspended"}
                      {status === "rejected" && "Your vendor application was rejected"}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-amber-900">
                  {status === "pending" && (
                    <p>
                      An administrator must approve your account before you can start
                      adding products. You will be notified once your account is approved.
                    </p>
                  )}
                  {status === "suspended" && (
                    <p>
                      Your store is currently suspended. Please contact support or the
                      platform administrator for more information.
                    </p>
                  )}
                  {status === "rejected" && (
                    <>
                      <p>Your application was rejected by an administrator.</p>
                      {vendor.rejection_reason && (
                        <p className="font-medium">
                          Reason: {vendor.rejection_reason}
                        </p>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {missingPaymentDetails && activeSection !== "payments" && (
              <Card className="mb-6 border-amber-300 bg-amber-50/80">
                <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-start gap-2 text-sm">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    Shoppers pay you directly, but you haven’t added a mobile money or bank account yet, so they
                    can’t pay for your orders.
                  </p>
                  <Button size="sm" onClick={() => setActiveSection("payments")}>
                    Add payment details
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Main sections */}
            {activeSection === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Store status
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      <p className="text-2xl font-bold capitalize">
                        {vendor?.status ?? "unknown"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Current approval state of your vendor account.
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total products
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      <p className="text-2xl font-bold">
                        {vendorProducts?.count ?? vendorProducts?.results.length ?? 0}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Number of products listed under your store.
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Account
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      <p className="text-sm font-semibold">
                        {user?.email}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        This dashboard is linked to your vendor account.
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {status === "approved" && vendorProducts && vendorProducts.results.length === 0 && (
                  <Card className="border-primary/40 bg-primary/5">
                    <CardHeader>
                      <CardTitle className="text-base">Add your first product</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                      <p className="text-muted-foreground">
                        Your store is approved. List a product to start selling on GrottoMore.
                      </p>
                      <Button size="sm" onClick={() => setActiveSection("products")}>
                        <Package className="h-4 w-4 mr-1" />
                        Add your first product
                      </Button>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Bell className="h-4 w-4" />
                      Notifications
                    </CardTitle>
                    {hasUnread && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={markAllRead.isPending}
                        onClick={() => markAllRead.mutate()}
                      >
                        Mark all read
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="text-sm">
                    {notifications.length === 0 ? (
                      <p className="text-muted-foreground">
                        {status === "pending"
                          ? "You'll be notified here as soon as an administrator reviews your application."
                          : "No notifications yet."}
                      </p>
                    ) : (
                      <ul className="divide-y">
                        {notifications.map((n) => (
                          <li key={n.id} className="py-3 flex gap-3">
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                n.is_read ? "bg-transparent" : "bg-primary"
                              }`}
                            />
                            <div>
                              <p className={n.is_read ? "" : "font-semibold"}>{n.title}</p>
                              <p className="text-muted-foreground">{n.message}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {activeSection === "profile" && (
              <Card>
                <CardHeader>
                  <CardTitle>Store profile</CardTitle>
                </CardHeader>
                <CardContent>
                  {vendor ? (
                    <form
                      className="space-y-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const form = e.currentTarget as HTMLFormElement;
                        const formData = new FormData(form);
                        const payload = {
                          name: formData.get("vendor_name")?.toString() || undefined,
                          business_email: formData.get("vendor_email")?.toString() || undefined,
                          phone: formData.get("vendor_phone")?.toString() || undefined,
                          whatsapp: formData.get("vendor_whatsapp")?.toString() || undefined,
                          address: formData.get("vendor_address")?.toString() || undefined,
                          website: formData.get("vendor_website")?.toString() || undefined,
                          about: formData.get("vendor_about")?.toString() || undefined,
                        };
                        updateVendor.mutate(payload);
                      }}
                    >
                      <div>
                        <Label htmlFor="vendor_name">Store name</Label>
                        <Input
                          id="vendor_name"
                          name="vendor_name"
                          defaultValue={vendor.name}
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor_email">Business email</Label>
                        <Input
                          id="vendor_email"
                          name="vendor_email"
                          defaultValue={vendor.business_email}
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor_phone">Phone</Label>
                        <Input
                          id="vendor_phone"
                          name="vendor_phone"
                          defaultValue={vendor.phone}
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor_whatsapp">WhatsApp number</Label>
                        <Input
                          id="vendor_whatsapp"
                          name="vendor_whatsapp"
                          defaultValue={vendor.whatsapp || ""}
                          placeholder="e.g. 024 123 4567"
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor_address">Location</Label>
                        <Input
                          id="vendor_address"
                          name="vendor_address"
                          defaultValue={vendor.address || ""}
                          placeholder="e.g. Makola Market, Accra"
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor_website">Website</Label>
                        <Input
                          id="vendor_website"
                          name="vendor_website"
                          defaultValue={vendor.website || ""}
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div>
                        <Label htmlFor="vendor_about">About</Label>
                        <Textarea
                          id="vendor_about"
                          name="vendor_about"
                          defaultValue={vendor.about || ""}
                          disabled={updateVendor.isPending}
                        />
                      </div>
                      <div className="flex flex-col-reverse items-stretch sm:flex-row sm:items-center justify-between gap-2 pt-2">
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Info className="h-3 w-3" />
                          Shoppers see your phone, WhatsApp and location on your products.
                        </p>
                        <Button type="submit" size="sm" disabled={updateVendor.isPending}>
                          {updateVendor.isPending ? "Saving..." : "Save changes"}
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No vendor profile found.
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {activeSection === "payments" && vendor && status === "approved" && (
              <div className="space-y-8">
                <p className="text-sm text-muted-foreground">
                  Shoppers pay you directly into these accounts, which show on your product pages and on their orders.
                  When a shopper sends their payment details, check your
                  statement, then confirm it so the order is marked paid, or reject it with a reason.
                </p>
                <PaymentsAdmin source={SELLER_PAYMENTS} />
                <SellerPaymentAccounts />
              </div>
            )}

            {activeSection === "products" && (
              <div className="space-y-4">
                {vendor && status === "approved" ? (
                  <VendorProductsPanel filters={{ vendor: vendor.id }} />
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle>Your products</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm text-muted-foreground">
                      <p>
                        Your account must be approved before you can manage products.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </Layout>
  );
}

