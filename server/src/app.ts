import Fastify from 'fastify'
import cors from '@fastify/cors'
import type { Env } from './env.js'
import { createGigaChatClient } from './gigachat/createClient.js'
import { chatRoutes } from './routes/chat.js'
import { seoAgentJobsRoutes } from './routes/seoAgentJobs.js'

export async function buildApp(env: Env) {
  const app = Fastify({ logger: true })
  const gigachat = createGigaChatClient(env)

  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    methods: ['GET', 'POST', 'OPTIONS'],
  })

  app.get('/health', async () => ({ ok: true }))

  await app.register(chatRoutes, { gigachat })
  await app.register(seoAgentJobsRoutes, {
    gigachat,
    yandexApiKey: env.YANDEX_SEARCH_API_KEY,
    yandexFolderId: env.YANDEX_FOLDER_ID,
  })

  return app
}
