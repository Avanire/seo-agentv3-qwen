import { z } from 'zod'

/** Отдельная рекомендация в чеклисте */
export interface RecommendationItem {
  id: string
  title: string
  priority: 'high' | 'medium' | 'low'
  rationale: string
  change: string
}

export type ParseResult = RecommendationItem[] | { error: string }

/** Zod-схема для валидации ответа GigaChat */
const recommendationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  priority: z.enum(['high', 'medium', 'low']),
  rationale: z.string().min(1),
  change: z.string().min(1),
})

const checklistSchema = z.array(recommendationSchema)

/**
 * Парсит ответ GigaChat в структурированный чеклист.
 * Поддерживает: чистый JSON, JSON в markdown-обёртке ```json ... ```.
 * Возвращает массив рекомендаций или { error }.
 */
export function parseGigaChatChecklist(text: string): ParseResult {
  try {
    // Убираем markdown-обёртку если есть
    let cleaned = text.trim()
    const jsonMatch = cleaned.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/)
    if (jsonMatch) {
      cleaned = jsonMatch[1]!
    }

    const parsed = JSON.parse(cleaned)
    const validated = checklistSchema.parse(parsed)

    return validated.map((item) => ({
      id: item.id || crypto.randomUUID(),
      title: item.title,
      priority: item.priority,
      rationale: item.rationale,
      change: item.change,
    }))
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Неизвестная ошибка парсинга'
    return { error: `Не удалось распарсить ответ как JSON-чеклист: ${message}` }
  }
}

/** Контекст для формирования prompt */
export interface RecommendationsContext {
  targetUrl: string
  keyword: string
  regionCity: string
  targetTitle: string
  targetMetaDescription: string
  targetH1: string[]
  targetHasCanonical: boolean
  targetHasJsonLd: boolean
  targetHasCta: boolean
  targetTextContentLength: number
  competitorFindings: Array<{
    url: string
    title: string
    h1: string[]
    hasJsonLd: boolean
    hasCta: boolean
    textContentLength: number
  }>
}

/**
 * Формирует системный prompt для GigaChat, чтобы получить SEO-рекомендации.
 */
export function buildRecommendationsPrompt(ctx: RecommendationsContext): string {
  const competitorsList = ctx.competitorFindings
    .map(
      (c) =>
        `- ${c.url} | title: "${c.title}" | H1: ${c.h1.join(', ') || 'нет'} | JSON-LD: ${c.hasJsonLd ? 'да' : 'нет'} | CTA: ${c.hasCta ? 'да' : 'нет'} | текст: ${c.textContentLength} символов`,
    )
    .join('\n')

  return `Ты — SEO-эксперт. Проанализируй страницу и выдай конкретные рекомендации.

Целевая страница: ${ctx.targetUrl}
Ключевое слово: ${ctx.keyword}
Регион: ${ctx.regionCity}

Данные целевой страницы:
- title: "${ctx.targetTitle}" (${ctx.targetTitle.length} символов)
- meta description: "${ctx.targetMetaDescription || 'отсутствует'}"
- H1: ${ctx.targetH1.join(', ') || 'отсутствуют'}
- canonical: ${ctx.targetHasCanonical ? 'есть' : 'нет'}
- JSON-LD: ${ctx.targetHasJsonLd ? 'есть' : 'нет'}
- CTA: ${ctx.targetHasCta ? 'есть' : 'нет'}
- Объём текста: ${ctx.targetTextContentLength} символов

Конкуренты в топ-10:
${competitorsList || 'Нет данных о конкурентах'}

Верни ответ СТРОГО в формате JSON-массива без пояснений. Каждый элемент:
{
  "title": "Краткое название рекомендации",
  "priority": "high|medium|low",
  "rationale": "Почему это важно",
  "change": "Конкретное действие (что изменить/добавить)"
}

Максимум 10 рекомендаций. Приоритет: high — критичные проблемы, medium — улучшения, low — опционально.`
}
