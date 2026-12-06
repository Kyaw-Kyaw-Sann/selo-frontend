import { Link } from "react-router-dom";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import EmptyState from "../../../components/shared/empty-state";
import Badge from "../../../components/ui/badge";
import { formatMmk, formatUtcDateTime } from "../../../utils/format";
import { useSessionQuery } from "../../auth/auth.queries";
import { useDashboardQuery } from "../dashboard.queries";

// Preserve the sign even when refunds produce a value such as -0.50.
function money(value: string) {
  return value.startsWith("-")
    ? "-" + formatMmk(value.slice(1))
    : formatMmk(value);
}

const panel = "min-w-0 rounded-panel border border-border bg-surface";
const textLink =
  "text-sm font-medium text-primary hover:underline underline-offset-4";
const cell = "px-4 py-3 text-left";

export default function DashboardPage() {
  const { data: user } = useSessionQuery();
  const overview = useDashboardQuery(user);
  const data = overview.data;
  const owner = data?.scope === "STORE" && user?.role === "OWNER" ? data : null;

  const metrics = data
    ? [
        {
          label: "Amount payable",
          value: money(data.summary.amountPayable),
          note: "After loyalty redemption",
        },
        {
          label: "Transactions",
          value: data.summary.saleCount.toLocaleString("en-US"),
          note: "Completed sales today",
        },
        {
          label: "Money refunds",
          value: money(data.summary.refundedAmount),
          note:
            data.summary.returnCount.toLocaleString("en-US") +
            " returns processed today",
        },
        {
          label: "Net money",
          value: money(data.summary.netMoney),
          note: "Amount payable minus money refunds",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-heading">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            {data
              ? (data.scope === "STORE"
                  ? "Store sales today"
                  : "My sales today") +
                " / " +
                data.date +
                " (UTC)"
              : "Today at a glance"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void overview.refetch()}
            disabled={overview.isFetching}
            className="min-h-10 rounded-control border border-border bg-surface px-4 text-sm font-medium text-heading hover:bg-surface-muted disabled:opacity-50"
          >
            {overview.isFetching ? "Refreshing..." : "Refresh"}
          </button>
          <Link
            to="/pos"
            className="inline-flex min-h-10 items-center rounded-control bg-primary px-4 text-sm font-medium text-on-primary hover:opacity-90"
          >
            New sale
          </Link>
        </div>
      </header>

      {overview.isPending && <LoadingState message="Loading dashboard..." />}
      {overview.isError && (
        <ErrorState
          title="Unable to load dashboard"
          message={
            data
              ? "Refresh failed. The previous overview is still shown."
              : "Please try again."
          }
          onRetry={() => void overview.refetch()}
          isRetrying={overview.isFetching}
        />
      )}

      {data && (
        <div className="space-y-6" aria-busy={overview.isFetching}>
          <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className={panel + " p-4 sm:p-5"}>
                <dt className="text-sm text-muted">{metric.label}</dt>
                <dd className="mt-2 break-words text-xl font-semibold tabular-nums text-heading sm:text-2xl">
                  {metric.value}
                </dd>
                <dd className="mt-2 text-xs leading-5 text-muted">
                  {metric.note}
                </dd>
              </div>
            ))}
          </dl>

          <div className={owner ? "grid items-start gap-6 xl:grid-cols-2" : ""}>
            <section className={panel} aria-labelledby="recent-sales-title">
              <div className="flex items-center justify-between gap-3 border-b border-border p-4 sm:px-5">
                <div>
                  <h2
                    id="recent-sales-title"
                    className="font-semibold text-heading"
                  >
                    Recent sales
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    Latest 5 sales today / times in UTC
                  </p>
                </div>
                <Link to="/sales" className={textLink}>
                  View sales
                </Link>
              </div>
              {data.recentSales.length === 0 ? (
                <EmptyState
                  title="No sales today"
                  description="Completed sales will appear here."
                />
              ) : (
                <div
                  className="overflow-x-auto"
                  role="region"
                  aria-label="Recent sales"
                  tabIndex={0}
                >
                  <table className="w-full whitespace-nowrap text-sm">
                    <thead className="bg-surface-muted text-xs text-muted">
                      <tr>
                        <th scope="col" className={cell}>
                          Sale
                        </th>
                        <th scope="col" className={cell}>
                          Payment
                        </th>
                        <th scope="col" className="px-4 py-3 text-right">
                          Payable
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.recentSales.map((sale) => (
                        <tr key={sale.id}>
                          <td className={cell}>
                            <Link to={"/sales/" + sale.id} className={textLink}>
                              {sale.saleNo}
                            </Link>
                            <p className="mt-1 text-xs text-muted">
                              {formatUtcDateTime(sale.completedAt)}
                            </p>
                            {owner && (
                              <p className="mt-1 text-xs text-muted">
                                {sale.cashierName}
                              </p>
                            )}
                          </td>
                          <td className={cell}>
                            {sale.paymentMethod === "CASH"
                              ? "Cash"
                              : sale.paymentMethod === "QR"
                                ? "QR"
                                : "Loyalty only"}
                          </td>
                          <td className="px-4 py-3 text-right font-medium tabular-nums text-heading">
                            {money(sale.totalPayable)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {owner && (
              <section className={panel} aria-labelledby="stock-alerts-title">
                <div className="flex items-center justify-between gap-3 border-b border-border p-4 sm:px-5">
                  <div>
                    <h2
                      id="stock-alerts-title"
                      className="font-semibold text-heading"
                    >
                      Stock needs attention
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Up to 5 active products / base-unit quantities
                    </p>
                  </div>
                  <Link to="/inventory" className={textLink}>
                    View inventory
                  </Link>
                </div>
                {owner.stockAlerts.length === 0 ? (
                  <EmptyState
                    title="No stock alerts"
                    description="Active products are above their minimum stock levels."
                  />
                ) : (
                  <div
                    className="overflow-x-auto"
                    role="region"
                    aria-label="Stock alerts"
                    tabIndex={0}
                  >
                    <table className="w-full text-sm">
                      <thead className="bg-surface-muted text-xs text-muted">
                        <tr>
                          <th scope="col" className={cell}>
                            Product
                          </th>
                          <th scope="col" className="px-4 py-3 text-right">
                            Stock / Minimum
                          </th>
                          <th scope="col" className={cell}>
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {owner.stockAlerts.map((product) => (
                          <tr key={product.productId}>
                            <td className={cell}>
                              <Link
                                to={"/products/" + product.productId}
                                className={textLink}
                              >
                                {product.productName}
                              </Link>
                              <p className="mt-1 text-xs text-muted">
                                {product.sku}
                              </p>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                              {product.stockQuantity.toLocaleString("en-US")} /{" "}
                              {product.minStockLevel.toLocaleString("en-US")}
                              <p className="mt-1 text-xs text-muted">
                                {product.baseUnitName}
                              </p>
                            </td>
                            <td className={cell}>
                              <Badge
                                tone={
                                  product.stockStatus === "OUT_OF_STOCK"
                                    ? "danger"
                                    : "warning"
                                }
                              >
                                {product.stockStatus === "OUT_OF_STOCK"
                                  ? "Out of stock"
                                  : "Low stock"}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}
          </div>

          {owner && (
            <section
              className={panel + " p-4 sm:p-5"}
              aria-labelledby="store-overview-title"
            >
              <h2
                id="store-overview-title"
                className="font-semibold text-heading"
              >
                Store overview
              </h2>
              <p className="mt-1 text-xs text-muted">
                Current active products and all registered customers
              </p>
              <dl className="mt-5 grid grid-cols-2 gap-5 sm:grid-cols-3 xl:grid-cols-5">
                {[
                  ["Active products", owner.stock.totalProducts],
                  ["In stock", owner.stock.inStock],
                  ["Low stock", owner.stock.lowStock],
                  ["Out of stock", owner.stock.outOfStock],
                  ["Customers", owner.totalCustomers],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-sm text-muted">{label}</dt>
                    <dd className="mt-1 text-xl font-semibold tabular-nums text-heading">
                      {typeof value === "number"
                        ? value.toLocaleString("en-US")
                        : value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
