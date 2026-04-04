/** Данные о кандидате после crawl+extract */
export interface CandidateInfo {
  url: string
  hasCta: boolean
  hasJsonLd: boolean
  textContentLength: number
}

/** Результат классификации с detail score */
export interface CompetitorScore {
  url: string
  score: number
  reasons: string[]
}

export interface ClassificationResult {
  commercialUrls: string[]
  scores: CompetitorScore[]
}

/**
 * Классифицирует кандидатов как коммерческих конкурентов.
 * MVP: heuristic-based scoring (без LLM).
 *
 * Порог: score >= 2 считается коммерческим.
 * Сигналы: CTA (+2), JSON-LD (+1), текст > 200 символов (+1).
 */
export function classifyCompetitors(
  candidates: CandidateInfo[],
  _keyword: string,
): ClassificationResult {
  const scores = candidates.map((c) => {
    const reasons: string[] = []
    let score = 0

    if (c.hasCta) {
      score += 2
      reasons.push('has CTA')
    }
    if (c.hasJsonLd) {
      score += 1
      reasons.push('has JSON-LD')
    }
    if (c.textContentLength > 200) {
      score += 1
      reasons.push('substantial content')
    }

    return { url: c.url, score, reasons }
  })

  // Сортируем по score (убывание), берём топ коммерческих
  scores.sort((a, b) => b.score - a.score)

  const threshold = 2
  const commercialUrls = scores
    .filter((s) => s.score >= threshold)
    .map((s) => s.url)

  return { commercialUrls, scores }
}
