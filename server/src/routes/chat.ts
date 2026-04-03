import type { FastifyPluginAsync } from 'fastify'
import { z } from 'zod'
import type GigaChat from 'gigachat'

const chatBodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string().min(1),
      }),
    )
    .min(1),
})

export const chatRoutes: FastifyPluginAsync<{ gigachat: GigaChat }> = async (app, opts) => {
  app.post('/api/chat', async (request, reply) => {
    const parsed = chatBodySchema.safeParse(request.body)
    if (!parsed.success) {
      return reply
        .code(400)
        .send({ error: 'Некорректное тело запроса', details: parsed.error.flatten() })
    }

    try {
      const response = await opts.gigachat.chat({
        messages: parsed.data.messages,
      })
      const content = response.choices[0]?.message?.content ?? ''
      return reply.send({ content })
    } catch (err) {
      request.log.error(err)
      return reply.code(502).send({
        error: 'Ошибка ответа GigaChat',
        message: err instanceof Error ? err.message : 'Неизвестная ошибка',
      })
    }
  })
}
