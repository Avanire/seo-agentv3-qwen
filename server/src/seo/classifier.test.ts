import { describe, it, expect } from 'vitest'
import { classifyCompetitors, type CandidateInfo } from './classifier.js'

describe('classifyCompetitors', () => {
  it('отбирает коммерческие URL по наличию сигналов', () => {
    const candidates: CandidateInfo[] = [
      {
        url: 'https://shop-windows.ru/',
        hasCta: true,
        hasJsonLd: true,
        textContentLength: 500,
      },
      {
        url: 'https://wikipedia.org/Окна',
        hasCta: false,
        hasJsonLd: false,
        textContentLength: 2000,
      },
      {
        url: 'https://competitor-okna.ru/buy',
        hasCta: true,
        hasJsonLd: false,
        textContentLength: 300,
      },
    ]

    const result = classifyCompetitors(candidates, 'купить окна')

    expect(result.commercialUrls).toContain('https://shop-windows.ru/')
    expect(result.commercialUrls).toContain('https://competitor-okna.ru/buy')
    expect(result.commercialUrls).not.toContain('https://wikipedia.org/Окна')
  })

  it('возвращает пустой список при отсутствии кандидатов', () => {
    const result = classifyCompetitors([], 'тест')
    expect(result.commercialUrls).toEqual([])
  })

  it('считает score на основе сигналов', () => {
    const candidates: CandidateInfo[] = [
      {
        url: 'https://full-site.ru/',
        hasCta: true,
        hasJsonLd: true,
        textContentLength: 800,
      },
    ]

    const result = classifyCompetitors(candidates, 'ключ')

    expect(result.scores).toHaveLength(1)
    expect(result.scores[0]!.url).toBe('https://full-site.ru/')
    expect(result.scores[0]!.score).toBeGreaterThan(0)
  })

  it('отсеивает кандидатов с низким score', () => {
    const candidates: CandidateInfo[] = [
      {
        url: 'https://blog-only.ru/info',
        hasCta: false,
        hasJsonLd: false,
        textContentLength: 20,
      },
    ]

    const result = classifyCompetitors(candidates, 'ключ')

    expect(result.commercialUrls).toEqual([])
  })
})
