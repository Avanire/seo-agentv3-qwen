import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { config } from 'dotenv'
import { z } from 'zod'

const serverDir = path.dirname(fileURLToPath(import.meta.url))
config({ path: path.join(serverDir, '..', '.env') })

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  GIGACHAT_CREDENTIALS: z.string().min(1, 'Задайте GIGACHAT_CREDENTIALS в server/.env'),
  GIGACHAT_SCOPE: z
    .enum(['GIGACHAT_API_PERS', 'GIGACHAT_API_B2B', 'GIGACHAT_API_CORP'])
    .default('GIGACHAT_API_PERS'),
  GIGACHAT_MODEL: z.string().default('GigaChat'),
  YANDEX_SEARCH_API_KEY: z.string().default(''),
  YANDEX_FOLDER_ID: z.string().default(''),
})

export type Env = z.infer<typeof envSchema>

export function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    console.error(parsed.error.flatten().fieldErrors)
    throw new Error('Некорректные переменные окружения сервера')
  }
  return parsed.data
}
