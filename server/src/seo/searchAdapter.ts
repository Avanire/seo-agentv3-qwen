import type { SerpResponse, SerpItem } from './serp.js'

/** Параметры для запроса к Yandex Web Search API */
export interface SearchParams {
  queryText: string
  regionId: number
  folderId: string
  apiKey: string
  /** Максимум групп на странице (1-100), по умолчанию 10 */
  groupsOnPage?: number
}

const SEARCH_API_URL = 'https://searchapi.api.cloud.yandex.net/v2/web/search'

/**
 * Адаптер для Yandex Web Search API (синхронный режим).
 * Возвращает XML напрямую, без polling операций.
 */
export class YandexSearchAdapter {
  private readonly apiKey: string
  private readonly folderId: string

  constructor(apiKey: string, folderId: string) {
    this.apiKey = apiKey
    this.folderId = folderId
  }

  /**
   * Выполняет синхронный поиск и возвращает структурированные SERP-данные.
   */
  async search(params: Omit<SearchParams, 'apiKey' | 'folderId'>): Promise<SerpResponse> {
    const xml = await this.doSearch(params)
    return this.parseXml(xml)
  }

  private async doSearch(
    params: Omit<SearchParams, 'apiKey' | 'folderId'>,
  ): Promise<string> {
    const body = {
      query: {
        searchType: 'SEARCH_TYPE_RU',
        queryText: params.queryText,
        familyMode: 'FAMILY_MODE_MODERATE',
        fixTypoMode: 'FIX_TYPO_MODE_ON',
      },
      groupSpec: {
        groupMode: 'GROUP_MODE_FLAT',
        groupsOnPage: String(params.groupsOnPage ?? 10),
        docsInGroup: '1',
      },
      region: String(params.regionId),
      l10n: 'LOCALIZATION_RU',
      folderId: this.folderId,
      responseFormat: 'FORMAT_XML',
    }

    const response = await fetch(SEARCH_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Api-Key ${this.apiKey}`,
      },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      throw new Error(`Yandex Search API error: ${response.status} ${text.slice(0, 200)}`)
    }

    return await response.text()
  }

  /**
   * Парсит XML-ответ Yandex Search в структурированный SerpResponse.
   * MVP-версия: извлекаем URL из <doc> элементов.
   */
  private parseXml(rawData: string): SerpResponse {
    const urlRegex = /<doc[^>]*\burl="([^"]+)"/gi
    const items: SerpItem[] = []
    let match: RegExpExecArray | null

    while ((match = urlRegex.exec(rawData)) !== null) {
      items.push({
        type: 'organic',
        url: match[1]!,
      })
    }

    return { items }
  }
}
