import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../src/App'

describe('Concursazo navideño', () => {
  it('muestra el layout básico y la navegación', () => {
    render(<App />)

    expect(screen.getByText(/Concursazo navideño/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /Bienvenidos al Concurso/i })).toBeInTheDocument()
  })

  it('incluye enlaces a las rutas documentadas', () => {
    render(<App />)

    expect(screen.getAllByRole('link', { name: /Galería/i }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: /Votar/i }).length).toBeGreaterThan(0)
  })
})
