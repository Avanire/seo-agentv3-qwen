import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatPanel } from './ChatPanel'

describe('ChatPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('отправляет сообщение и показывает ответ агента', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: 'Ответ агента' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const user = userEvent.setup()
    render(<ChatPanel />)

    await user.type(screen.getByPlaceholderText(/напишите запрос/i), 'Сделай SEO-анализ главной')
    await user.click(screen.getByRole('button', { name: /отправить/i }))

    expect(screen.getByText('Сделай SEO-анализ главной')).toBeInTheDocument()
    expect(await screen.findByText(/ответ агента/i)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
