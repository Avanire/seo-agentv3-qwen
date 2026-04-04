import { useState } from 'react'
import { SeoJobForm } from '@/features/create-seo-job'
import { JobStatusWidget } from '@/widgets/job-status'
import styles from './HomePage.module.css'

export function HomePage() {
  const [jobId, setJobId] = useState<string | null>(null)

  const handleReset = () => setJobId(null)

  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h1>SEO Agent</h1>
        <p className={styles.lead}>ИИ-агент для анализа и SEO-рекомендаций</p>
      </header>
      <main className={styles.main}>
        {jobId ? (
          <JobStatusWidget jobId={jobId} onReset={handleReset} />
        ) : (
          <SeoJobForm onSubmit={setJobId} />
        )}
      </main>
    </div>
  )
}
