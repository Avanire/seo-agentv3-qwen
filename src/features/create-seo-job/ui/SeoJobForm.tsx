import { useState, type FormEvent } from 'react'
import { createSeoAgentJob } from '@/shared/api/seoAgent'
import styles from './SeoJobForm.module.css'

export interface SeoJobFormProps {
  onSubmit: (jobId: string) => void
}

export function SeoJobForm({ onSubmit }: SeoJobFormProps) {
  const [targetUrl, setTargetUrl] = useState('')
  const [regionCity, setRegionCity] = useState('')
  const [keyword, setKeyword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    const url = targetUrl.trim()
    const city = regionCity.trim()
    const kw = keyword.trim()

    if (!url || !city || !kw) {
      setError('Заполните все поля')
      return
    }

    try {
      new URL(url)
    } catch {
      setError('Некорректный URL')
      return
    }

    setIsSubmitting(true)

    try {
      const { jobId } = await createSeoAgentJob({
        targetUrl: url,
        regionCity: city,
        keyword: kw,
      })
      onSubmit(jobId)
    } catch {
      setError('Не удалось создать задание')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form className={styles.root} onSubmit={handleSubmit}>
      <h2 className={styles.title}>SEO-анализ</h2>

      <label className={styles.field}>
        <span className={styles.label}>URL посадочной страницы</span>
        <input
          className={styles.input}
          type="url"
          placeholder="https://example.com"
          value={targetUrl}
          onChange={(e) => setTargetUrl(e.target.value)}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Город / Регион</span>
        <input
          className={styles.input}
          type="text"
          placeholder="Москва"
          value={regionCity}
          onChange={(e) => setRegionCity(e.target.value)}
        />
      </label>

      <label className={styles.field}>
        <span className={styles.label}>Ключевое слово</span>
        <input
          className={styles.input}
          type="text"
          placeholder="купить окна"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </label>

      {error ? <p className={styles.error}>{error}</p> : null}

      <button className={styles.button} type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Создание задания...' : 'Запустить анализ'}
      </button>
    </form>
  )
}
