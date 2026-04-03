import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import { createJob, getJob } from '../seo/jobStore.js'

const createJobSchema = z.object({
  targetUrl: z.string().url(),
  regionCity: z.string().min(1),
  keyword: z.string().min(1),
})

export const seoAgentJobsRoutes: FastifyPluginAsync = async (app) => {
  app.post('/api/seo-agent/jobs', async (request, reply) => {
    const parsed = createJobSchema.safeParse(request.body)
    if (!parsed.success) {
      return reply
        .code(400)
        .send({ error: 'Некорректное тело запроса', details: parsed.error.flatten() })
    }

    const job = createJob(parsed.data)

    // На этом шаге пайплайн ещё не реализован, job остаётся pending.
    // В следующих задачах добавим воркер, который будет переводить job в running/done.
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

