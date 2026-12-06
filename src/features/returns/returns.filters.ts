import { z } from "zod";

const staffId = z
  .string()
  .regex(/^[1-9]\d*$/)
  .max(19)
  .refine((value) => value.length < 19 || value <= "9223372036854775807");
const date = z.iso.date();

export function getReturnsFilterErrors(
  processedBy: string,
  from: string,
  to: string,
) {
  const staff =
    processedBy && !staffId.safeParse(processedBy).success
      ? "Enter a valid staff ID"
      : "";
  const fromDate =
    from && !date.safeParse(from).success ? "Enter a valid from date" : "";
  let toDate = to && !date.safeParse(to).success ? "Enter a valid to date" : "";
  if (!fromDate && !toDate && from && to && from > to)
    toDate = "From date must not be after to date";
  return { staff, fromDate, toDate };
}
