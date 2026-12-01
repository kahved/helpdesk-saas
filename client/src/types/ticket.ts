export interface Ticket {
  id: number
  title: string
  customer_name: string
  assignee_name: string | null
  status: 'open' | 'in_progress' | 'waiting_for_customer' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  created_at: string
}

export interface TicketDetail extends Ticket {
  description: string
}

export interface TicketMessage {
  id: number
  message: string
  sender_name: string
  sender_role: 'customer' | 'agent' | 'admin'
  created_at: string
}

export const statusLabels: Record<Ticket['status'], string> = {
  open: 'Open',
  in_progress: 'In progress',
  waiting_for_customer: 'Waiting for customer',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const priorityLabels: Record<Ticket['priority'], string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}
