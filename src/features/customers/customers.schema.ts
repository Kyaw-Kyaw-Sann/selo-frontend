import { z } from "zod";

export const customerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Customer name is required")
    .max(150, "Name must not exceed 150 characters"),
  phone: z
    .string()
    .trim()
    .max(40, "Phone must not exceed 40 characters")
    .transform((value) => value || null),
  notes: z
    .string()
    .trim()
    .max(5000, "Notes must not exceed 5000 characters")
    .transform((value) => value || null),
});

export type CustomerFormValues = z.input<typeof customerSchema>;
export type CustomerFormInput = z.output<typeof customerSchema>;
