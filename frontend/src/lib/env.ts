import { z } from "zod";

const isMockMode = import.meta.env.VITE_USE_MOCKS === "true";

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .url("VITE_API_BASE_URL must be a valid URL")
    .refine(
      (val) => isMockMode || val.startsWith("https://"),
      `VITE_API_BASE_URL must start with "https://" (got: ${val}). Use mock mode (VITE_USE_MOCKS=true) for http:// in development.`,
    ),
  VITE_MTLS_ENABLED: z.preprocess(
    (val) => {
      if (typeof val === "string") return val === "true";
      return !!val;
    },
    z.boolean(),
  ).default(true),
  VITE_HEALTH_PATH: z.string().default("/health"),
  VITE_USE_MOCKS: z.string().default("false"),
});

const env = envSchema.parse(import.meta.env);

export { env };