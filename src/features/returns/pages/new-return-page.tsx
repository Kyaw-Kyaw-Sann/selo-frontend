import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import PageHeader from "../../../components/shared/page-header";
import ErrorState from "../../../components/shared/error-state";
import LoadingState from "../../../components/shared/loading-state";
import Button from "../../../components/ui/button";
import Input from "../../../components/ui/input";
import Dialog from "../../../components/ui/dialog";
import { formatMmk } from "../../../utils/format";
import { sessionQueryKey, useSessionQuery } from "../../auth/auth.queries";
import type { AuthUser } from "../../auth/auth.types";
import {
  useSaleQuery,
  useReturnableSaleItemsQuery,
} from "../../sales/sales.queries";
import { isSaleReferenceId } from "../../sales/sales.filters";
import type { ReturnableSaleItem, SaleDetail } from "../../sales/sales.types";
import { createReturn } from "../returns.api";
import {
  previewReturn,
  readPendingReturn,
  returnFailure,
  returnFormSchema,
  returnMoney,
} from "../returns.form";
import type { ReturnFormValues } from "../returns.form";
import type { CreateReturnInput, ReturnResult } from "../returns.types";

export default function NewReturnPage() {
  const { id = "" } = useParams();
  const { data: user } = useSessionQuery();
  const validId = isSaleReferenceId(id);
  const sale = useSaleQuery(validId ? id : "", user);
  const quantities = useReturnableSaleItemsQuery(validId ? id : "");
  if (!validId) return <ErrorState title="Invalid sale ID" />;
  if (sale.isPending || quantities.isPending || !user)
    return <LoadingState message="Loading original sale..." />;
  if (sale.isError || quantities.isError)
    return (
      <ErrorState
        title="Unable to load sale for return"
        message="Check that the sale exists and try again"
        onRetry={() => {
          void sale.refetch();
          void quantities.refetch();
        }}
        isRetrying={sale.isFetching || quantities.isFetching}
      />
    );
  return (
    <ReturnForm
      key={id + ":" + user.id}
      sale={sale.data}
      items={quantities.data.items}
      user={user}
    />
  );
}

function ReturnForm({
  sale,
  items,
  user,
}: {
  sale: SaleDetail;
  items: ReturnableSaleItem[];
  user: AuthUser;
}) {
  const queryClient = useQueryClient();
  const storageKey = "selo.pending-return." + user.id + "." + sale.id;
  const [attempt, setAttempt] = useState<{
    input: CreateReturnInput;
    uncertain: boolean;
  } | null>(() => {
    const input = readPendingReturn(storageKey);
    return input?.saleId === sale.id ? { input, uncertain: true } : null;
  });
  const [qrConfirmed, setQrConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ReturnResult | null>(null);
  const inFlight = useRef(false);
  const {
    register,
    handleSubmit,
    setError: fieldError,
    formState: { errors },
  } = useForm<ReturnFormValues>({
    resolver: zodResolver(returnFormSchema),
    defaultValues: {
      reason: "",
      reference: "",
      approve: false,
      items: items.map(() => ({ quantity: "0", restock: true })),
    },
  });
  const refresh = () => {
    void queryClient.invalidateQueries({
      queryKey: ["sales", "returnable-items", sale.id],
    });
  };
  const clearSaved = (key: string) => {
    try {
      if (readPendingReturn(storageKey)?.idempotencyKey === key)
        sessionStorage.removeItem(storageKey);
    } catch {
      /* A retained key safely replays the completed return. */
    }
  };
  const review = (values: ReturnFormValues) => {
    setError("");
    const quantities = values.items.map((item) => Number(item.quantity));
    for (let index = 0; index < items.length; index++) {
      if (quantities[index] > items[index].returnableQuantity) {
        fieldError(
          `items.${index}.quantity` as const,
          { message: "Quantity exceeds the remaining sold quantity" },
          { shouldFocus: true },
        );
        return;
      }
    }
    const preview = previewReturn(sale, items, quantities);
    if (preview.error) {
      setError(preview.error);
      return;
    }
    if (!globalThis.crypto?.randomUUID) {
      setError("Open Selo over HTTPS or localhost to process a return.");
      return;
    }
    setQrConfirmed(false);
    setAttempt({
      uncertain: false,
      input: {
        idempotencyKey: crypto.randomUUID(),
        saleId: sale.id,
        reason: values.reason,
        expectedRefundAmount: returnMoney(preview.refund),
        qrRefundConfirmed: false,
        refundReferenceNo:
          sale.payment?.method === "QR" ? values.reference || null : null,
        approveInsufficientPoints: user.role === "OWNER" && values.approve,
        items: items.flatMap((item, index) =>
          quantities[index] > 0
            ? [
                {
                  saleItemId: item.saleItemId,
                  quantity: quantities[index],
                  restock: values.items[index].restock,
                  reason: null,
                },
              ]
            : [],
        ),
      },
    });
  };
  const confirm = async () => {
    if (!attempt || inFlight.current) return;
    const needsQr =
      sale.payment?.method === "QR" &&
      attempt.input.expectedRefundAmount !== "0.00";
    if (!attempt.uncertain && needsQr && !qrConfirmed) {
      setError("Manually confirm the QR refund before continuing.");
      return;
    }
    const input = attempt.uncertain
      ? attempt.input
      : { ...attempt.input, qrRefundConfirmed: needsQr && qrConfirmed };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(input));
    } catch {
      setError("Allow browser session storage before processing a return.");
      return;
    }
    inFlight.current = true;
    setPending(true);
    setError("");
    setAttempt({ input, uncertain: true });
    try {
      const response = await createReturn(input);
      clearSaved(input.idempotencyKey);
      setResult(response.data);
      setAttempt(null);
      for (const key of [
        "sales",
        "returns",
        "inventory",
        "products",
        "customers",
      ])
        void queryClient.invalidateQueries({ queryKey: [key] });
      toast.success(response.message);
    } catch (failure) {
      const outcome = returnFailure(failure);
      if (outcome.rejected && !attempt.uncertain) {
        clearSaved(input.idempotencyKey);
        setAttempt(null);
        refresh();
      }
      setError(outcome.message);
      if (outcome.signedOut) {
        await queryClient.cancelQueries({ queryKey: sessionQueryKey });
        queryClient.setQueryData(sessionQueryKey, null);
      }
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };
  if (result)
    return (
      <>
        <PageHeader title="Return completed" />
        <section className="rounded-panel border border-border bg-surface p-5">
          <h2 className="font-semibold wrap-anywhere">{result.returnNo}</h2>
          <dl className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Returned goods value</dt>
              <dd>{formatMmk(result.totalReturnValue)}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">
                Money refund ({result.refundMethod})
              </dt>
              <dd className="font-semibold">
                {formatMmk(result.refundAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Points restored</dt>
              <dd>{result.loyaltyRestorePoints}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">Earned points reversed</dt>
              <dd>{result.earnedPointsReversed}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted">
                Unrecovered points (Owner approved)
              </dt>
              <dd>{result.unrecoveredPoints}</dd>
            </div>
          </dl>
          <Link
            to={"/returns/" + result.id}
            className="mt-6 mr-5 inline-block text-primary underline"
          >
            View return details
          </Link>
          <Link
            to={"/sales/" + sale.id}
            className="mt-6 inline-block text-primary underline"
          >
            Back to sale details
          </Link>
        </section>
      </>
    );
  const hasReturnable = items.some((item) => item.returnableQuantity > 0);
  return (
    <>
      <Link
        to={"/sales/" + sale.id}
        className="mb-4 inline-block text-sm text-primary underline"
      >
        Back to sale details
      </Link>
      <PageHeader title="New return" />
      <p className="mb-4 wrap-anywhere text-muted">
        Original sale: {sale.saleNo}. Refund method:{" "}
        {sale.payment?.method ?? "Loyalty only"}.
      </p>
      {!hasReturnable && (
        <p role="status" className="mb-4 text-sm text-muted">
          No returnable quantity remains for this sale.
        </p>
      )}
      <form noValidate onSubmit={handleSubmit(review)} className="space-y-5">
        <fieldset
          disabled={pending || Boolean(attempt)}
          className="space-y-5 disabled:opacity-70"
        >
          <div className="overflow-x-auto rounded-panel border border-border bg-surface">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-surface-muted text-muted">
                <tr>
                  <th scope="col" className="p-3">
                    Product / unit
                  </th>
                  <th scope="col" className="p-3 text-right">
                    Returnable
                  </th>
                  <th scope="col" className="p-3">
                    Return quantity
                  </th>
                  <th scope="col" className="p-3">
                    Resellable
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item, index) => (
                  <tr key={item.saleItemId}>
                    <th scope="row" className="p-3 font-medium">
                      {item.productName}
                      <span className="mt-1 block font-normal text-muted">
                        {item.unitName} / {formatMmk(item.unitPrice)}
                      </span>
                    </th>
                    <td className="p-3 text-right tabular-nums">
                      {item.returnableQuantity}
                    </td>
                    <td className="w-40 p-3">
                      <Input
                        aria-label={
                          "Return quantity for " +
                          item.productName +
                          " in " +
                          item.unitName
                        }
                        inputMode="numeric"
                        maxLength={10}
                        readOnly={item.returnableQuantity === 0}
                        aria-invalid={Boolean(errors.items?.[index]?.quantity)}
                        {...register(`items.${index}.quantity` as const)}
                      />
                      {errors.items?.[index]?.quantity && (
                        <p role="alert" className="mt-1 text-danger">
                          {errors.items[index]?.quantity?.message}
                        </p>
                      )}
                    </td>
                    <td className="p-3">
                      <label className="inline-flex min-h-10 items-center gap-2">
                        <input
                          type="checkbox"
                          {...register(`items.${index}.restock` as const)}
                        />
                        Restock
                      </label>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted">
            Enter quantities in the original selling unit. Uncheck Restock for
            damaged or non-resellable items.
          </p>
          <div>
            <label htmlFor="return-reason" className="mb-1 block font-medium">
              Return reason
            </label>
            <textarea
              id="return-reason"
              maxLength={255}
              rows={3}
              className="w-full rounded-control border border-input-border bg-surface p-3"
              aria-invalid={Boolean(errors.reason)}
              {...register("reason")}
            />
            {errors.reason && (
              <p role="alert" className="text-sm text-danger">
                {errors.reason.message}
              </p>
            )}
          </div>
          {sale.payment?.method === "QR" && (
            <div>
              <label
                htmlFor="return-reference"
                className="mb-1 block font-medium"
              >
                QR refund reference (optional)
              </label>
              <Input
                id="return-reference"
                maxLength={100}
                {...register("reference")}
              />
              {errors.reference && (
                <p role="alert" className="text-sm text-danger">
                  {errors.reference.message}
                </p>
              )}
            </div>
          )}
          {user.role === "OWNER" && (
            <label className="flex min-h-10 items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                {...register("approve")}
              />
              <span>
                Approve an insufficient-points exception if needed. Any
                unrecovered points will be recorded under my Owner account.
              </span>
            </label>
          )}
          <Button type="submit" disabled={!hasReturnable}>
            Review return
          </Button>
        </fieldset>
        {error && !attempt && (
          <p
            role="alert"
            className="rounded-control bg-danger-soft p-3 text-sm text-danger"
          >
            {error}
          </p>
        )}
      </form>
      {attempt && (
        <Dialog
          title={attempt.uncertain ? "Confirm return result" : "Review return"}
          closeDisabled={pending || attempt.uncertain}
          onClose={() => {
            if (!pending && !attempt.uncertain) {
              setAttempt(null);
              setError("");
            }
          }}
        >
          <div className="space-y-4">
            <p className="text-sm">
              Money refund:{" "}
              <strong>{formatMmk(attempt.input.expectedRefundAmount)}</strong> (
              {attempt.input.expectedRefundAmount === "0.00"
                ? "NONE"
                : (sale.payment?.method ?? "NONE")}
              ). The server also calculates points restoration and reversal.
            </p>
            <ul className="space-y-2 text-sm">
              {attempt.input.items.map((item) => (
                <li key={item.saleItemId}>
                  {items.find(
                    (original) => original.saleItemId === item.saleItemId,
                  )?.productName ?? "Item #" + item.saleItemId}
                  : {item.quantity}{" "}
                  {
                    items.find(
                      (original) => original.saleItemId === item.saleItemId,
                    )?.unitName
                  }{" "}
                  ({item.restock ? "restock" : "damaged / no restock"})
                </li>
              ))}
            </ul>
            {attempt.uncertain ? (
              <p role="status" className="text-sm text-warning">
                The result may already be recorded. Retry this same request to
                retrieve it. Do not transfer the refund again.
              </p>
            ) : sale.payment?.method === "QR" &&
              attempt.input.expectedRefundAmount !== "0.00" ? (
              <label className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={qrConfirmed}
                  onChange={(event) => setQrConfirmed(event.target.checked)}
                />
                <span>
                  I manually confirmed the QR refund of{" "}
                  {formatMmk(attempt.input.expectedRefundAmount)}.
                </span>
              </label>
            ) : (
              <p className="text-sm text-muted">
                Confirm the return and the refund amount shown above.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
            <Button onClick={() => void confirm()} disabled={pending}>
              {pending
                ? "Processing..."
                : attempt.uncertain
                  ? "Retry same return"
                  : "Confirm return"}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
