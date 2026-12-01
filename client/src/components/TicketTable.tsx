import type { Ticket } from '../types/ticket'

const statusLabels: Record<Ticket['status'], string> = {
  open: 'Open',
  in_progress: 'In progress',
  waiting_for_customer: 'Waiting for customer',
  resolved: 'Resolved',
  closed: 'Closed',
}

const priorityLabels: Record<Ticket['priority'], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

export function TicketTable(
  { tickets, selectedPriority, onPriorityChange, onTicketSelect }:
 {
  tickets: Ticket[];
  selectedPriority: string;
  onPriorityChange: (priority: string) => void;
  onTicketSelect: (id: number) => void;
}
) {
  return (
    <section className="ticket-panel" aria-labelledby="ticket-heading">
      <div className="panel-heading ticket-toolbar">
        <h2 id="ticket-heading">All tickets</h2>
        <span className="result-count">
          {tickets.length} {tickets.length === 1 ? 'result' : 'results'}
        </span>
        <div className="ticket-filter">
          <label htmlFor="priority-filter">Priority</label>
          <select id="priority-filter" name="priority-filter" value={selectedPriority} onChange={(event) => onPriorityChange(event.target.value)}>
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
      </div>
      {tickets.length === 0 ? (
        <p className="notice" role="status">No tickets match this filter.</p>
      ) : (
        <div className="table-container" role="region" aria-labelledby="ticket-heading" tabIndex={0}>
          <table aria-labelledby="ticket-heading">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Customer</th>
                <th scope="col">Assignee</th>
                <th scope="col">Status</th>
                <th scope="col">Priority</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <th scope="row">
                    <button className="ticket-title-button" type="button" onClick={() => onTicketSelect(ticket.id)}>
                      {ticket.title}
                    </button>
                    <span className="ticket-id">#{ticket.id}</span>
                  </th>
                  <td>{ticket.customer_name}</td>
                  <td>{ticket.assignee_name ?? 'Unassigned'}</td>
                  <td className={`status-${ticket.status}`}>{statusLabels[ticket.status]}</td>
                  <td className={`priority-${ticket.priority}`}>{priorityLabels[ticket.priority]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
