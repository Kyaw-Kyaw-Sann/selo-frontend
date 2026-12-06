import { isAxiosError } from "axios";
import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import EmptyState from "../../../components/shared/empty-state";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import PageHeader from "../../../components/shared/page-header";
import Badge from "../../../components/ui/badge";
import { formatMmk, formatUtcDateTime } from "../../../utils/format";
import { useReturnQuery } from "../returns.queries";

export default function ReturnDetailPage() {
  const { id = "" } = useParams();
  const validId =
    /^[1-9]\d{0,18}$/.test(id) &&
    (id.length < 19 || id <= "9223372036854775807");
  const query = useReturnQuery(validId ? id : "");
  let content;
  if (!validId) {
    content = (
      <ErrorState
        title="Invalid return ID"
        message="Open a return from the returns history"
      />
    );
  } else if (query.isPending) {
    content = <LoadingState message="Loading return details..." />;
  } else if (query.isError) {
    const status = isAxiosError(query.error)
      ? query.error.response?.status
      : undefined;
    if (status === 404)
      content = (
        <ErrorState
          title="Return not found"
          message="This return is no longer available"
        />
      );
    else if (status === 403)
      content = (
        <ErrorState
          title="Permission denied"
          message="You do not have permission to view this return"
        />
      );
    else
      content = (
        <ErrorState
          title="Unable to load return"
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      );
  } else {
    const detail = query.data;
    content = (
      <div className="space-y-6">
        <section
          aria-labelledby="return-number"
          className="rounded-panel border border-border bg-surface p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-center gap-3">
            <h2
              id="return-number"
              className="text-lg font-semibold wrap-anywhere text-heading"
            >
              {detail.returnNo}
            </h2>
            {detail.approvedBy && <Badge tone="warning">Owner exception</Badge>}
          </div>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Original sale</dt>
              <dd className="mt-1 wrap-anywhere">
                <Link
                  to={"/sales/" + detail.saleId}
                  className="rounded-control font-medium text-primary underline-offset-4 hover:underline"
                >
                  {detail.saleNo}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Processed by</dt>
              <dd className="mt-1 font-medium wrap-anywhere">
                {detail.processedByName}
                <span className="mt-1 block text-xs font-normal text-muted">
                  ID {detail.processedBy}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Completed at (UTC)</dt>
              <dd className="mt-1">
                <time dateTime={detail.completedAt}>
                  {formatUtcDateTime(detail.completedAt)}
                </time>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Exception approved by</dt>
              <dd className="mt-1 wrap-anywhere">
                {detail.approvedBy ? (
                  <>
                    {detail.approvedByName ?? "Owner"}
                    <span className="mt-1 block text-xs text-muted">
                      ID {detail.approvedBy}
                    </span>
                  </>
                ) : (
                  "Not required"
                )}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-sm text-muted">Return reason</dt>
              <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">
                {detail.reason}
              </dd>
            </div>
          </dl>
        </section>
        <section
          aria-labelledby="return-refund-heading"
          className="rounded-panel border border-border bg-surface p-4 sm:p-6"
        >
          <h2 id="return-refund-heading" className="font-semibold text-heading">
            Refund and loyalty
          </h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Returned goods value</dt>
              <dd className="mt-1 font-medium tabular-nums">
                {formatMmk(detail.totalReturnValue)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Refund method</dt>
              <dd className="mt-1">
                <Badge>
                  {detail.refundMethod === "CASH"
                    ? "Cash"
                    : detail.refundMethod === "NONE"
                      ? "No money refund"
                      : "QR"}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Money refunded</dt>
              <dd className="mt-1 font-semibold tabular-nums">
                {formatMmk(detail.refundAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Refund reference</dt>
              <dd className="mt-1 wrap-anywhere">
                {detail.refundReferenceNo ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Points restored</dt>
              <dd className="mt-1 tabular-nums">
                {detail.loyaltyRestorePoints.toLocaleString("en-US")} points
                <span className="mt-1 block text-xs text-muted">
                  {formatMmk(detail.loyaltyRestoreValue)}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Earned points reversed</dt>
              <dd className="mt-1 tabular-nums">
                {detail.earnedPointsReversed.toLocaleString("en-US")} points
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Unrecovered points</dt>
              <dd className="mt-1 tabular-nums">
                {detail.unrecoveredPoints.toLocaleString("en-US")} points
              </dd>
            </div>
          </dl>
          {detail.unrecoveredPoints > 0 && (
            <p className="mt-5 rounded-control bg-warning-soft p-3 text-sm text-warning">
              The customer's points balance was insufficient for the full
              reversal. The Owner approved the recorded unrecovered points.
            </p>
          )}
        </section>
        <section aria-labelledby="returned-items-heading">
          <h2
            id="returned-items-heading"
            className="mb-3 font-semibold text-heading"
          >
            Returned items
          </h2>
          {detail.items.length === 0 ? (
            <EmptyState title="No returned items recorded" />
          ) : (
            <div
              role="region"
              aria-label="Returned items table"
              tabIndex={0}
              className="overflow-x-auto rounded-panel border border-border bg-surface"
            >
              <table className="w-full min-w-[1000px] text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Product
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Original selling unit
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Quantity
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Base quantity
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Original unit price
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Return value
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Restock
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Item reason
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {detail.items.map((item) => (
                    <tr key={item.id}>
                      <th
                        scope="row"
                        className="max-w-64 px-4 py-3 font-medium wrap-anywhere text-heading"
                      >
                        {item.productName}
                      </th>
                      <td className="px-4 py-3">
                        {item.unitName}
                        <span className="mt-1 block text-xs text-muted">
                          {item.conversionFactor.toLocaleString("en-US")} base
                          units each
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {item.quantity.toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {item.baseQuantity.toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        {formatMmk(item.unitPrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                        {formatMmk(item.returnValue)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={item.restock ? "success" : "neutral"}>
                          {item.restock ? "Restocked" : "Not restocked"}
                        </Badge>
                      </td>
                      <td className="max-w-64 px-4 py-3 whitespace-pre-wrap wrap-anywhere">
                        {item.reason ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    );
  }
  return (
    <>
      <Link
        to="/returns"
        className="mb-4 inline-flex items-center gap-1.5 rounded-control text-sm font-medium text-muted hover:text-heading"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to returns history
      </Link>
      <PageHeader title="Return details" />
      {content}
    </>
  );
}
