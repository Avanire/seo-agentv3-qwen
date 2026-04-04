import { describe, it, expect } from 'vitest'
import { extractCandidateUrls, type SerpItem, type SerpResponse } from './serp.js'

describe('extractCandidateUrls', () => {
  it('извлекает URL из стандартных organic-результатов', () => {
    const items: SerpItem[] = [
      { type: 'organic', url: 'https://example.com/page1' },
      { type: 'organic', url: 'https://competitor.ru/services' },
      { type: 'organic', url: 'https://shop.com/' },
    ]
    const serp: SerpResponse = { items }

    const urls = extractCandidateUrls(serp)

    expect(urls).toEqual([
      'https://example.com/page1',
      'https://competitor.ru/services',
      'https://shop.com/',
    ])
  })

  it('пропускает рекламные и встроенные блоки', () => {
    const items: SerpItem[] = [
      { type: 'organic', url: 'https://example.com' },
      { type: 'ad', url: 'https://ads.example.com' },
      { type: 'organic', url: 'https://shop.ru' },
      { type: 'map', url: 'https://maps.example.com' },
      { type: 'organic', url: 'https://blog.com/post' },
    ]
    const serp: SerpResponse = { items }

    const urls = extractCandidateUrls(serp)

    expect(urls).toEqual([
      'https://example.com',
      'https://shop.ru',
      'https://blog.com/post',
    ])
  })

  it('возвращает пустой массив при отсутствии organic-результатов', () => {
    const items: SerpItem[] = [
      { type: 'ad', url: 'https://ads.example.com' },
      { type: 'map', url: 'https://maps.example.com' },
    ]
    const serp: SerpResponse = { items }

    expect(extractCandidateUrls(serp)).toEqual([])
  })

  it('возвращает пустой массив при пустом ответе', () => {
    expect(extractCandidateUrls({ items: [] })).toEqual([])
  })

  it('ограничивает результат топ-10', () => {
    const items: SerpItem[] = Array.from({ length: 15 }, (_, i) => ({
      type: 'organic' as const,
      url: `https://site${i}.com`,
    }))
    const serp: SerpResponse = { items }

    const urls = extractCandidateUrls(serp)

    expect(urls.length).toBeLessThanOrEqual(10)
  })
})
