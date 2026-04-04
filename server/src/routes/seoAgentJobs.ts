import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import type GigaChat from 'gigachat'
import { createJob, getJob } from '../seo/jobStore.js'
import { YandexSearchAdapter } from '../seo/searchAdapter.js'
import { runPipeline } from '../seo/pipeline.js'

const createJobSchema = z.object({
  targetUrl: z.string().url(),
  regionCity: z.string().min(1),
  keyword: z.string().min(1),
})

export interface SeoAgentDeps {
  gigachat: GigaChat
  yandexApiKey: string
  yandexFolderId: string
}

export const seoAgentJobsRoutes: FastifyPluginAsync<SeoAgentDeps> = async (app, opts) => {
  app.post('/api/seo-agent/jobs', async (request, reply) => {
    const parsed = createJobSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply
        .code(400)
        .send({ error: 'Некорректное тело запроса', details: parsed.error.flatten() })
    }

    const job = createJob(parsed.data)

    // Запускаем pipeline асинхронно (fire-and-forget)
    const searchAdapter = new YandexSearchAdapter(opts.yandexApiKey, opts.yandexFolderId)
    runPipeline(job.id, { searchAdapter, gigachat: opts.gigachat }).catch((err) => {
      app.log.error({ err, jobId: job.id }, 'Pipeline error')
    })

    return reply.code(201).send({ jobId: job.id })
  })

  app.get<{
    Params: { jobId: string }
  }>('/api/seo-agent/jobs/:jobId', async (request, reply) => {
    const { jobId } = request.params
    const job = getJob(jobId)

    if (!job) {
      return reply.code(404).send({ error: 'Задание не найдено' })
    }

    return reply.send({
      id: job.id,
      status: job.status,
      result: job.result,
      errorMessage: job.errorMessage,
    })
  })
}
