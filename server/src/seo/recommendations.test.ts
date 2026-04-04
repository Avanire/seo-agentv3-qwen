import { describe, it, expect } from 'vitest'
import { parseGigaChatChecklist, type RecommendationItem } from './recommendations.js'

describe('parseGigaChatChecklist', () => {
  it('парсит валидный JSON массив рекомендаций', () => {
    const input = JSON.stringify([
      {
        title: 'Добавить title на страницу',
        priority: 'high',
        rationale: 'Title пустой, поисковики не понимают тему страницы',
        change: 'Заполнить <title> ключевыми словами до 60 символов',
      },
      {
        title: 'Добавить meta description',
        priority: 'medium',
        rationale: 'Отсутствует описание в сниппете',
        change: 'Написать описание 150-160 символов с CTA',
      },
    ])

    const result = parseGigaChatChecklist(input)

    expect(result).toHaveLength(2)
    expect(result[0]!.title).toBe('Добавить title на страницу')
    expect(result[0]!.priority).toBe('high')
    expect(result[1]!.priority).toBe('medium')
  })

  it('парсит JSON с обёрткой markdown ```json', () => {
    const input = '```json\n[\n  {"title":"Fix H1","priority":"high","rationale":"Нет H1","change":"Добавить H1"}\n]\n```'

    const result = parseGigaChatChecklist(input)

    expect(result).toHaveLength(1)
    expect(result[0]!.title).toBe('Fix H1')
  })

  it('возвращает ошибку для мусора вместо JSON', () => {
    const result = parseGigaChatChecklist('это какой-то мусор, не JSON')

    expect(result).toEqual({ error: expect.any(String) })
  })

  it('возвращает ошибку для JSON не-array', () => {
    const result = parseGigaChatChecklist('{"title":"not an array"}')

    expect(result).toEqual({ error: expect.any(String) })
  })

  it('генерирует ID для рекомендаций без id', () => {
    const input = JSON.stringify([
      { title: 'Item 1', priority: 'low', rationale: 'R', change: 'C' },
    ])

    const result = parseGigaChatChecklist(input)

    if (!Array.isArray(result)) throw new Error('Expected array')
    expect(result[0]!.id).toBeDefined()
  })

  it('отвергает невалидный priority', () => {
    const input = JSON.stringify([
      { title: 'Bad', priority: 'critical', rationale: 'R', change: 'C' },
    ])

    const result = parseGigaChatChecklist(input)

    expect(result).toEqual({ error: expect.any(String) })
  })
})

describe('buildRecommendationsPrompt', () => {
  it('формирует prompt с данными целевой страницы и конкурентов', async () => {
    const { buildRecommendationsPrompt } = await import('./recommendations.js')

    const prompt = buildRecommendationsPrompt({
      targetUrl: 'https://example.com',
      keyword: 'купить окна',
      regionCity: 'Москва',
      targetTitle: 'Окна ПВХ — Example',
      targetMetaDescription: '',
      targetH1: [],
      targetHasCanonical: false,
      targetHasJsonLd: false,
      targetHasCta: false,
      targetTextContentLength: 50,
      competitorFindings: [
        {
          url: 'https://competitor.ru',
          title: 'Конкурент',
          h1: ['Купить окна в Москве'],
          hasJsonLd: true,
          hasCta: true,
          textContentLength: 800,
        },
      ],
    })

    expect(prompt).toContain('купить окна')
    expect(prompt).toContain('Москва')
    expect(prompt).toContain('https://example.com')
    expect(prompt).toContain('https://competitor.ru')
    expect(prompt).toContain('JSON')
  })
})
