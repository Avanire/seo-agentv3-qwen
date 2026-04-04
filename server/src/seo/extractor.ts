/** Результат извлечения on-page + tech данных со страницы */
export interface PageExtraction {
  /** <title> */
  title: string
  /** <meta name="description"> */
  metaDescription: string
  /** Массив заголовков <h1> */
  h1: string[]
  /** Массив заголовков <h2> */
  h2: string[]
  /** Массив заголовков <h3> */
  h3: string[]
  /** Есть ли <link rel="canonical"> */
  hasCanonical: boolean
  /** Есть ли <script type="application/ld+json"> */
  hasJsonLd: boolean
  /** Есть ли CTA-признаки (слова "заказать", "купить", кнопки) */
  hasCta: boolean
  /** Длина текстового контента (символов без тегов) */
  textContentLength: number
  /** Количество текстовых параграфов */
  textParagraphs: number
  /** URL страницы, с которой извлечены данные */
  url: string
}

/**
 * Извлекает on-page и технические данные из HTML.
 * MVP-версия: RegExp-based парсинг (в проде — cheerio).
 */
export function extractPageData(html: string, url: string): PageExtraction {
  return {
    title: extractTagContent(html, 'title'),
    metaDescription: extractMetaContent(html, 'description'),
    h1: extractAllTags(html, 'h1'),
    h2: extractAllTags(html, 'h2'),
    h3: extractAllTags(html, 'h3'),
    hasCanonical: hasTagAttr(html, 'link', 'rel', 'canonical'),
    hasJsonLd: /<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>/.test(html),
    hasCta: detectCta(html),
    textContentLength: stripTags(html).replace(/\s+/g, ' ').trim().length,
    textParagraphs: countParagraphs(html),
    url,
  }
}

function extractTagContent(html: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>(.*?)<\/${tag}>`, 'is')
  const match = regex.exec(html)
  return match ? match[1]!.replace(/<[^>]*>/g, '').trim() : ''
}

function extractMetaContent(html: string, name: string): string {
  const regex = new RegExp(
    `<meta[^>]+name\\s*=\\s*["']${name}["'][^>]+content\\s*=\\s*["']([^"']*)["']`,
    'is',
  )
  const match = regex.exec(html)
  if (match) return match[1]!
  // Альтернативный порядок атрибутов: content до name
  const regex2 = new RegExp(
    `<meta[^>]+content\\s*=\\s*["']([^"']*)["'][^>]+name\\s*=\\s*["']${name}["']`,
    'is',
  )
  const match2 = regex2.exec(html)
  return match2 ? match2[1]! : ''
}

function extractAllTags(html: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[^>]*>(.*?)<\/${tag}>`, 'gis')
  const results: string[] = []
  let match: RegExpExecArray | null
  while ((match = regex.exec(html)) !== null) {
    results.push(match[1]!.replace(/<[^>]*>/g, '').trim())
  }
  return results
}

function hasTagAttr(html: string, tag: string, attr: string, value: string): boolean {
  const regex = new RegExp(
    `<${tag}[^>]+${attr}\\s*=\\s*["']${value}["'][^>]*>`,
    'is',
  )
  return regex.test(html)
}

const CTA_KEYWORDS = [
  'заказать', 'купить', 'позвонить', 'оформить', 'оставить заявку',
  'получить', 'скачать', 'попробовать', 'cta',
]

function detectCta(html: string): boolean {
  const lower = html.toLowerCase()
  // Ищем CTA-слова в контексте <a>, <button>, class="cta"
  if (/<(a|button)[^>]*class\s*=\s*["'][^"']*cta/i.test(html)) return true
  return CTA_KEYWORDS.some((kw) => {
    // Проверяем, есть ли keyword внутри <a> или <button>
    const linkRegex = new RegExp(`<${['a', 'button'][0]!}[^>]*>.*?${kw}.*?</${['a', 'button'][0]}>`, 'is')
    const buttonRegex = new RegExp(`<${['a', 'button'][1]!}[^>]*>.*?${kw}.*?</${['a', 'button'][1]}>`, 'is')
    return linkRegex.test(html) || buttonRegex.test(html)
  })
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, ' ')
}

function countParagraphs(html: string): number {
  // Считаем <p>, <li>, <div> + fallback по текстовым блокам
  const explicit = (html.match(/<(p|li|div)[^>]*>/gi) || []).length
  if (explicit > 0) return explicit
  // Fallback: считаем блоки текста > 30 символов
  const text = stripTags(html)
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter((s) => s.length > 30)
  return text.length
}
