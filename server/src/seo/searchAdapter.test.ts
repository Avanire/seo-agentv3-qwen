import { describe, it, expect, vi, beforeEach } from 'vitest'
import { YandexSearchAdapter } from './searchAdapter.js'

const XML_RESPONSE = `<?xml version="1.0"?>
<response>
  <results group="web" curgroup="1">
    <doc id="1" url="https://example.com/page1" title="Page 1"/>
    <doc id="2" url="https://competitor.ru/services" title="Services"/>
    <doc id="3" url="https://shop.ru/" title="Shop"/>
  </results>
</response>`

describe('YandexSearchAdapter', () => {
  let adapter: YandexSearchAdapter

  beforeEach(() => {
    adapter = new YandexSearchAdapter('test-api-key', 'test-folder-id')
    vi.resetAllMocks()
  })

  it('делает sync запрос и парсит XML в SerpResponse', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => XML_RESPONSE,
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await adapter.search({
      queryText: 'купить окна',
      regionId: 213,
    })

    expect(result.items).toHaveLength(3)
    expect(result.items[0]).toEqual({ type: 'organic', url: 'https://example.com/page1' })
    expect(result.items[1]).toEqual({ type: 'organic', url: 'https://competitor.ru/services' })

    // Проверка вызова
    const [, init] = fetchMock.mock.calls[0]!
    expect((init as RequestInit).headers).toMatchObject({
      Authorization: 'Api-Key test-api-key',
    })

    const body = JSON.parse((init as RequestInit).body as string)
    expect(body.query.queryText).toBe('купить окна')
    expect(body.region).toBe('213')

    vi.unstubAllGlobals()
  })

  it('делает только один запрос (sync, без polling)', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => XML_RESPONSE,
    })
    vi.stubGlobal('fetch', fetchMock)

    await adapter.search({
      queryText: 'тест',
      regionId: 2,
    })

    // Sync — ровно 1 вызов fetch
    expect(fetchMock).toHaveBeenCalledTimes(1)

    vi.unstubAllGlobals()
  })

  it('бросает ошибку при неудачном ответе API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      text: async () => '{"error":"bad request"}',
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(
      adapter.search({
        queryText: 'тест',
        regionId: 213,
      }),
    ).rejects.toThrow('Yandex Search API error: 400')

    vi.unstubAllGlobals()
  })

  it('возвращает пустой массив при отсутствии doc элементов', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '<?xml version="1.0"?><response><results/></response>',
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await adapter.search({
      queryText: 'пустой запрос',
      regionId: 213,
    })

    expect(result.items).toEqual([])

    vi.unstubAllGlobals()
  })
})
