import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Counter } from './Counter'

describe('Counter', () => {
  it('показывает начальное значение 0', () => {
    render(<Counter />)
    expect(screen.getByRole('button', { name: /счётчик:\s*0/i })).toBeInTheDocument()
  })

  it('увеличивает значение по клику', async () => {
    const user = userEvent.setup()
    render(<Counter />)
    await user.click(screen.getByRole('button'))
    expect(screen.getByRole('button', { name: /счётчик:\s*1/i })).toBeInTheDocument()
  })
})
