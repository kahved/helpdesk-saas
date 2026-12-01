import { useEffect, useState } from 'react'
import { fetchTicketMessages } from '../api/tickets'
import { priorityLabels, statusLabels } from '../types/ticket'
import type { Ticket, TicketMessage } from '../types/ticket'

type Preview = { status: 'loading' | 'error' } | { status: 'ready'; messages: TicketMessage[] }

function RecentMessages({ id }: { id: number }) {
  const [preview, setPreview] = useState<Preview>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    fetchTicketMessages(id, controller.signal)
      .then((messages) => {
        if (!controller.signal.aborted) {
          setPreview({ status: 'ready', messages: messages.slice(-2).reverse() })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreview({ status: 'error' })
      })

    return () => controller.abort()
  }, [id])

  if (preview.status !== 'ready') {
    return preview.status === 'loading'
      ? <p role="status">Loading messages…</p>
      : <p role="alert">Could not load recent messages.</p>
  }
  if (preview.messages.length === 0) return <p>No messages yet.</p>

  return (
    <ol className="recent-messages" aria-label="Recent messages">
      {preview.messages.map((message) => (
        <li key={message.id}>
          <strong>{message.sender_name}</strong>
          {' · '}
          <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
          <p>{message.message}</p>
        </li>
      ))}
    </ol>
  )
}

export function TicketList({ tickets, isFiltered, onTicketSelect }: {
  tickets: Ticket[]
  isFiltered: boolean
  onTicketSelect: (id: number) => void
}) {
  if (tickets.length === 0) return (
    <p className="notice" role="status">
      {isFiltered ? 'No tickets match this priority.' : 'No support tickets yet.'}
    </p>
  )

  return (
    <ul className="ticket-preview-list">
      {tickets.map((ticket) => (
        <li className="ticket-panel ticket-preview" key={ticket.id}>
          <div className="ticket-preview-heading">
            <div>
              <h2>
                <button className="ticket-title-button" type="button" onClick={() => onTicketSelect(ticket.id)}>
                  {ticket.title}
                </button>
              </h2>
              <span className="ticket-id">#{ticket.id}</span>
            </div>
            <dl className="ticket-preview-meta">
              <div><dt>Customer</dt><dd>{ticket.customer_name}</dd></div>
              <div><dt>Assignee</dt><dd>{ticket.assignee_name ?? 'Unassigned'}</dd></div>
              <div><dt>Status</dt><dd className={`status-${ticket.status}`}>{statusLabels[ticket.status]}</dd></div>
              <div><dt>Priority</dt><dd className={`priority-${ticket.priority}`}>{priorityLabels[ticket.priority]}</dd></div>
            </dl>
          </div>
          <RecentMessages id={ticket.id} />
        </li>
      ))}
    </ul>
  )
}
