BEGIN;

WITH demo_ticket AS (
    SELECT tickets.id, tickets.created_at, customer.id AS customer_id, agent.id AS agent_id
    FROM tickets
    JOIN users AS customer ON customer.id = tickets.customer_id
    JOIN users AS agent ON agent.id = tickets.assignee_id
    WHERE tickets.title = 'Unable to export reports'
      AND tickets.description = 'Reports fail to download as PDF.'
      AND customer.email = 'emma@example.com' AND customer.role = 'customer' AND NOT customer.can_login
      AND agent.email = 'alex@example.com' AND agent.role = 'agent' AND NOT agent.can_login
    ORDER BY tickets.id
    LIMIT 1
), demo_messages AS (
    SELECT id AS ticket_id, customer_id AS sender_id,
           'The report opens in the browser, but clicking Download PDF does nothing.' AS message,
           created_at + INTERVAL '1 minute' AS created_at
    FROM demo_ticket
    UNION ALL
    SELECT id, agent_id,
           'Thanks for the details. I reproduced this with the monthly report and am checking the export logs.',
           created_at + INTERVAL '2 minutes'
    FROM demo_ticket
)
INSERT INTO ticket_messages (ticket_id, sender_id, message, created_at)
SELECT demo.ticket_id, demo.sender_id, demo.message, demo.created_at
FROM demo_messages AS demo
WHERE NOT EXISTS (
    SELECT 1 FROM ticket_messages AS existing
    WHERE existing.ticket_id = demo.ticket_id AND existing.sender_id = demo.sender_id
      AND existing.message = demo.message
);

COMMIT;