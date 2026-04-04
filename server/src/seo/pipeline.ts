import type GigaChat from 'gigachat'
import { resolveRegion } from './region.js'
import { extractCandidateUrls, type SerpResponse } from './serp.js'
import { YandexSearchAdapter } from './searchAdapter.js'
import { crawlPage } from './crawler.js'
import { classifyCompetitors, type CandidateInfo } from './classifier.js'
import {
  buildRecommendationsPrompt,
  parseGigaChatChecklist,
  type RecommendationsContext,
} from './recommendations.js'
import { updateJob, type SeoAgentJobResult } from './jobStore.js'

export interface PipelineDeps {
  searchAdapter: YandexSearchAdapter
  gigachat: GigaChat
}

/**
 * Выполняет полный pipeline SEO-анализа для job.
 * Шаги: resolveRegion → SERP → crawl target → crawl candidates → classify → GigaChat → result.
 */
export async function runPipeline(
  jobId: string,
  deps: PipelineDeps,
): Promise<void> {
  const job = updateJob(jobId, { status: 'running' })
  if (!job) {
    throw new Error(`Job ${jobId} не найден`)
  }

  try {
    // Шаг 1: resolve region
    const regionId = resolveRegion(job.payload.regionCity)

    // Шаг 2: SERP — получаем топ-10
    const serpResponse: SerpResponse = await deps.searchAdapter.search({
      queryText: job.payload.keyword,
      regionId,
    })
    const candidateUrls = extractCandidateUrls(serpResponse)

    // Шаг 3: crawl целевой страницы
    const targetCrawl = await crawlPage(job.payload.targetUrl)
    const target = targetCrawl.extracted

    // Шаг 4: crawl кандидатов (параллельно, с ограничением)
    const competitorCrawls = await Promise.allSettled(
      candidateUrls.slice(0, 5).map((url) => crawlPage(url)),
    )

    const candidates: CandidateInfo[] = competitorCrawls
      .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof crawlPage>>> => r.status === 'fulfilled')
      .map((r) => ({
        url: r.value.url,
        hasCta: r.value.extracted.hasCta,
        hasJsonLd: r.value.extracted.hasJsonLd,
        textContentLength: r.value.extracted.textContentLength,
      }))

    // Шаг 5: классификация конкурентов
    const { commercialUrls } = classifyCompetitors(candidates, job.payload.keyword)

    // Шаг 6: находим crawl-данные коммерческих конкурентов
    const competitorFindings = competitorCrawls
      .filter((r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof crawlPage>>> => r.status === 'fulfilled')
      .filter((r) => commercialUrls.includes(r.value.url))
      .map((r) => ({
        url: r.value.url,
        title: r.value.extracted.title,
        h1: r.value.extracted.h1,
        hasJsonLd: r.value.extracted.hasJsonLd,
        hasCta: r.value.extracted.hasCta,
        textContentLength: r.value.extracted.textContentLength,
      }))

    // Шаг 7: формируем prompt и запрашиваем рекомендации у GigaChat
    const ctx: RecommendationsContext = {
      targetUrl: job.payload.targetUrl,
      keyword: job.payload.keyword,
      regionCity: job.payload.regionCity,
      targetTitle: target.title,
      targetMetaDescription: target.metaDescription,
      targetH1: target.h1,
      targetHasCanonical: target.hasCanonical,
      targetHasJsonLd: target.hasJsonLd,
      targetHasCta: target.hasCta,
      targetTextContentLength: target.textContentLength,
      competitorFindings,
    }

    const systemPrompt = buildRecommendationsPrompt(ctx)

    const chatResponse = await deps.gigachat.chat({
      messages: [
        { role: 'system', content: 'Ты SEO-эксперт. Отвечай только валидным JSON.' },
        { role: 'user', content: systemPrompt },
      ],
    })

    const content = chatResponse.choices[0]?.message?.content ?? ''
    const parsed = parseGigaChatChecklist(content)

    if (!Array.isArray(parsed)) {
      throw new Error(parsed.error)
    }

    // Шаг 8: сохраняем результат
    const result: SeoAgentJobResult = { recommendations: parsed }
    updateJob(jobId, { status: 'done', result })
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Неизвестная ошибка'
    updateJob(jobId, { status: 'error', errorMessage })
  }
}
