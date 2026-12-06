import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isAxiosError } from "axios";
import PageHeader from "../../../components/shared/page-header";
import LoadingState from "../../../components/shared/loading-state";
import ErrorState from "../../../components/shared/error-state";
import EmptyState from "../../../components/shared/empty-state";
import Pagination from "../../../components/shared/pagination";
import Input from "../../../components/ui/input";
import Select from "../../../components/ui/select";
import Button from "../../../components/ui/button";
import Badge from "../../../components/ui/badge";
import ReportNavigation from "../components/report-navigation";
import { useInventoryReportQuery } from "../reports.queries";
import type { InventoryReportParams } from "../reports.types";

export default function InventoryReportPage() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [productStatus, setProductStatus] =
    useState<InventoryReportParams["productStatus"]>("ACTIVE");
  const [stockStatus, setStockStatus] =
    useState<InventoryReportParams["stockStatus"]>("ALL");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(input.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [input]);
  const query = useInventoryReportQuery(
    { search, productStatus, stockStatus, page, limit: 10 },
    true,
  );
  let content;
  if (query.isPending)
    content = <LoadingState message="Loading inventory report..." />;
  else if (query.isError) {
    const denied =
      isAxiosError(query.error) && query.error.response?.status === 403;
    content = denied ? (
      <ErrorState
        title="Permission denied"
        message="Inventory reports are available to the Owner only"
      />
    ) : (
      <ErrorState
        title="Unable to load inventory report"
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  } else {
    const { summary, products, pagination } = query.data;
    content = (
      <>
        <dl className="mb-6 grid gap-5 rounded-panel border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total products", value: summary.totalProducts },
            { label: "In stock", value: summary.inStock },
            { label: "Low stock", value: summary.lowStock },
            { label: "Out of stock", value: summary.outOfStock },
          ].map((item) => (
            <div key={item.label}>
              <dt className="text-sm text-muted">{item.label}</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {item.value.toLocaleString("en-US")}
              </dd>
            </div>
          ))}
        </dl>
        {products.length === 0 ? (
          <EmptyState
            title="No matching inventory"
            description="Change the search or filters."
          />
        ) : (
          <div
            role="region"
            aria-label="Inventory report table"
            tabIndex={0}
            className="overflow-x-auto rounded-panel border border-border bg-surface"
          >
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-border bg-surface-muted text-xs text-muted">
                <tr>
                  {[
                    "Product",
                    "Base unit",
                    "Current stock",
                    "Minimum stock",
                    "Stock status",
                    "Product status",
                  ].map((label) => (
                    <th key={label} scope="col" className="px-4 py-3">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((item) => (
                  <tr key={item.productId}>
                    <th
                      scope="row"
                      className="max-w-64 px-4 py-3 font-medium wrap-anywhere"
                    >
                      <Link
                        to={"/products/" + item.productId}
                        className="text-primary hover:underline"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-1 text-xs font-normal text-muted">
                        {item.sku}
                      </p>
                    </th>
                    <td className="px-4 py-3">{item.baseUnitName}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {item.stockQuantity.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {item.minStockLevel.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          item.stockStatus === "OUT_OF_STOCK"
                            ? "danger"
                            : item.stockStatus === "LOW_STOCK"
                              ? "warning"
                              : "success"
                        }
                      >
                        {item.stockStatus === "OUT_OF_STOCK"
                          ? "Out of stock"
                          : item.stockStatus === "LOW_STOCK"
                            ? "Low stock"
                            : "In stock"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge>{item.isActive ? "Active" : "Inactive"}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          itemLabel="products"
        />
      </>
    );
  }
  return (
    <>
      <PageHeader
        title="Inventory report"
        description="Current stock in base units. Out-of-stock products appear first, followed by low stock."
      />
      <ReportNavigation />
      <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="inventory-report-search"
            className="mb-1.5 block text-sm font-medium"
          >
            Product name or SKU
          </label>
          <Input
            id="inventory-report-search"
            type="search"
            maxLength={200}
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="inventory-report-product"
            className="mb-1.5 block text-sm font-medium"
          >
            Product status
          </label>
          <Select
            id="inventory-report-product"
            value={productStatus}
            onChange={(event) => {
              setProductStatus(
                event.target.value as InventoryReportParams["productStatus"],
              );
              setPage(1);
            }}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ALL">All products</option>
          </Select>
        </div>
        <div>
          <label
            htmlFor="inventory-report-stock"
            className="mb-1.5 block text-sm font-medium"
          >
            Stock status
          </label>
          <Select
            id="inventory-report-stock"
            value={stockStatus}
            onChange={(event) => {
              setStockStatus(
                event.target.value as InventoryReportParams["stockStatus"],
              );
              setPage(1);
            }}
          >
            <option value="ALL">All stock statuses</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
            <option value="LOW_STOCK">Low stock</option>
            <option value="IN_STOCK">In stock</option>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? "Loading..." : "Refresh report"}
          </Button>
        </div>
      </div>
      <p className="mb-5 text-sm text-muted">
        Summary counts follow the search and product status, before the
        stock-status filter. Low stock means a positive quantity at or below the
        minimum. Quantities for different base units are not added together.
      </p>
      {content}
    </>
  );
}
