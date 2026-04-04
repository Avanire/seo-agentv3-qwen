import { extractPageData, type PageExtraction } from './extractor.js'

/** Результат crawl: HTML + извлечённые данные + статус */
export interface CrawlResult {
  url: string
  statusCode: number
  html: string
  extracted: PageExtraction
}

/**
 * Загружает HTML страницы и извлекает on-page + tech данные.
 * MVP: использует Node.js fetch (доступен с Node 18+).
 */
export async function crawlPage(url: string): Promise<CrawlResult> {
  const response = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(15_000),
  })

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} при загрузке ${url}`)
  }

  const html = await response.text()
  const extracted = extractPageData(html, response.url)

  return {
    url: response.url,
    statusCode: response.status,
    html,
    extracted,
  }
}
