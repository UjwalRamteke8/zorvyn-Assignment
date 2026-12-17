import { z } from "zod";

export const loginSchema = z.object({
  firebaseIdToken: z.string().min(1, "Firebase ID token is required"),
});

export const registerAdminSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  role: z.enum(["admin", "analyst", "viewer"]).default("viewer"),
});

export const recordFormSchema = z.object({
  description: z.string().min(1, "Description is required"),
  amount: z.number().positive("Amount must be greater than zero"),
  type: z.enum(["income", "expense", "transfer"]),
  category: z.string().min(1, "Category is required"),
  date: z.string().refine((val) => !isNaN(new Date(val).getTime()), {
    message: "Invalid date format",
  }),
});

export const roleChangeSchema = z.object({
  role: z.enum(["admin", "analyst", "viewer"]),
});