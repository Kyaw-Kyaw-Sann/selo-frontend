import { useState } from "react";
import { Link } from "react-router-dom";
import { z } from "zod";
import EmptyState from "../../../components/shared/empty-state";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import Pagination from "../../../components/shared/pagination";
import Badge from "../../../components/ui/badge";
import Input from "../../../components/ui/input";
import Select from "../../../components/ui/select";
import { formatUtcDateTime } from "../../../utils/format";
import {
  useCustomerLoyaltyQuery,
  useLoyaltyTransactionsQuery,
} from "../customers.queries";
import type {
  LoyaltyTransactionsParams,
  LoyaltyTransactionType,
} from "../customers.types";

const dateRangeSchema = z
  .object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine((value) => !value.from || !value.to || value.from <= value.to, {
    message: "From date must not be after to date",
  });

const typeLabels: Record<LoyaltyTransactionType, string> = {
  EARN: "Earned",
  REDEEM: "Redeemed",
  RESTORE: "Restored",
  REVERSE: "Reversed",
};

export default function CustomerLoyalty({
  customerId,
  isActive,
}: {
  customerId: string;
  isActive: boolean;
}) {
  const [type, setType] = useState<LoyaltyTransactionsParams["type"]>("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const dates = dateRangeSchema.safeParse({
    from: from || undefined,
    to: to || undefined,
  });
  const summary = useCustomerLoyaltyQuery(customerId);
  const history = useLoyaltyTransactionsQuery(
    customerId,
    {
      type,
      from: from || undefined,
      to: to || undefined,
      page,
      limit: 10,
    },
    dates.success,
  );
  const hasFilters = type !== "ALL" || Boolean(from || to);

  let historyContent;
  if (dates.success) {
    if (history.isPending) {
      historyContent = (
        <LoadingState message="Loading loyalty transactions..." />
      );
    } else if (history.isError) {
      historyContent = (
        <ErrorState
          title="Unable to load loyalty transactions"
          onRetry={() => void history.refetch()}
          isRetrying={history.isFetching}
        />
      );
    } else {
      historyContent = (
        <>
          {history.data.data.length === 0 ? (
            <EmptyState
              title={
                hasFilters
                  ? "No matching transactions"
                  : "No loyalty transactions yet"
              }
              description={
                hasFilters
                  ? "Change your filters to see more transactions."
                  : "Points earned and redeemed at checkout will appear here."
              }
            />
          ) : (
            <div
              role="region"
              aria-label="Loyalty history table"
              tabIndex={0}
              className="overflow-x-auto rounded-panel border border-border"
            >
              <table className="w-full min-w-[800px] text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Date (UTC)
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Type
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Points change
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Balance after
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Reference
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Staff
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {history.data.data.map((transaction) => (
                    <tr
                      key={transaction.id}
                      className="hover:bg-surface-muted/40"
                    >
                      <th
                        scope="row"
                        className="px-4 py-3 font-normal whitespace-nowrap"
                      >
                        <time dateTime={transaction.createdAt}>
                          {formatUtcDateTime(transaction.createdAt)}
                        </time>
                        <p className="mt-1 text-xs text-muted">
                          Transaction #{transaction.id}
                        </p>
                      </th>
                      <td className="px-4 py-3">
                        <Badge
                          tone={
                            transaction.pointsChange > 0 ? "success" : "neutral"
                          }
                        >
                          {typeLabels[transaction.type]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        {transaction.pointsChange > 0 ? "+" : ""}
                        {transaction.pointsChange.toLocaleString("en-US")}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {transaction.balanceAfter.toLocaleString("en-US")}
                      </td>
                      <td className="max-w-xs px-4 py-3 wrap-anywhere">
                        {transaction.saleReturnId && (
                          <p>
                            Return:{" "}
                            {transaction.returnNo ??
                              "#" + transaction.saleReturnId}
                          </p>
                        )}
                        {transaction.saleId ? (
                          <Link
                            to={"/sales/" + transaction.saleId}
                            className="rounded-control text-primary underline-offset-4 hover:underline"
                          >
                            {transaction.saleNo ??
                              "Sale #" + transaction.saleId}
                          </Link>
                        ) : !transaction.saleReturnId ? (
                          "—"
                        ) : null}
                        {transaction.referenceTransactionId && (
                          <p className="mt-1 text-xs text-muted">
                            Related transaction #
                            {transaction.referenceTransactionId}
                          </p>
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-3 wrap-anywhere">
                        {transaction.performedByName}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination
            pagination={history.data.pagination}
            onPageChange={setPage}
            itemLabel="transactions"
          />
        </>
      );
    }
  }

  return (
    <section
      aria-labelledby="customer-loyalty-heading"
      className="mt-6 rounded-panel border border-border bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="customer-loyalty-heading"
          className="text-lg font-semibold text-heading"
        >
          Loyalty
        </h2>
        <button
          type="button"
          disabled={summary.isFetching || history.isFetching}
          onClick={() => {
            void summary.refetch();
            if (dates.success) void history.refetch();
          }}
          className="min-h-10 rounded-control border border-input-border px-3 py-2 text-sm font-medium hover:bg-surface-muted disabled:opacity-50"
        >
          Refresh loyalty
        </button>
      </div>
      {!isActive && (
        <p className="mt-3 text-sm text-warning">
          This customer is inactive. Loyalty history remains available; new
          checkout activity is disabled.
        </p>
      )}
      <div className="mt-4">
        {summary.isPending ? (
          <LoadingState message="Loading loyalty summary..." />
        ) : summary.isError ? (
          <ErrorState
            title="Unable to load loyalty summary"
            onRetry={() => void summary.refetch()}
            isRetrying={summary.isFetching}
          />
        ) : (
          <>
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              <div>
                <dt className="text-sm text-muted">Points balance</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-heading">
                  {summary.data.pointsBalance.toLocaleString("en-US")}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Earned (all time)</dt>
                <dd className="mt-1 font-medium tabular-nums">
                  {BigInt(summary.data.totals.earnedPoints).toLocaleString(
                    "en-US",
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Redeemed (all time)</dt>
                <dd className="mt-1 font-medium tabular-nums">
                  {BigInt(summary.data.totals.redeemedPoints).toLocaleString(
                    "en-US",
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Restored (all time)</dt>
                <dd className="mt-1 font-medium tabular-nums">
                  {BigInt(summary.data.totals.restoredPoints).toLocaleString(
                    "en-US",
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Reversed (all time)</dt>
                <dd className="mt-1 font-medium tabular-nums">
                  {BigInt(summary.data.totals.reversedPoints).toLocaleString(
                    "en-US",
                  )}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-sm text-muted">
              Earn 1 point per 1,000 MMK payable. Redeem 1 point for 10 MMK,
              with a minimum of 100 points per checkout.
            </p>
          </>
        )}
      </div>

      <h3 className="mt-8 font-semibold text-heading">Transaction history</h3>
      <div className="mt-4 mb-4 grid gap-4 sm:grid-cols-3">
        <div>
          <label
            htmlFor="loyalty-type"
            className="mb-1.5 block text-sm font-medium"
          >
            Type
          </label>
          <Select
            id="loyalty-type"
            value={type}
            onChange={(event) => {
              setType(event.target.value as LoyaltyTransactionsParams["type"]);
              setPage(1);
            }}
          >
            <option value="ALL">All types</option>
            <option value="EARN">Earned</option>
            <option value="REDEEM">Redeemed</option>
            <option value="RESTORE">Restored</option>
            <option value="REVERSE">Reversed</option>
          </Select>
        </div>
        <div>
          <label
            htmlFor="loyalty-from"
            className="mb-1.5 block text-sm font-medium"
          >
            From (UTC)
          </label>
          <Input
            id="loyalty-from"
            type="date"
            value={from}
            aria-invalid={!dates.success}
            aria-describedby={!dates.success ? "loyalty-date-error" : undefined}
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
        </div>
        <div>
          <label
            htmlFor="loyalty-to"
            className="mb-1.5 block text-sm font-medium"
          >
            To (UTC)
          </label>
          <Input
            id="loyalty-to"
            type="date"
            value={to}
            aria-invalid={!dates.success}
            aria-describedby={!dates.success ? "loyalty-date-error" : undefined}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>
      {!dates.success && (
        <p
          id="loyalty-date-error"
          role="alert"
          className="mb-4 text-sm text-danger"
        >
          {dates.error.issues[0]?.message ?? "Enter a valid date range"}
        </p>
      )}
      {historyContent}
    </section>
  );
}
