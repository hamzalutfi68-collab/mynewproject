import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 10;

const email = z.string().trim().toLowerCase().pipe(z.email("اكتب إيميل صحيح.").max(254, "الإيميل طويل كتير."));

export const signupSchema = z.object({
  email,
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `كلمة السر لازم تكون ${MIN_PASSWORD_LENGTH} أحرف أو أكتر.`)
    .max(128, "كلمة السر طويلة كتير."),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "اكتب كلمة السر.").max(128, "كلمة السر طويلة كتير."),
});

export type Credentials = z.infer<typeof signupSchema>;
