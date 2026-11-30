import type { Ticket, TicketDetail, TicketMessage } from '../types/ticket'

const statuses: readonly Ticket['status'][] = [
  'open', 'in_progress', 'waiting_for_customer', 'resolved', 'closed',
]
const priorities: readonly Ticket['priority'][] = ['low', 'medium', 'high', 'urgent']

function isTicket(value: unknown): value is Ticket {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const ticket: Record<string, unknown> = value as Record<string, unknown>

  return (
    typeof ticket.id === 'number' &&
    Number.isInteger(ticket.id) &&
    typeof ticket.title === 'string' &&
    typeof ticket.customer_name === 'string' &&
    (typeof ticket.assignee_name === 'string' || ticket.assignee_name === null) &&
    statuses.some((status) => status === ticket.status) &&
    priorities.some((priority) => priority === ticket.priority) &&
    typeof ticket.created_at === 'string' &&
    isSerializedDate(ticket.created_at)
  )
}

function isSerializedDate(value: string): boolean {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}

export async function fetchTickets(signal: AbortSignal): Promise<Ticket[]> {
  const response = await fetch('/api/tickets', { signal })

  if (!response.ok) {
    throw new Error(`Could not load support tickets (HTTP ${response.status}).`)
  }

  const data: unknown = await response.json()

  if (!Array.isArray(data) || !data.every(isTicket)) {
    throw new Error('The support tickets API returned an invalid response.')
  }

  return data
}

function isTicketDetail(value: unknown): value is TicketDetail {
  return isTicket(value) && 'description' in value && typeof value.description === 'string'
}

function isTicketMessage(value: unknown): value is TicketMessage {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const message = value as Record<string, unknown>
  return typeof message.id === 'number' && Number.isInteger(message.id) &&
    typeof message.message === 'string' && typeof message.sender_name === 'string' &&
    (message.sender_role === 'customer' || message.sender_role === 'agent' || message.sender_role === 'admin') &&
    typeof message.created_at === 'string' && isSerializedDate(message.created_at)
}

export async function fetchTicketMessages(id: number, signal: AbortSignal): Promise<TicketMessage[]> {
  const response = await fetch(`/api/tickets/${id}/messages`, { signal })
  if (!response.ok) {
    throw new Error(`Could not load message history (HTTP ${response.status}).`)
  }
  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isTicketMessage)) {
    throw new Error('The message history API returned an invalid response.')
  }
  return data
}

export async function fetchTicketDetail(id: number, signal: AbortSignal): Promise<TicketDetail | null> {
  const response = await fetch(`/api/tickets/${id}`, { signal })

  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Could not load ticket details (HTTP ${response.status}).`)
  }

  const data: unknown = await response.json()
  if (!isTicketDetail(data) || data.id !== id) {
    throw new Error('The ticket details API returned an invalid response.')
  }

  return data
}
