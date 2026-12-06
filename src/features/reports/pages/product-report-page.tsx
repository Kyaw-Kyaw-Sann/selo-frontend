import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import { z } from "zod";
import PageHeader from "../../../components/shared/page-header";
import LoadingState from "../../../components/shared/loading-state";
import ErrorState from "../../../components/shared/error-state";
import EmptyState from "../../../components/shared/empty-state";
import Pagination from "../../../components/shared/pagination";
import Input from "../../../components/ui/input";
import Button from "../../../components/ui/button";
import Badge from "../../../components/ui/badge";
import { formatMmk } from "../../../utils/format";
import { useProductReportQuery } from "../reports.queries";
import ReportNavigation from "../components/report-navigation";

const date = z.iso
  .date()
  .refine(
    (value) => value >= "1000-01-01",
    "Choose a date on or after 1000-01-01",
  );
const periodSchema = z
  .object({ from: date, to: date })
  .refine((value) => value.from <= value.to, {
    message: "From date must not be after to date",
  });
function initialPeriod() {
  const to = new Date();
  const from = new Date(to);
  from.setUTCDate(from.getUTCDate() - 6);
  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}
function money(value: string) {
  return value.startsWith("-")
    ? "-" + formatMmk(value.slice(1))
    : formatMmk(value);
}

export default function ProductReportPage() {
  const [period, setPeriod] = useState(initialPeriod);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);
  const validation = periodSchema.safeParse(period);
  const query = useProductReportQuery(
    { ...period, search, page, limit: 10 },
    validation.success,
  );
  let content;
  if (validation.success) {
    if (query.isPending) {
      content = <LoadingState message="Loading product report..." />;
    } else if (query.isError) {
      const denied =
        isAxiosError(query.error) && query.error.response?.status === 403;
      content = denied ? (
        <ErrorState
          title="Permission denied"
          message="Product reports are available to the Owner only"
        />
      ) : (
        <ErrorState
          title="Unable to load product report"
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      );
    } else {
      content = (
        <>
          {query.data.data.length === 0 ? (
            <EmptyState
              title={
                search
                  ? "No matching product activity"
                  : "No product activity in this period"
              }
              description="Change your search or date range."
            />
          ) : (
            <div
              role="region"
              aria-label="Best-selling products table"
              tabIndex={0}
              className="overflow-x-auto rounded-panel border border-border bg-surface"
            >
              <table className="w-full min-w-[1200px] text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Rank
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Product
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Base unit
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Sold quantity
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Returned quantity
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Net quantity
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Sales value
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Returned goods
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Net goods value
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {query.data.data.map((item, index) => (
                    <tr
                      key={item.productId}
                      className="hover:bg-surface-muted/40"
                    >
                      <td className="px-4 py-3 tabular-nums">
                        {(query.data.pagination.page - 1) *
                          query.data.pagination.limit +
                          index +
                          1}
                      </td>
                      <th
                        scope="row"
                        className="max-w-64 px-4 py-3 font-medium wrap-anywhere text-heading"
                      >
                        <Link
                          to={"/products/" + item.productId}
                          className="rounded-control text-primary underline-offset-4 hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-1 text-xs font-normal text-muted">
                          {item.sku}
                        </p>
                        {!item.isActive && (
                          <Badge className="mt-1">Inactive</Badge>
                        )}
                      </th>
                      <td className="px-4 py-3">
                        {item.baseUnitName}
                        <p className="text-xs text-muted">
                          {item.baseUnitCode}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {BigInt(item.soldBaseQuantity).toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {BigInt(item.returnedBaseQuantity).toLocaleString(
                          "en-US",
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {BigInt(item.netBaseQuantity).toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        {money(item.salesValue)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        {money(item.returnedGoodsValue)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                        {money(item.netGoodsValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            pagination={query.data.pagination}
            onPageChange={setPage}
            itemLabel="products"
          />
        </>
      );
    }
  }
  return (
    <>
      <PageHeader
        title="Product report"
        description="Best-selling products ranked by net base quantity: sold less returned."
      />
      <ReportNavigation />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <label
            htmlFor="product-report-search"
            className="mb-1.5 block text-sm font-medium"
          >
            Product name or SKU
          </label>
          <Input
            id="product-report-search"
            type="search"
            maxLength={200}
            value={searchInput}
            placeholder="Search products"
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="product-report-from"
            className="mb-1.5 block text-sm font-medium"
          >
            From (UTC date)
          </label>
          <Input
            id="product-report-from"
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            value={period.from}
            aria-invalid={!validation.success}
            aria-describedby={
              !validation.success ? "product-report-date-error" : undefined
            }
            onChange={(event) => {
              setPeriod({ ...period, from: event.target.value });
              setPage(1);
            }}
          />
        </div>
        <div>
          <label
            htmlFor="product-report-to"
            className="mb-1.5 block text-sm font-medium"
          >
            To (UTC date)
          </label>
          <Input
            id="product-report-to"
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            value={period.to}
            aria-invalid={!validation.success}
            aria-describedby={
              !validation.success ? "product-report-date-error" : undefined
            }
            onChange={(event) => {
              setPeriod({ ...period, to: event.target.value });
              setPage(1);
            }}
          />
        </div>
        <div className="flex items-end">
          <Button
            disabled={!validation.success || query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? "Loading..." : "Refresh report"}
          </Button>
        </div>
      </div>
      {!validation.success && (
        <p
          id="product-report-date-error"
          role="alert"
          className="mb-4 text-sm text-danger"
        >
          {validation.error.issues[0]?.message}
        </p>
      )}
      <p className="mb-5 text-sm text-muted">
        Quantities use each product's base unit. Values use original goods
        prices before loyalty redemption. Sales and returns use their own
        completed dates; return-only periods can be negative. Product names and
        SKUs reflect the current catalog.
      </p>
      {content}
    </>
  );
}
