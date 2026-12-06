import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search } from "lucide-react";
import { isAxiosError } from "axios";
import PageHeader from "../../../components/shared/page-header";
import LoadingState from "../../../components/shared/loading-state";
import ErrorState from "../../../components/shared/error-state";
import EmptyState from "../../../components/shared/empty-state";
import Pagination from "../../../components/shared/pagination";
import Input from "../../../components/ui/input";
import Badge from "../../../components/ui/badge";
import Button from "../../../components/ui/button";
import CustomerFormDialog from "../components/customer-form-dialog";
import { useCustomersQuery } from "../customers.queries";

export default function CustomersPage() {
  const navigate = useNavigate();
  const [createOpen, setCreateOpen] = useState(false);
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

  const query = useCustomersQuery({ search, page, limit: 10 });
  let content;

  if (query.isPending) {
    content = <LoadingState message="Loading customers..." />;
  } else if (query.isError) {
    const denied =
      isAxiosError(query.error) && query.error.response?.status === 403;
    content = denied ? (
      <ErrorState
        title="Permission denied"
        message="You do not have permission to view customers"
      />
    ) : (
      <ErrorState
        title="Unable to load customers"
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  } else {
    const { data: customers, pagination } = query.data;
    content = (
      <>
        {customers.length === 0 ? (
          <EmptyState
            title={search ? "No matching customers" : "No customers found"}
            description={
              search
                ? "Try another name, member number or phone"
                : "There are no customers to display on this page"
            }
          />
        ) : (
          <div
            role="region"
            aria-label="Customers table"
            tabIndex={0}
            className="overflow-x-auto rounded-panel border border-border bg-surface"
          >
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-border bg-surface-muted text-xs whitespace-nowrap text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Customer
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Member number
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Phone
                  </th>
                  <th
                    scope="col"
                    className="px-4 py-3 text-right font-semibold"
                  >
                    Points
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((customer) => (
                  <tr key={customer.id} className="hover:bg-surface-muted/40">
                    <th
                      scope="row"
                      className="px-4 py-3 font-semibold wrap-anywhere text-heading"
                    >
                      <Link
                        to={`/customers/${customer.id}`}
                        className="rounded-control underline-offset-4 hover:text-primary hover:underline"
                      >
                        {customer.name}
                      </Link>
                    </th>
                    <td className="px-4 py-3">{customer.memberNo}</td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                      {customer.phone ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {customer.pointsBalance.toLocaleString("en-US")}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={customer.isActive ? "success" : "neutral"}>
                        {customer.isActive ? "Active" : "Inactive"}
                      </Badge>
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
          itemLabel="customers"
        />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="Customers" />
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} aria-hidden="true" />
          Add customer
        </Button>
      </div>
      <div className="mb-6 max-w-lg">
        <label
          htmlFor="customers-search"
          className="mb-1.5 block font-medium text-heading"
        >
          Search customers
        </label>
        <div className="relative">
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
          />
          <Input
            id="customers-search"
            type="search"
            maxLength={150}
            className="pl-9"
            placeholder="Name, member number or phone"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
      </div>
      {content}
      {createOpen && (
        <CustomerFormDialog
          onClose={() => setCreateOpen(false)}
          onSaved={(customer) => navigate("/customers/" + customer.id)}
        />
      )}
    </>
  );
}
