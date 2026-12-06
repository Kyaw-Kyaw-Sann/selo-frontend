import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Banknote, QrCode } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Dialog from "../../../components/ui/dialog";
import Button from "../../../components/ui/button";
import Input from "../../../components/ui/input";
import { sessionQueryKey } from "../../auth/auth.queries";
import {
  formatPosTotal,
  getPosTotal,
  toPosMinorUnits,
  type PosCartLine,
} from "../pos-cart";
import {
  getCashError,
  getLoyaltyPreview,
  getSaleFailure,
  readPendingSale,
} from "../pos-checkout";
import { useCreateSaleMutation } from "../sales.queries";
import type { CreateSaleInput, SalePaymentMethod } from "../sales.types";
import { useCustomerQuery } from "../../customers/customers.queries";
import PosCustomerDialog from "./pos-customer-dialog";

type Attempt = {
  input: CreateSaleInput;
  estimate: bigint | null;
  uncertain: boolean;
};

export default function PosCheckout({
  lines,
  staffId,
}: {
  lines: PosCartLine[];
  staffId: string;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mutation = useCreateSaleMutation();
  const storageKey = `selo.pending-sale.${staffId}`;
  const [attempt, setAttempt] = useState<Attempt | null>(() => {
    const input = readPendingSale(storageKey);
    return input ? { input, estimate: null, uncertain: true } : null;
  });
  const [customerId, setCustomerId] = useState("");
  const [memberOpen, setMemberOpen] = useState(false);
  const [redeemInput, setRedeemInput] = useState("");
  const customerQuery = useCustomerQuery(customerId);
  const [method, setMethod] = useState<SalePaymentMethod>("CASH");
  const [cash, setCash] = useState("");
  const [reference, setReference] = useState("");
  const [confirmedLines, setConfirmedLines] = useState<PosCartLine[] | null>(
    null,
  );
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const subtotal = getPosTotal(lines);
  const loyalty = getLoyaltyPreview(
    subtotal,
    customerId ? (customerQuery.data ?? null) : null,
    redeemInput,
  );
  const total = loyalty.totalPayable;
  const cashError = getCashError(cash.trim(), total);

  const review = () => {
    if (lines.length === 0 || attempt) return;
    if (
      customerId &&
      (customerQuery.isPending || customerQuery.isError || !customerQuery.data)
    ) {
      setError("Load the member profile before checkout");
      return;
    }
    if (loyalty.error) {
      setError(loyalty.error);
      return;
    }
    if (total > 0n && method === "CASH" && cashError) {
      setError(cashError);
      return;
    }
    if (total > 0n && method === "QR" && confirmedLines !== lines) {
      setError("Confirm that you received the QR payment.");
      return;
    }
    if (!globalThis.crypto?.randomUUID) {
      setError("Open Selo over HTTPS or localhost to complete a sale.");
      return;
    }

    setError("");
    setAttempt({
      input: {
        idempotencyKey: crypto.randomUUID(),
        customerId: customerId || null,
        loyaltyRedeemedPoints: loyalty.redeemedPoints,
        items: lines.map(({ productUnitId, quantity }) => ({
          productUnitId,
          quantity,
        })),
        payment:
          total === 0n
            ? null
            : method === "CASH"
              ? { method: "CASH", tenderedAmount: cash.trim() }
              : {
                  method: "QR",
                  manuallyConfirmed: true,
                  referenceNo: reference.trim() || null,
                },
      },
      estimate: total,
      uncertain: false,
    });
  };

  const clearSavedAttempt = () => {
    try {
      if (
        readPendingSale(storageKey)?.idempotencyKey ===
        attempt?.input.idempotencyKey
      ) {
        sessionStorage.removeItem(storageKey);
      }
    } catch {
      // Original key ကျန်နေရင်လည်း backend က receipt ကိုပဲ replay ပြန်ပေးသည်။
    }
  };

  const confirm = async () => {
    if (!attempt || inFlight.current) return;
    try {
      // Request မပို့ခင် payload တစ်ခုလုံး သိမ်းထားလို့ reload နောက် key/body မပြောင်းဘဲ retry လုပ်နိုင်သည်။
      sessionStorage.setItem(storageKey, JSON.stringify(attempt.input));
    } catch {
      setError("Allow browser session storage before completing this sale.");
      return;
    }
    inFlight.current = true;
    setError("");
    try {
      const result = await mutation.mutateAsync(attempt.input);
      clearSavedAttempt();
      void queryClient.invalidateQueries({ queryKey: ["sales"] });
      void queryClient.invalidateQueries({ queryKey: ["inventory"] });
      void queryClient.invalidateQueries({ queryKey: ["products"] });
      void queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success(result.message);
      navigate(`/sales/${result.data.id}`, { replace: true });
    } catch (failure) {
      const result = getSaleFailure(failure);
      if (result.conflict || (result.rejected && !attempt.uncertain)) {
        clearSavedAttempt();
        setAttempt(null);
        setConfirmedLines(null);
        if (!result.signedOut) {
          void queryClient.invalidateQueries({ queryKey: ["products"] });
          void queryClient.invalidateQueries({ queryKey: ["customers"] });
        }
      } else {
        setAttempt({ ...attempt, uncertain: true });
      }
      setError(result.message);
      if (result.signedOut) {
        await queryClient.cancelQueries({ queryKey: sessionQueryKey });
        queryClient.setQueryData(sessionQueryKey, null);
      }
    } finally {
      inFlight.current = false;
    }
  };

  if (!attempt && lines.length === 0 && !error) return null;

  return (
    <>
      {lines.length > 0 && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            review();
          }}
          className="space-y-4 border-t border-border p-4 sm:px-5"
        >
          <div className="rounded-control border border-border p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-heading">
                  {customerId
                    ? (customerQuery.data?.name ?? "Loading member...")
                    : "Walk-in customer"}
                </p>
                {customerId && customerQuery.data && (
                  <p className="mt-1 text-xs text-muted">
                    {customerQuery.data.memberNo} ?{" "}
                    {customerQuery.data.pointsBalance.toLocaleString("en-US")}{" "}
                    points available
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMemberOpen(true)}
                className="rounded-control px-2 py-1 text-sm font-medium text-primary underline"
              >
                {customerId ? "Change member" : "Select member"}
              </button>
            </div>
            {customerId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerId("");
                    setRedeemInput("");
                    setConfirmedLines(null);
                    setError("");
                  }}
                  className="mt-2 rounded-control text-sm text-muted underline"
                >
                  Use walk-in
                </button>
                {customerQuery.isError && (
                  <p role="alert" className="mt-2 text-sm text-danger">
                    Unable to load member{" "}
                    <button
                      type="button"
                      onClick={() => void customerQuery.refetch()}
                      disabled={customerQuery.isFetching}
                      className="underline"
                    >
                      Retry
                    </button>
                  </p>
                )}
                {customerQuery.data && (
                  <div className="mt-3">
                    <label
                      htmlFor="pos-redeem"
                      className="mb-1.5 block font-medium"
                    >
                      Redeem points
                    </label>
                    <Input
                      id="pos-redeem"
                      inputMode="numeric"
                      maxLength={10}
                      value={redeemInput}
                      aria-describedby="pos-redeem-hint"
                      aria-invalid={Boolean(loyalty.error)}
                      onChange={(event) => {
                        setRedeemInput(event.target.value);
                        setConfirmedLines(null);
                        setError("");
                      }}
                    />
                    <p id="pos-redeem-hint" className="mt-1 text-xs text-muted">
                      1 point = 10 MMK ? Redeem at least 100 points
                    </p>
                    {loyalty.error && (
                      <p role="alert" className="mt-1 text-sm text-danger">
                        {loyalty.error}
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <dl
            aria-live="polite"
            className="space-y-2 rounded-control bg-primary-soft p-3"
          >
            <div className="flex justify-between gap-3">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatPosTotal(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Redeemed value</dt>
              <dd className="tabular-nums">
                {formatPosTotal(loyalty.redeemedValue)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 font-semibold text-heading">
              <dt>Estimated payable</dt>
              <dd className="tabular-nums">{formatPosTotal(total)}</dd>
            </div>
            {customerId && !loyalty.error && (
              <div className="flex justify-between gap-3 text-sm">
                <dt>Estimated points earned</dt>
                <dd className="tabular-nums">
                  {loyalty.earnedPoints.toString()}
                </dd>
              </div>
            )}
          </dl>
          {total > 0n && (
            <>
              <fieldset className="grid grid-cols-2 gap-2">
                <legend className="mb-2 font-semibold text-heading">
                  Payment method
                </legend>
                {(["CASH", "QR"] as const).map((option) => {
                  const Icon = option === "CASH" ? Banknote : QrCode;
                  return (
                    <label
                      key={option}
                      className={`flex min-h-11 items-center gap-2 rounded-control border px-3 font-medium ${method === option ? "border-primary bg-primary-soft text-primary" : "border-input-border"}`}
                    >
                      <input
                        type="radio"
                        name="pos-payment"
                        checked={method === option}
                        onChange={() => {
                          setMethod(option);
                          setConfirmedLines(null);
                          setError("");
                        }}
                        className="accent-primary"
                      />
                      <Icon size={17} aria-hidden="true" />
                      {option === "CASH" ? "Cash" : "QR"}
                    </label>
                  );
                })}
              </fieldset>
              {method === "CASH" ? (
                <div>
                  <label
                    htmlFor="pos-cash"
                    className="mb-1.5 block font-medium"
                  >
                    Cash tendered (MMK)
                  </label>
                  <Input
                    id="pos-cash"
                    inputMode="decimal"
                    maxLength={19}
                    value={cash}
                    onChange={(event) => {
                      setCash(event.target.value);
                      setError("");
                    }}
                  />
                  {cash.trim() && !cashError && (
                    <p className="mt-2 text-sm text-muted">
                      Estimated change{" "}
                      <strong className="tabular-nums text-heading">
                        {formatPosTotal(toPosMinorUnits(cash.trim()) - total)}
                      </strong>
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="pos-qr-ref"
                      className="mb-1.5 block font-medium"
                    >
                      Reference number (optional)
                    </label>
                    <Input
                      id="pos-qr-ref"
                      maxLength={100}
                      value={reference}
                      onChange={(event) => setReference(event.target.value)}
                    />
                  </div>
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={confirmedLines === lines}
                      onChange={(event) => {
                        setConfirmedLines(event.target.checked ? lines : null);
                        setError("");
                      }}
                      className="mt-0.5 size-4 accent-primary"
                    />
                    I verified that the QR payment was received.
                  </label>
                </div>
              )}
            </>
          )}
          {total === 0n && (
            <p className="text-sm text-muted">
              Payment is covered by loyalty points
            </p>
          )}
          {!attempt && error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <Button
            type="submit"
            className="w-full"
            disabled={
              Boolean(loyalty.error) ||
              Boolean(
                customerId &&
                (customerQuery.isPending || customerQuery.isError),
              )
            }
          >
            Review sale
          </Button>
        </form>
      )}
      {memberOpen && !attempt && (
        <PosCustomerDialog
          onClose={() => setMemberOpen(false)}
          onSelect={(id) => {
            setCustomerId(id);
            setRedeemInput("");
            setConfirmedLines(null);
            setError("");
            setMemberOpen(false);
          }}
        />
      )}
      {!attempt && lines.length === 0 && error && (
        <p role="alert" className="p-4 text-sm text-danger">
          {error}
        </p>
      )}
      {attempt && (
        <Dialog
          title={attempt.uncertain ? "Resume checkout" : "Confirm sale"}
          closeDisabled={attempt.uncertain || mutation.isPending}
          onClose={() => {
            if (!inFlight.current && !attempt.uncertain) {
              setError("");
              setAttempt(null);
            }
          }}
        >
          <div className="space-y-4" aria-busy={mutation.isPending}>
            <p className="font-medium">
              {!attempt.input.payment
                ? "Loyalty points"
                : attempt.input.payment.method === "CASH"
                  ? "Cash"
                  : "QR"}{" "}
              · {attempt.input.items.length}{" "}
              {attempt.input.items.length === 1 ? "cart line" : "cart lines"}
            </p>
            {attempt.input.customerId && (
              <p className="text-sm text-muted">
                Member ID {attempt.input.customerId} ? Redeeming{" "}
                {attempt.input.loyaltyRedeemedPoints ?? 0} points
              </p>
            )}
            {attempt.estimate !== null && (
              <p>
                Estimated total{" "}
                <strong className="tabular-nums text-heading">
                  {formatPosTotal(attempt.estimate)}
                </strong>
              </p>
            )}
            {attempt.input.payment?.method === "CASH" && (
              <p>
                Cash tendered{" "}
                <strong className="tabular-nums text-heading">
                  {formatPosTotal(
                    toPosMinorUnits(attempt.input.payment.tenderedAmount),
                  )}
                </strong>
              </p>
            )}
            {attempt.uncertain ? (
              <p
                role="status"
                className="rounded-control bg-warning-soft p-3 text-sm text-warning"
              >
                The sale is unconfirmed. Retry to check or complete this
                checkout with the same payment details.
              </p>
            ) : (
              <p className="text-sm text-muted">
                The server checks current prices and stock. The receipt shows
                the final amount.
              </p>
            )}
            {error && (
              <p
                role="alert"
                className="rounded-control bg-danger-soft p-3 text-sm text-danger"
              >
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              {!attempt.uncertain && (
                <button
                  type="button"
                  autoFocus
                  disabled={mutation.isPending}
                  onClick={() => {
                    if (!inFlight.current) {
                      setError("");
                      setAttempt(null);
                    }
                  }}
                  className="min-h-10 rounded-control border border-input-border px-3 text-sm font-medium hover:bg-surface-muted"
                >
                  Back to cart
                </button>
              )}
              <Button
                disabled={mutation.isPending}
                onClick={() => void confirm()}
              >
                {mutation.isPending
                  ? "Completing…"
                  : attempt.uncertain
                    ? "Retry checkout"
                    : "Complete sale"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
