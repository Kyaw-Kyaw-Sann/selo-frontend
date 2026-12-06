import Badge from "../../../components/ui/badge";
import { useState } from "react";
import { isAxiosError } from "axios";
import { z } from "zod";
import PageHeader from "../../../components/shared/page-header";
import LoadingState from "../../../components/shared/loading-state";
import ErrorState from "../../../components/shared/error-state";
import EmptyState from "../../../components/shared/empty-state";
import Input from "../../../components/ui/input";
import Button from "../../../components/ui/button";
import { formatMmk } from "../../../utils/format";
import { useCashierReportQuery } from "../reports.queries";
import ReportNavigation from "../components/report-navigation";

const reportDate = z.iso
  .date()
  .refine(
    (value) => value >= "1000-01-01",
    "Choose a date on or after 1000-01-01",
  );

const periodSchema = z
  .object({
    from: reportDate,
    to: reportDate,
  })
  .refine((period) => period.from <= period.to, {
    message: "From date must not be after to date",
  });

const moneyColumns = [
  { key: "salesValue", label: "Sales value" },
  { key: "loyaltyRedeemedValue", label: "Loyalty redeemed" },
  { key: "amountPayable", label: "Amount payable" },
  { key: "returnedGoodsValue", label: "Returned goods" },
  { key: "refundedAmount", label: "Money refunded" },
  { key: "netMoney", label: "Net money" },
] as const;

function initialPeriod() {
  const to = new Date();
  const from = new Date(to);

  // Today အပါအဝင် နောက်ဆုံး ၇ ရက်၊ UTC calendar dates သုံးထားသည်။
  from.setUTCDate(from.getUTCDate() - 6);

  return {
    from: from.toISOString().slice(0, 10),
    to: to.toISOString().slice(0, 10),
  };
}

function formatReportMoney(value: string) {
  // -0.50 လို negative amount တွေမှာ sign မပျောက်စေရန်။
  return value.startsWith("-")
    ? "-" + formatMmk(value.slice(1))
    : formatMmk(value);
}

export default function CashierReportPage() {
  const [period, setPeriod] = useState(initialPeriod);
  const validation = periodSchema.safeParse(period);

  const query = useCashierReportQuery(period, validation.success);

  let content;

  if (validation.success) {
    if (query.isPending) {
      content = <LoadingState message="Loading cashier report..." />;
    } else if (query.isError) {
      const denied =
        isAxiosError(query.error) && query.error.response?.status === 403;

      content = denied ? (
        <ErrorState
          title="Permission denied"
          message="Cashier reports are available to the Owner only"
        />
      ) : (
        <ErrorState
          title="Unable to load cashier report"
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      );
    } else {
      const report = query.data;

      content = (
        <div className="space-y-6">
          <section
            aria-labelledby="sales-report-summary"
            className="rounded-panel border border-border bg-surface p-4 sm:p-6"
          >
            <h2
              id="sales-report-summary"
              className="font-semibold text-heading"
            >
              Period summary
            </h2>

            <p className="mt-1 text-sm text-muted">
              {report.from} to {report.to} · UTC
            </p>

            <dl className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <dt className="text-sm text-muted">Completed sales</dt>
                <dd className="mt-1 font-semibold tabular-nums">
                  {report.summary.saleCount.toLocaleString("en-US")}
                </dd>
              </div>

              <div>
                <dt className="text-sm text-muted">Return transactions</dt>
                <dd className="mt-1 font-semibold tabular-nums">
                  {report.summary.returnCount.toLocaleString("en-US")}
                </dd>
              </div>

              {moneyColumns.map((column) => (
                <div key={column.key}>
                  <dt className="text-sm text-muted">{column.label}</dt>
                  <dd className="mt-1 font-semibold tabular-nums">
                    {formatReportMoney(report.summary[column.key])}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="daily-sales-heading">
            <h2
              id="daily-sales-heading"
              className="mb-3 font-semibold text-heading"
            >
              By selling cashier
            </h2>

            {report.cashiers.length === 0 ? (
              <EmptyState
                title="No activity in this period"
                description="Choose another date range to view sales and returns."
              />
            ) : (
              <div
                role="region"
                aria-label="Daily cashier report table"
                tabIndex={0}
                className="overflow-x-auto rounded-panel border border-border bg-surface"
              >
                <table className="w-full min-w-[1300px] text-left text-sm">
                  <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        Cashier
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Sales
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Returns
                      </th>

                      {moneyColumns.map((column) => (
                        <th
                          key={column.key}
                          scope="col"
                          className="px-4 py-3 text-right"
                        >
                          {column.label}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {report.cashiers.map((day) => (
                      <tr key={day.cashierId}>
                        <th
                          scope="row"
                          className="px-4 py-3 font-medium whitespace-nowrap"
                        >
                          {day.name}
                          <span className="mt-1 block text-xs font-normal text-muted">
                            ID {day.cashierId} / {day.role}
                          </span>
                          {!day.isActive && (
                            <Badge className="mt-1">Inactive</Badge>
                          )}
                        </th>

                        <td className="px-4 py-3 text-right tabular-nums">
                          {day.saleCount.toLocaleString("en-US")}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums">
                          {day.returnCount.toLocaleString("en-US")}
                        </td>

                        {moneyColumns.map((column) => (
                          <td
                            key={column.key}
                            className="px-4 py-3 text-right whitespace-nowrap tabular-nums"
                          >
                            {formatReportMoney(day[column.key])}
                          </td>
                        ))}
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
  }

  return (
    <>
      <PageHeader
        title="Cashier report"
        description="Sales by the original selling cashier, including Owner sales. Refunds follow the original sale cashier and their own completed date. Ordered by net money."
      />

      <ReportNavigation />

      <div className="mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label
            htmlFor="report-from"
            className="mb-1.5 block text-sm font-medium"
          >
            From (UTC date)
          </label>
          <Input
            id="report-from"
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            value={period.from}
            aria-invalid={!validation.success}
            aria-describedby={
              !validation.success ? "report-date-error" : undefined
            }
            onChange={(event) =>
              setPeriod({ ...period, from: event.target.value })
            }
          />
        </div>

        <div>
          <label
            htmlFor="report-to"
            className="mb-1.5 block text-sm font-medium"
          >
            To (UTC date)
          </label>
          <Input
            id="report-to"
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            value={period.to}
            aria-invalid={!validation.success}
            aria-describedby={
              !validation.success ? "report-date-error" : undefined
            }
            onChange={(event) =>
              setPeriod({ ...period, to: event.target.value })
            }
          />
        </div>

        <Button
          disabled={!validation.success || query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? "Loading..." : "Refresh report"}
        </Button>
      </div>

      {!validation.success && (
        <p
          id="report-date-error"
          role="alert"
          className="mb-4 text-sm text-danger"
        >
          {validation.error.issues[0]?.message}
        </p>
      )}

      {content}
    </>
  );
}
