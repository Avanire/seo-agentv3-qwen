import { Agent } from 'node:https'
import GigaChat from 'gigachat'
import type { Env } from '../env.js'

/**
 * Для подключения к GigaChat без цепочки до доверенного корня Минцифры
 * в документации SDK допускается rejectUnauthorized: false.
 * В проде по возможности настройте корректный CA / mTLS по гайду Сбера.
 */
export function createGigaChatClient(env: Env): GigaChat {
  const httpsAgent = new Agent({ rejectUnauthorized: false })

  return new GigaChat({
    credentials: env.GIGACHAT_CREDENTIALS,
    scope: env.GIGACHAT_SCOPE,
    model: env.GIGACHAT_MODEL,
    httpsAgent,
    timeout: 600,
  })
}
