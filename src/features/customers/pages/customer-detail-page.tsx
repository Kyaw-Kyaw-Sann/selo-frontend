import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { isAxiosError } from "axios";
import PageHeader from "../../../components/shared/page-header";
import LoadingState from "../../../components/shared/loading-state";
import ErrorState from "../../../components/shared/error-state";
import Badge from "../../../components/ui/badge";
import { formatUtcDateTime } from "../../../utils/format";
import { useCustomerQuery } from "../customers.queries";
import { useSessionQuery } from "../../auth/auth.queries";
import Button from "../../../components/ui/button";
import CustomerFormDialog from "../components/customer-form-dialog";
import CustomerStatusDialog from "../components/customer-status-dialog";
import CustomerLoyalty from "../components/customer-loyalty";

export default function CustomerDetailPage() {
  const [editing, setEditing] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const { data: user } = useSessionQuery();
  const { id = "" } = useParams();
  const validId =
    /^[1-9]\d*$/.test(id) &&
    (id.length < 19 || (id.length === 19 && id <= "9223372036854775807"));
  const query = useCustomerQuery(validId ? id : "");
  let content;

  if (!validId) {
    content = (
      <ErrorState
        title="Invalid customer ID"
        message="Open a customer from the customers list"
      />
    );
  } else if (query.isPending) {
    content = <LoadingState message="Loading customer..." />;
  } else if (query.isError) {
    const status = isAxiosError(query.error)
      ? query.error.response?.status
      : undefined;
    if (status === 404) {
      content = (
        <ErrorState
          title="Customer not found"
          message="This customer is no longer available"
        />
      );
    } else if (status === 403) {
      content = (
        <ErrorState
          title="Permission denied"
          message="You do not have permission to view this customer"
        />
      );
    } else {
      content = (
        <ErrorState
          title="Unable to load customer"
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      );
    }
  } else {
    const customer = query.data;
    content = (
      <section
        aria-labelledby="customer-name"
        className="rounded-panel border border-border bg-surface p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h2
            id="customer-name"
            className="text-lg font-semibold wrap-anywhere text-heading"
          >
            {customer.name}
          </h2>
          <Badge tone={customer.isActive ? "success" : "neutral"}>
            {customer.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">Member number</dt>
            <dd className="mt-1 font-medium wrap-anywhere">
              {customer.memberNo}
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Phone</dt>
            <dd className="mt-1 tabular-nums">{customer.phone ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Registered at (UTC)</dt>
            <dd className="mt-1">
              <time dateTime={customer.createdAt}>
                {formatUtcDateTime(customer.createdAt)}
              </time>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-muted">Updated at (UTC)</dt>
            <dd className="mt-1">
              <time dateTime={customer.updatedAt}>
                {formatUtcDateTime(customer.updatedAt)}
              </time>
            </dd>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <dt className="text-sm text-muted">Notes</dt>
            <dd className="mt-1 whitespace-pre-wrap wrap-anywhere">
              {customer.notes ?? "—"}
            </dd>
          </div>
        </dl>
      </section>
    );
  }

  return (
    <>
      <Link
        to="/customers"
        className="mb-4 inline-flex items-center gap-1.5 rounded-control text-sm font-medium text-muted hover:text-heading"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to customers
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader title="Customer profile" />
        {query.isSuccess && validId && (
          <div className="flex gap-2">
            <Button onClick={() => setEditing(true)}>Edit customer</Button>
            {user?.role === "OWNER" && (
              <button
                type="button"
                onClick={() => setChangingStatus(true)}
                className="min-h-10 rounded-control border border-input-border px-4 py-2 text-sm font-medium hover:bg-surface-muted"
              >
                {query.data.isActive ? "Deactivate" : "Activate"}
              </button>
            )}
          </div>
        )}
      </div>
      {content}
      {query.isSuccess && validId && (
        <CustomerLoyalty
          key={id}
          customerId={id}
          isActive={query.data.isActive}
        />
      )}
      {editing && query.isSuccess && validId && (
        <CustomerFormDialog
          key={id}
          customer={query.data}
          onClose={() => setEditing(false)}
        />
      )}
      {changingStatus &&
        query.isSuccess &&
        validId &&
        user?.role === "OWNER" && (
          <CustomerStatusDialog
            customer={query.data}
            onClose={() => setChangingStatus(false)}
          />
        )}
    </>
  );
}
