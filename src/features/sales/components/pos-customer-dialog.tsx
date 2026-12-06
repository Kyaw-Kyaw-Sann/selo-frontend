import { useEffect, useState } from "react";
import Dialog from "../../../components/ui/dialog";
import Input from "../../../components/ui/input";
import Badge from "../../../components/ui/badge";
import Pagination from "../../../components/shared/pagination";
import EmptyState from "../../../components/shared/empty-state";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import { useCustomersQuery } from "../../customers/customers.queries";

export default function PosCustomerDialog({
  onSelect,
  onClose,
}: {
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const query = useCustomersQuery({ search, page, limit: 5 });

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(draft.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [draft]);

  return (
    <Dialog title="Select member" onClose={onClose}>
      <label htmlFor="pos-customer-search" className="mb-1.5 block font-medium">
        Search members
      </label>
      <Input
        id="pos-customer-search"
        type="search"
        autoFocus
        maxLength={150}
        placeholder="Name, member number or phone"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <div className="mt-4">
        {query.isPending ? (
          <LoadingState message="Loading members..." />
        ) : query.isError ? (
          <ErrorState
            title="Unable to load members"
            onRetry={() => void query.refetch()}
            isRetrying={query.isFetching}
          />
        ) : (
          <>
            {query.data.data.length === 0 ? (
              <EmptyState title="No matching members" />
            ) : (
              <ul className="divide-y divide-border">
                {query.data.data.map((customer) => (
                  <li key={customer.id}>
                    <button
                      type="button"
                      disabled={!customer.isActive}
                      onClick={() => onSelect(customer.id)}
                      className="w-full rounded-control px-2 py-3 text-left enabled:hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-heading">
                          {customer.name}
                        </span>
                        {!customer.isActive && <Badge>Inactive</Badge>}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {customer.memberNo} · {customer.phone ?? "No phone"}
                      </span>
                      <span className="mt-1 block text-sm tabular-nums">
                        {customer.pointsBalance.toLocaleString("en-US")} points
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Pagination
              pagination={query.data.pagination}
              onPageChange={setPage}
              itemLabel="members"
            />
          </>
        )}
      </div>
    </Dialog>
  );
}
