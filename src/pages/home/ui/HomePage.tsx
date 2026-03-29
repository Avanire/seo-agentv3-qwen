import { Counter } from '@/features/counter'
import styles from './HomePage.module.css'

export function HomePage() {
  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h1>seo-agent-v3</h1>
        <p className={styles.lead}>React + TypeScript + Vite · FSD</p>
      </header>
      <main className={styles.main}>
        <Counter />
        <p className={styles.hint}>
          Правьте слои в <code>src/pages</code>, <code>src/features</code> и т.д.
        </p>
      </main>
    </div>
  )
}
