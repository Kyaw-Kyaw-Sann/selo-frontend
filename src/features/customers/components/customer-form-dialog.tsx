import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import Dialog from "../../../components/ui/dialog";
import Input from "../../../components/ui/input";
import Button from "../../../components/ui/button";
import type { ApiError } from "../../../types/api";
import type { CustomerDetail } from "../customers.types";
import { customerSchema } from "../customers.schema";
import type {
  CustomerFormInput,
  CustomerFormValues,
} from "../customers.schema";
import { useSaveCustomerMutation } from "../customers.queries";

type CustomerFormDialogProps = {
  customer?: CustomerDetail;
  onClose: () => void;
  onSaved?: (customer: CustomerDetail) => void;
};

export default function CustomerFormDialog({
  customer,
  onClose,
  onSaved,
}: CustomerFormDialogProps) {
  const [originalCustomer] = useState(customer);
  const saveMutation = useSaveCustomerMutation(originalCustomer);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<CustomerFormValues, unknown, CustomerFormInput>({
    resolver: zodResolver(customerSchema),
    defaultValues: {
      name: originalCustomer?.name ?? "",
      phone: originalCustomer?.phone ?? "",
      notes: originalCustomer?.notes ?? "",
    },
  });
  const pending = isSubmitting || saveMutation.isPending;

  const handleClose = () => {
    if (
      !pending &&
      (!isDirty || window.confirm("Discard unsaved customer changes?"))
    )
      onClose();
  };

  const onSubmit = async (input: CustomerFormInput) => {
    clearErrors();
    if (
      originalCustomer &&
      input.name === originalCustomer.name &&
      input.phone === originalCustomer.phone &&
      input.notes === originalCustomer.notes
    ) {
      onClose();
      return;
    }

    try {
      const saved = await saveMutation.mutateAsync(input);
      toast.success(
        originalCustomer
          ? "Customer updated successfully"
          : "Customer created successfully",
      );
      onSaved?.(saved);
      onClose();
    } catch (error) {
      if (isAxiosError<ApiError>(error)) {
        if (error.response?.status === 401) return;
        if (error.response?.data?.code === "CUSTOMER_PHONE_EXISTS") {
          setError(
            "phone",
            { message: "Phone already exists" },
            { shouldFocus: true },
          );
          return;
        }
        setError("root", {
          message: !error.response
            ? "Unable to connect. Check your connection and try again"
            : error.response.status === 403
              ? "You do not have permission to save customers"
              : error.response.data?.message ||
                "Unable to save customer. Please try again",
        });
      } else {
        setError("root", {
          message: "Unable to save customer. Please try again",
        });
      }
    }
  };

  return (
    <Dialog
      title={originalCustomer ? "Edit customer" : "Add customer"}
      onClose={handleClose}
      closeDisabled={pending}
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        aria-busy={pending}
        className="space-y-4"
      >
        <div>
          <label
            htmlFor="customer-name-input"
            className="mb-1.5 block font-medium text-heading"
          >
            Name
          </label>
          <Input
            id="customer-name-input"
            autoFocus
            maxLength={150}
            readOnly={pending}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "customer-name-error" : undefined}
            {...register("name")}
          />
          {errors.name && (
            <p
              id="customer-name-error"
              role="alert"
              className="mt-1 text-sm text-danger"
            >
              {errors.name.message}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="customer-phone-input"
            className="mb-1.5 block font-medium text-heading"
          >
            Phone (optional)
          </label>
          <Input
            id="customer-phone-input"
            type="tel"
            maxLength={40}
            readOnly={pending}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "customer-phone-error" : undefined}
            {...register("phone")}
          />
          {errors.phone && (
            <p
              id="customer-phone-error"
              role="alert"
              className="mt-1 text-sm text-danger"
            >
              {errors.phone.message}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="customer-notes-input"
            className="mb-1.5 block font-medium text-heading"
          >
            Notes (optional)
          </label>
          <textarea
            id="customer-notes-input"
            rows={3}
            maxLength={5000}
            readOnly={pending}
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={errors.notes ? "customer-notes-error" : undefined}
            className="block w-full resize-y rounded-control border border-input-border bg-surface px-3 py-2 text-sm text-heading aria-invalid:border-danger"
            {...register("notes")}
          />
          {errors.notes && (
            <p
              id="customer-notes-error"
              role="alert"
              className="mt-1 text-sm text-danger"
            >
              {errors.notes.message}
            </p>
          )}
        </div>
        {errors.root && (
          <p
            role="alert"
            className="rounded-control bg-danger-soft p-3 text-sm text-danger"
          >
            {errors.root.message}
          </p>
        )}
        <div className="flex justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            disabled={pending}
            onClick={handleClose}
            className="min-h-10 rounded-control border border-input-border px-4 py-2 text-sm font-medium hover:bg-surface-muted disabled:opacity-50"
          >
            Cancel
          </button>
          <Button
            type="submit"
            disabled={pending || Boolean(originalCustomer && !isDirty)}
          >
            {pending
              ? "Saving..."
              : originalCustomer
                ? "Save changes"
                : "Register customer"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
