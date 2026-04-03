import { ChatPanel } from '@/widgets/chat-panel'
import styles from './HomePage.module.css'

export function HomePage() {
  return (
    <div className={styles.root}>
      <header className={styles.header}>
        <h1>SEO Agent</h1>
        <p className={styles.lead}>ИИ-агент для задач SEO · React · FSD · TDD</p>
      </header>
      <main className={styles.main}>
        <ChatPanel />
        <p className={styles.hint}>
          Глобальная цель продукта — сценарии SEO и работа агента; стек и слои FSD — в <code>src/</code>.
        </p>
      </main>
    </div>
  )
}
