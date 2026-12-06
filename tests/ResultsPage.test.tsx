import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { getPublishedResults } from '../src/features/results/publishedResults'
import { ResultsPage } from '../src/pages/ResultsPage'

vi.mock('../src/features/results/publishedResults', () => ({ getPublishedResults: vi.fn() }))

it('muestra a los ganadores empatados con sus fotos y conserva el tercer puesto', async () => {
  vi.mocked(getPublishedResults).mockResolvedValueOnce({
    totalBallots: 2,
    ranking: [
      { userId: 'a', name: 'Persona A', position: 1, points: 6, photos: ['/a.png'] },
      { userId: 'b', name: 'Persona B', position: 1, points: 6, photos: ['/b.png'] },
      { userId: 'c', name: 'Persona C', position: 3, points: 3, photos: [] },
      { userId: 'd', name: 'Persona D', position: 3, points: 3, photos: [] },
      { userId: 'e', name: 'Persona E', position: 5, points: 0, photos: [] },
    ],
  })
  render(<ResultsPage />)

  const podium = await screen.findByRole('region', { name: 'Podio' })
  expect(within(podium).getAllByText('1.º puesto')).toHaveLength(2)
  expect(within(podium).getAllByText('3.º puesto')).toHaveLength(2)
  expect(within(podium).getAllByRole('img')).toHaveLength(2)
  expect(screen.getByRole('rowheader', { name: 'Persona E' })).toBeVisible()
})

it('muestra los ceros sin dar un puesto cuando no hubo votos', async () => {
  vi.mocked(getPublishedResults).mockResolvedValueOnce({
    totalBallots: 0,
    ranking: [{ userId: 'a', name: 'Persona A', position: 1, points: 0, photos: ['/a.png'] }],
  })
  render(<ResultsPage />)

  expect(await screen.findByText(/quedó sin ganador/)).toBeVisible()
  expect(screen.getByRole('cell', { name: 'Sin puesto' })).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Podio' })).toBeNull()
})

it('muestra el estado previo a la publicación', async () => {
  vi.mocked(getPublishedResults).mockResolvedValueOnce(null)
  render(<ResultsPage />)

  expect(await screen.findByText('Sin resultados publicados.')).toBeVisible()
  expect(screen.queryByRole('table')).toBeNull()
})

it('permite recuperar la clasificación con el teclado tras un fallo de red', async () => {
  vi.mocked(getPublishedResults)
    .mockRejectedValueOnce(new Error('Network unavailable'))
    .mockResolvedValueOnce({
      totalBallots: 1,
      ranking: [{ userId: 'a', name: 'Persona A', position: 1, points: 5, photos: [] }],
    })
  const user = userEvent.setup()
  render(<ResultsPage />)

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'No se pudieron cargar los resultados.',
  )
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  await user.tab()
  expect(screen.getByRole('button', { name: 'Reintentar' })).toHaveFocus()
  await user.keyboard('{Enter}')

  const table = await screen.findByRole('table', { name: 'Clasificación' })
  expect(within(table).getByRole('rowheader', { name: 'Persona A' })).toBeVisible()
  expect(within(table).getByRole('cell', { name: '5' })).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
