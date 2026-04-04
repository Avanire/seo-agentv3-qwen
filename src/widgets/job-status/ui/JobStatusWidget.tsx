import { useEffect, useState } from 'react'
import { getSeoAgentJob, type SeoAgentJob, type SeoRecommendation } from '@/shared/api/seoAgent'
import styles from './JobStatusWidget.module.css'

export interface JobStatusWidgetProps {
  jobId: string
  onReset: () => void
}

export function JobStatusWidget({ jobId, onReset }: JobStatusWidgetProps) {
  const [job, setJob] = useState<SeoAgentJob | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const interval = setInterval(async () => {
      try {
        const data = await getSeoAgentJob(jobId)
        if (!cancelled) {
          setJob(data)
          if (data.status === 'done' || data.status === 'error') {
            clearInterval(interval)
          }
        }
      } catch {
        if (!cancelled) {
          setError('Не удалось получить статус задания')
          clearInterval(interval)
        }
      }
    }, 2000)

    // Первый запрос сразу
    getSeoAgentJob(jobId)
      .then((data) => {
        if (!cancelled) setJob(data)
      })
      .catch(() => {
        if (!cancelled) setError('Не удалось получить статус задания')
      })

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [jobId])

  if (error) {
    return (
      <div className={styles.root}>
        <p className={styles.error}>{error}</p>
        <button className={styles.button} onClick={onReset}>
          Назад к форме
        </button>
      </div>
    )
  }

  if (!job) {
    return (
      <div className={styles.root}>
        <p className={styles.pending}>Загрузка...</p>
      </div>
    )
  }

  if (job.status === 'error') {
    return (
      <div className={styles.root}>
        <p className={styles.status}>❌ Ошибка анализа</p>
        {job.errorMessage ? <p className={styles.detail}>{job.errorMessage}</p> : null}
        <button className={styles.button} onClick={onReset}>
          Назад к форме
        </button>
      </div>
    )
  }

  if (job.status === 'done' && job.result?.recommendations) {
    return (
      <div className={styles.root}>
        <p className={styles.status}>✅ Анализ завершён</p>
        <RecommendationsList recommendations={job.result.recommendations} />
        <button className={styles.button} onClick={onReset}>
          Новый анализ
        </button>
      </div>
    )
  }

  return (
    <div className={styles.root}>
      <p className={styles.status}>⏳ Выполняется анализ...</p>
      <p className={styles.detail}>
        Проверяем выдачу Яндекса, анализируем конкурентов и готовим рекомендации.
      </p>
      <div className={styles.spinner} />
    </div>
  )
}

function RecommendationsList({ recommendations }: { recommendations: SeoRecommendation[] }) {
  if (recommendations.length === 0) {
    return <p className={styles.empty}>Рекомендации не найдены</p>
  }

  const priorityLabel: Record<string, string> = {
    high: '🔴 Высокий',
    medium: '🟡 Средний',
    low: '🟢 Низкий',
  }

  return (
    <ul className={styles.list}>
      {recommendations.map((rec) => (
        <li key={rec.id} className={styles.item}>
          <div className={styles.itemHeader}>
            <strong>{rec.title}</strong>
            <span className={styles.priority}>{priorityLabel[rec.priority]}</span>
          </div>
          <p className={styles.rationale}>{rec.rationale}</p>
          <p className={styles.change}>
            <strong>Что сделать:</strong> {rec.change}
          </p>
        </li>
      ))}
    </ul>
  )
}
