import { isAxiosError } from "axios";
import { Link } from "react-router-dom";
import EmptyState from "../../../components/shared/empty-state";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import { formatMmk } from "../../../utils/format";
import { useReturnableSaleItemsQuery } from "../sales.queries";

export default function SaleReturnableItems({ saleId }: { saleId: string }) {
  const query = useReturnableSaleItemsQuery(saleId);
  let content;

  if (query.isPending) {
    content = <LoadingState message="Loading returnable items..." />;
  } else if (query.isError) {
    const status = isAxiosError(query.error)
      ? query.error.response?.status
      : undefined;
    if (status === 404) {
      content = (
        <ErrorState
          title="Sale not found"
          message="This sale is no longer available"
        />
      );
    } else if (status === 403) {
      content = (
        <ErrorState
          title="Permission denied"
          message="You do not have permission to view returnable items"
        />
      );
    } else {
      content = (
        <ErrorState
          title="Unable to load returnable items"
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      );
    }
  } else if (query.data.items.length === 0) {
    content = <EmptyState title="No items recorded" />;
  } else {
    const fullyReturned = query.data.items.every(
      (item) => item.returnableQuantity === 0,
    );
    content = (
      <>
        {fullyReturned && (
          <p role="status" className="mb-3 text-sm text-muted">
            All items from this sale have been returned.
          </p>
        )}
        <div
          role="region"
          aria-label="Returnable items table"
          tabIndex={0}
          className="overflow-x-auto rounded-panel border border-border bg-surface"
        >
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Product
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Original selling unit
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Original unit price
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Sold
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Returned
                </th>
                <th scope="col" className="px-4 py-3 text-right font-semibold">
                  Returnable
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {query.data.items.map((item) => (
                <tr key={item.saleItemId}>
                  <th
                    scope="row"
                    className="px-4 py-3 font-medium wrap-anywhere text-heading"
                  >
                    {item.productName}
                  </th>
                  <td className="px-4 py-3">
                    {item.unitName}
                    <p className="mt-1 text-xs text-muted">
                      {item.conversionFactor.toLocaleString("en-US")} base units
                      each
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {formatMmk(item.unitPrice)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {item.soldQuantity.toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    {item.returnedQuantity.toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">
                    {item.returnableQuantity.toLocaleString("en-US")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  return (
    <section aria-labelledby="returnable-items-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="returnable-items-heading"
            className="text-base font-semibold text-heading"
          >
            Returnable items
          </h2>
          <p className="mt-1 text-sm text-muted">
            Quantities use the original selling unit. Returned quantities
            include damaged items.
          </p>
        </div>
        <button
          type="button"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
          className="min-h-10 rounded-control border border-input-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted disabled:opacity-50"
        >
          {query.isFetching ? "Refreshing..." : "Refresh quantities"}
        </button>
      </div>
      {query.isSuccess && (
        <Link
          to={"/sales/" + saleId + "/return"}
          className="mb-4 inline-flex min-h-10 items-center rounded-control bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Process return
        </Link>
      )}
      {content}
    </section>
  );
}
