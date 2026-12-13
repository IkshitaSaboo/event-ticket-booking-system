import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'

describe('Frontend testing setup', () => {
  it('renders a component successfully', () => {
    render(<h1>Event Ticket Booking System</h1>)

    expect(
      screen.getByRole('heading', {
        name: 'Event Ticket Booking System',
      })
    ).toBeInTheDocument()
  })
})