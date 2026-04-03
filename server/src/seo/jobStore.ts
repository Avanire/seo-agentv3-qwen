import { randomUUID } from 'node:crypto'

export type JobStatus = 'pending' | 'running' | 'done' | 'error'

export interface SeoAgentJobPayload {
  targetUrl: string
  regionCity: string
  keyword: string
}

export interface SeoRecommendation {
  id: string
  title: string
  priority: 'high' | 'medium' | 'low'
  rationale: string
  change: string
}

export interface SeoAgentJobResult {
  recommendations: SeoRecommendation[]
}

export interface SeoAgentJob {
  id: string
  status: JobStatus
  payload: SeoAgentJobPayload
  result?: SeoAgentJobResult
  errorMessage?: string
  createdAt: Date
  updatedAt: Date
}

const jobs = new Map<string, SeoAgentJob>()

export function createJob(payload: SeoAgentJobPayload): SeoAgentJob {
  const id = randomUUID()
  const now = new Date()
  const job: SeoAgentJob = {
    id,
    status: 'pending',
    payload,
    createdAt: now,
    updatedAt: now,
  }
  jobs.set(id, job)
  return job
}

export function getJob(id: string): SeoAgentJob | undefined {
  return jobs.get(id)
}

export function updateJob(id: string, patch: Partial<Omit<SeoAgentJob, 'id' | 'createdAt'>>): SeoAgentJob | undefined {
  const current = jobs.get(id)
  if (!current) return undefined
  const updated: SeoAgentJob = {
    ...current,
    ...patch,
    updatedAt: new Date(),
  }
  jobs.set(id, updated)
  return updated
}

