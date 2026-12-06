import { isAxiosError } from "axios";
import { toast } from "sonner";
import ConfirmDialog from "../../../components/shared/confirm-dialog";
import type { ApiError } from "../../../types/api";
import { useUpdateCustomerStatusMutation } from "../customers.queries";
import type { Customer } from "../customers.types";

type CustomerStatusDialogProps = {
  customer: Customer;
  onClose: () => void;
};

export default function CustomerStatusDialog({
  customer,
  onClose,
}: CustomerStatusDialogProps) {
  const statusMutation = useUpdateCustomerStatusMutation();
  const action = customer.isActive ? "Deactivate" : "Activate";

  const handleConfirm = async () => {
    try {
      await statusMutation.mutateAsync({
        id: customer.id,
        isActive: !customer.isActive,
      });
      toast.success("Customer status updated successfully");
      onClose();
    } catch {
      // Failure မှာ dialog ဆက်ဖွင့်ထားပြီး mutation error ကို inline ပြသည်။
    }
  };

  let errorMessage: string | undefined;
  if (statusMutation.isError) {
    const error = statusMutation.error;
    if (isAxiosError<ApiError>(error)) {
      errorMessage = !error.response
        ? "Unable to connect. Check your connection and try again"
        : error.response.status === 403
          ? "You do not have permission to change customer status"
          : error.response.data?.message ||
            "Unable to change customer status. Please try again";
    } else {
      errorMessage = "Unable to change customer status. Please try again";
    }
  }

  return (
    <ConfirmDialog
      title={`${action} customer`}
      description={
        customer.isActive
          ? `Deactivate “${customer.name}”? Existing records will be kept.`
          : `Activate “${customer.name}” again?`
      }
      confirmLabel={action}
      destructive={customer.isActive}
      pending={statusMutation.isPending}
      error={errorMessage}
      onConfirm={() => void handleConfirm()}
      onClose={onClose}
    />
  );
}
