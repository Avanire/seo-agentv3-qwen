/** Тип элемента в выдаче Yandex Cloud Search API */
export type SerpItemType = 'organic' | 'ad' | 'map' | 'video' | 'knowledge'

/** Отдельный элемент выдачи */
export interface SerpItem {
  type: SerpItemType
  url: string
  title?: string
  snippet?: string
}

/** Ответ от Yandex Cloud Search API */
export interface SerpResponse {
  items: SerpItem[]
  totalResults?: number
}

/**
 * Извлекает candidate URL из SERP-результатов.
 * Фильтрует только organic-результаты, ограничивает топ-10.
 */
export function extractCandidateUrls(serp: SerpResponse): string[] {
  return serp.items
    .filter((item) => item.type === 'organic')
    .slice(0, 10)
    .map((item) => item.url)
}
