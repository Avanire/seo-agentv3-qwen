import { useState } from 'react'
import styles from './Counter.module.css'

export function Counter() {
  const [count, setCount] = useState(0)

  return (
    <button type="button" className={styles.root} onClick={() => setCount((c) => c + 1)}>
      Счётчик: {count}
    </button>
  )
}
