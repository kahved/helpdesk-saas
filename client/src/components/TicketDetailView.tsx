import { useEffect, useState } from 'react'
import { fetchTicketDetail } from '../api/tickets'
import type { TicketDetail } from '../types/ticket'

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
          </>
        )}
      </div>
    </section>
  )
}