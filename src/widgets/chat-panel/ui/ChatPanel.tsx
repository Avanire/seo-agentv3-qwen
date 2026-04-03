import { useState, type FormEvent } from 'react'
import { sendChatMessage, type ChatMessage } from '@/shared/api/chat'
import styles from './ChatPanel.module.css'

export function ChatPanel() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const text = input.trim()
    if (!text || isLoading) return

    const userMessage: ChatMessage = { role: 'user', content: text }
    const nextMessages = [...messages, userMessage]

    setMessages(nextMessages)
    setInput('')
    setError(null)
    setIsLoading(true)

    try {
      const result = await sendChatMessage(nextMessages)
      setMessages([...nextMessages, { role: 'assistant', content: result.content }])
    } catch {
      setError('Не удалось получить ответ агента')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className={styles.root} aria-label="Чат с SEO агентом">
      <ul className={styles.messages}>
        {messages.map((message, index) => (
          <li key={`${message.role}-${index}`} className={styles[message.role]}>
            {message.content}
          </li>
        ))}
      </ul>

      {error ? <p className={styles.error}>{error}</p> : null}

      <form className={styles.form} onSubmit={onSubmit}>
        <input
          className={styles.input}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Напишите запрос по SEO"
          aria-label="Сообщение для агента"
        />
        <button className={styles.button} type="submit" disabled={isLoading}>
          {isLoading ? 'Отправка...' : 'Отправить'}
        </button>
      </form>
    </section>
  )
}
