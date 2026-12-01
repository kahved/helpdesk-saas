import { useEffect, useState } from 'react'
import { fetchTicketDetail, fetchTicketMessages } from '../api/tickets'
import type { TicketDetail, TicketMessage } from '../types/ticket'

type MessagesState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; messages: TicketMessage[] }

function TicketMessageHistory({ id }: { id: number }) {
  const [state, setState] = useState<MessagesState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetchTicketMessages(id, controller.signal)
      .then((messages) => {
        if (!controller.signal.aborted) setState({ status: 'ready', messages })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'Could not load message history.'
        setState({ status: 'error', message })
      })
    return () => controller.abort()
  }, [id])

  return (
    <section className="ticket-message-history" aria-labelledby="ticket-message-heading">
      <h3 id="ticket-message-heading">Message history</h3>
      {state.status === 'loading' && <p role="status">Loading messages…</p>}
      {state.status === 'error' && <p className="ticket-detail-error" role="alert">{state.message}</p>}
      {state.status === 'ready' && (state.messages.length === 0 ? (
        <p role="status">No messages yet.</p>
      ) : (
        <ol>
          {state.messages.map((message) => (
            <li key={message.id}>
              <strong>{message.sender_name}</strong> ({message.sender_role}) ·{' '}
              <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
              <p>{message.message}</p>
            </li>
          ))}
        </ol>
      ))}
    </section>
  )
}

type DetailState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; ticket: TicketDetail }

export function TicketDetailView({ id, onBack }: { id: number; onBack: () => void }) {
  const [state, setState] = useState<DetailState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    fetchTicketDetail(id, controller.signal)
      .then((ticket) => {
        if (controller.signal.aborted) return
        setState(ticket === null ? { status: 'not-found' } : { status: 'ready', ticket })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'An unexpected error occurred.'
        setState({ status: 'error', message })
      })

    return () => controller.abort()
  }, [id])

  return (
    <section className="ticket-panel ticket-detail" aria-labelledby="ticket-detail-heading">
      <div className="panel-heading">
        <h2 id="ticket-detail-heading">Ticket #{id}</h2>
        <button className="ticket-back-button" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span> Back to tickets
        </button>
      </div>
      <div className="ticket-detail-body">
        {state.status === 'loading' && <p role="status">Loading ticket details…</p>}
        {state.status === 'not-found' && <p role="status">Ticket not found.</p>}
        {state.status === 'error' && <p className="ticket-detail-error" role="alert">{state.message}</p>}
        {state.status === 'ready' && (
          <>
            <h3>{state.ticket.title}</h3>
            <p className="ticket-description">{state.ticket.description}</p>
            <dl className="ticket-details-grid">
              <div>
                <dt>Customer</dt>
                <dd>{state.ticket.customer_name}</dd>
              </div>
              <div>
                <dt>Assignee</dt>
                <dd>{state.ticket.assignee_name ?? 'Unassigned'}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd className={`status-${state.ticket.status}`}>{state.ticket.status.replaceAll('_', ' ')}</dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd className={`priority-${state.ticket.priority}`}>{state.ticket.priority}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd><time dateTime={state.ticket.created_at}>{new Date(state.ticket.created_at).toLocaleString()}</time></dd>
              </div>
            </dl>
            <TicketMessageHistory key={state.ticket.id} id={state.ticket.id} />
          </>
        )}
      </div>
    </section>
  )
}