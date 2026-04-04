import { describe, it, expect, vi, beforeEach } from 'vitest'
import { crawlPage } from './crawler.js'

describe('crawlPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('бросает ошибку при HTTP 404', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      url: 'https://example.com/not-found',
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(crawlPage('https://example.com/not-found')).rejects.toThrow(
      'HTTP 404 при загрузке https://example.com/not-found',
    )

    vi.unstubAllGlobals()
  })

  it('бросает ошибку при HTTP 500', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      url: 'https://example.com/error',
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(crawlPage('https://example.com/error')).rejects.toThrow(
      'HTTP 500',
    )

    vi.unstubAllGlobals()
  })

  it('возвращает HTML и извлечённые данные при успешном ответе', async () => {
    const html = '<html><head><title>Test Page</title></head><body><p>Some content here for length</p></body></html>'
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      url: 'https://example.com/',
      text: async () => html,
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await crawlPage('https://example.com/')

    expect(result.statusCode).toBe(200)
    expect(result.html).toBe(html)
    expect(result.url).toBe('https://example.com/')
    expect(result.extracted.title).toBe('Test Page')
    expect(result.extracted.textContentLength).toBeGreaterThan(0)

    vi.unstubAllGlobals()
  })
})
