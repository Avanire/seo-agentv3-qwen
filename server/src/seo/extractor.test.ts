import { describe, it, expect } from 'vitest'
import { extractPageData, type PageExtraction } from './extractor.js'

const SAMPLE_HTML = `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8">
  <title>Купить окна в Москве — ОкнаПро</title>
  <meta name="description" content="Пластиковые окна с установкой. Доставка по Москве.">
  <link rel="canonical" href="https://okna-pro.ru/">
  <meta name="robots" content="index, follow">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"LocalBusiness"}</script>
</head>
<body>
  <header><nav>Меню</nav></header>
  <main>
    <h1>Пластиковые окна ПВХ</h1>
    <h2>Преимущества</h2>
    <h3>Энергосбережение</h3>
    <p>Наши окна обеспечивают отличную теплоизоляцию. Закажите бесплатно.</p>
    <p>Ещё один абзац с текстом про окна и доставку по Москве.</p>
    <a href="/order" class="cta">Заказать</a>
  </main>
  <footer>© 2024 ОкнаПро</footer>
</body>
</html>`

describe('extractPageData', () => {
  it('извлекает title и meta description', () => {
    const result = extractPageData(SAMPLE_HTML, 'https://okna-pro.ru/')

    expect(result.title).toBe('Купить окна в Москве — ОкнаПро')
    expect(result.metaDescription).toBe('Пластиковые окна с установкой. Доставка по Москве.')
  })

  it('извлекает заголовки H1-H3', () => {
    const result = extractPageData(SAMPLE_HTML, 'https://okna-pro.ru/')

    expect(result.h1).toEqual(['Пластиковые окна ПВХ'])
    expect(result.h2).toEqual(['Преимущества'])
    expect(result.h3).toEqual(['Энергосбережение'])
  })

  it('определяет наличие canonical', () => {
    const result = extractPageData(SAMPLE_HTML, 'https://okna-pro.ru/')
    expect(result.hasCanonical).toBe(true)
  })

  it('определяет наличие JSON-LD', () => {
    const result = extractPageData(SAMPLE_HTML, 'https://okna-pro.ru/')
    expect(result.hasJsonLd).toBe(true)
  })

  it('определяет наличие CTA-признаков', () => {
    const result = extractPageData(SAMPLE_HTML, 'https://okna-pro.ru/')
    expect(result.hasCta).toBe(true)
  })

  it('считает размер текстового контента', () => {
    const result = extractPageData(SAMPLE_HTML, 'https://okna-pro.ru/')

    expect(result.textContentLength).toBeGreaterThan(50)
    expect(result.textParagraphs).toBeGreaterThan(0)
  })

  it('возвращает пустые значения для пустого HTML', () => {
    const result = extractPageData('', 'https://example.com/')

    expect(result.title).toBe('')
    expect(result.metaDescription).toBe('')
    expect(result.h1).toEqual([])
    expect(result.hasCanonical).toBe(false)
    expect(result.hasJsonLd).toBe(false)
    expect(result.hasCta).toBe(false)
  })

  it('определяет отсутствие canonical и JSON-LD', () => {
    const htmlNoExtras = '<html><head><title>Test</title></head><body><p>Hello</p></body></html>'
    const result = extractPageData(htmlNoExtras, 'https://example.com/')

    expect(result.hasCanonical).toBe(false)
    expect(result.hasJsonLd).toBe(false)
  })
})
