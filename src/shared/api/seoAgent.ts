export interface SeoAgentJobInput {
  targetUrl: string
  regionCity: string
  keyword: string
}

export type RecommendationPriority = 'high' | 'medium' | 'low'

export interface SeoRecommendation {
  id: string
  title: string
  priority: RecommendationPriority
  rationale: string
  change: string
}

export type SeoAgentJobStatus = 'pending' | 'running' | 'done' | 'error'

export interface SeoAgentJobResult {
  recommendations: SeoRecommendation[]
}

export interface SeoAgentJob {
  id: string
  status: SeoAgentJobStatus
  result?: SeoAgentJobResult
  errorMessage?: string
}

export async function createSeoAgentJob(input: SeoAgentJobInput): Promise<{ jobId: string }> {
  const response = await fetch('/api/seo-agent/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error(`Ошибка создания задания SEO-агента: ${response.status}`)
  }

  return (await response.json()) as { jobId: string }
}

export async function getSeoAgentJob(jobId: string): Promise<SeoAgentJob> {
  const response = await fetch(`/api/seo-agent/jobs/${encodeURIComponent(jobId)}`)

  if (!response.ok) {
    throw new Error(`Ошибка получения статуса задания SEO-агента: ${response.status}`)
  }

  return (await response.json()) as SeoAgentJob
}

