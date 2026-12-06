import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { Link } from "react-router-dom";
import PageHeader from "../../../components/shared/page-header";
import EmptyState from "../../../components/shared/empty-state";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import Pagination from "../../../components/shared/pagination";
import Input from "../../../components/ui/input";
import Select from "../../../components/ui/select";
import Badge from "../../../components/ui/badge";
import { formatMmk, formatUtcDateTime } from "../../../utils/format";
import { useReturnsQuery } from "../returns.queries";
import { getReturnsFilterErrors } from "../returns.filters";
import type { ReturnsListParams } from "../returns.types";

export default function ReturnsPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [method, setMethod] =
    useState<ReturnsListParams["refundMethod"]>("ALL");
  const [staffInput, setStaffInput] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);
  const processedBy = staffInput.trim();
  const errors = getReturnsFilterErrors(processedBy, from, to);
  const validFilters = !errors.staff && !errors.fromDate && !errors.toDate;
  const query = useReturnsQuery(
    {
      search,
      refundMethod: method,
      processedBy: processedBy || undefined,
      from: from || undefined,
      to: to || undefined,
      page,
      limit: 10,
    },
    validFilters,
  );
  const filtered = Boolean(
    search || processedBy || from || to || method !== "ALL",
  );
  let content;
  if (validFilters) {
    if (query.isPending) {
      content = <LoadingState message="Loading returns..." />;
    } else if (query.isError) {
      const denied =
        isAxiosError(query.error) && query.error.response?.status === 403;
      content = denied ? (
        <ErrorState
          title="Permission denied"
          message="You do not have permission to view returns"
        />
      ) : (
        <ErrorState
          title="Unable to load returns"
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      );
    } else {
      content = (
        <>
          {query.data.data.length === 0 ? (
            <EmptyState
              title={filtered ? "No matching returns" : "No returns yet"}
              description={
                filtered
                  ? "Change your search or filters."
                  : "Process a return from the original sale details. Completed returns will appear here."
              }
            />
          ) : (
            <div
              role="region"
              aria-label="Returns history table"
              tabIndex={0}
              className="overflow-x-auto rounded-panel border border-border bg-surface"
            >
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Return number / reason
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Original sale
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Processed by
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Completed at (UTC)
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Goods value
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Refund method
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-right font-semibold"
                    >
                      Money refund
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      Loyalty points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {query.data.data.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-muted/40">
                      <th
                        scope="row"
                        className="max-w-64 px-4 py-3 font-medium wrap-anywhere text-heading"
                      >
                        <Link
                          to={"/returns/" + item.id}
                          className="rounded-control text-primary underline-offset-4 hover:underline"
                        >
                          {item.returnNo}
                        </Link>
                        <p className="mt-1 text-xs font-normal text-muted">
                          {item.reason}
                        </p>
                      </th>
                      <td className="max-w-56 px-4 py-3 wrap-anywhere">
                        <Link
                          to={"/sales/" + item.saleId}
                          className="rounded-control text-primary underline-offset-4 hover:underline"
                        >
                          {item.saleNo}
                        </Link>
                      </td>
                      <td className="max-w-48 px-4 py-3 wrap-anywhere">
                        {item.processedByName}
                        <p className="text-xs text-muted">
                          ID {item.processedBy}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <time dateTime={item.completedAt}>
                          {formatUtcDateTime(item.completedAt)}
                        </time>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                        {formatMmk(item.totalReturnValue)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge>
                          {item.refundMethod === "CASH"
                            ? "Cash"
                            : item.refundMethod === "NONE"
                              ? "No money refund"
                              : "QR"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular-nums">
                        {formatMmk(item.refundAmount)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <p>
                          {item.loyaltyRestorePoints.toLocaleString("en-US")}{" "}
                          restored
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {item.earnedPointsReversed.toLocaleString("en-US")}{" "}
                          reversed
                        </p>
                        {item.unrecoveredPoints > 0 && (
                          <p className="mt-1 text-xs text-warning">
                            {item.unrecoveredPoints.toLocaleString("en-US")}{" "}
                            unrecovered
                          </p>
                        )}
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
            itemLabel="returns"
          />
        </>
      );
    }
  }
  return (
    <>
      <PageHeader title="Returns history" />
      <p className="mb-4 text-sm text-muted">
        To process a new return, open the original sale from{" "}
        <Link to="/sales" className="text-primary underline">
          sales history
        </Link>
        .
      </p>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div>
          <label
            htmlFor="returns-search"
            className="mb-1.5 block text-sm font-medium"
          >
            Return or sale number
          </label>
          <Input
            id="returns-search"
            type="search"
            maxLength={50}
            placeholder="Search return or sale number"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <div>
          <label
            htmlFor="returns-method"
            className="mb-1.5 block text-sm font-medium"
          >
            Refund method
          </label>
          <Select
            id="returns-method"
            value={method}
            onChange={(event) => {
              setMethod(
                event.target.value as ReturnsListParams["refundMethod"],
              );
              setPage(1);
            }}
          >
            <option value="ALL">All refund methods</option>
            <option value="CASH">Cash</option>
            <option value="QR">QR</option>
            <option value="NONE">No money refund</option>
          </Select>
        </div>
        <div>
          <label
            htmlFor="returns-staff"
            className="mb-1.5 block text-sm font-medium"
          >
            Staff ID
          </label>
          <Input
            id="returns-staff"
            inputMode="numeric"
            maxLength={19}
            placeholder="All staff"
            value={staffInput}
            aria-invalid={Boolean(errors.staff)}
            aria-describedby={errors.staff ? "returns-staff-error" : undefined}
            onChange={(event) => {
              setStaffInput(event.target.value);
              setPage(1);
            }}
          />
          {errors.staff && (
            <p
              id="returns-staff-error"
              role="alert"
              className="mt-1 text-xs text-danger"
            >
              {errors.staff}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="returns-from"
            className="mb-1.5 block text-sm font-medium"
          >
            From (UTC date)
          </label>
          <Input
            id="returns-from"
            type="date"
            value={from}
            aria-invalid={Boolean(errors.fromDate)}
            aria-describedby={
              errors.fromDate ? "returns-from-error" : undefined
            }
            onChange={(event) => {
              setFrom(event.target.value);
              setPage(1);
            }}
          />
          {errors.fromDate && (
            <p
              id="returns-from-error"
              role="alert"
              className="mt-1 text-xs text-danger"
            >
              {errors.fromDate}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="returns-to"
            className="mb-1.5 block text-sm font-medium"
          >
            To (UTC date)
          </label>
          <Input
            id="returns-to"
            type="date"
            value={to}
            aria-invalid={Boolean(errors.toDate)}
            aria-describedby={errors.toDate ? "returns-to-error" : undefined}
            onChange={(event) => {
              setTo(event.target.value);
              setPage(1);
            }}
          />
          {errors.toDate && (
            <p
              id="returns-to-error"
              role="alert"
              className="mt-1 text-xs text-danger"
            >
              {errors.toDate}
            </p>
          )}
        </div>
      </div>
      {content}
    </>
  );
}
