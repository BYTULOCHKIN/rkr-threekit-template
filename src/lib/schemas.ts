import { z } from 'zod';

const required = z.string().trim().min(1);
export const environment = z
    .string()
    .trim()
    .regex(/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i)
    .default('preview');
export const envSchema = z.object({
    VITE_TK_ENV: environment,
    VITE_TK_PUBLIC_TOKEN: required,
    VITE_TK_ASSET_ID: required.pipe(z.uuidv4()),
    VITE_TK_ORG_ID: required,
});
export type EnvSchema = z.infer<typeof envSchema>;
