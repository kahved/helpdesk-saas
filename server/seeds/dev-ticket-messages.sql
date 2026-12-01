BEGIN;

WITH demo_cases (title, description, customer_email, reply_email, reply_role, customer_message, reply_message) AS (
    VALUES
        ('Unable to export reports', 'Reports fail to download as PDF.',
         'emma@example.com', 'alex@example.com', 'agent',
         'The report opens in the browser, but clicking Download PDF does nothing.',
         'Thanks for the details. I reproduced this with the monthly report and am checking the export logs.'),
        ('Account settings not saving', 'Changes to profile settings are lost.',
         'james@example.com', 'james@example.com', 'customer',
         'I changed my display name and clicked Save, but the old name came back after refreshing.',
         'I tried again in a private window and saw the same issue. My notification settings also reverted.'),
        ('Incorrect dashboard statistics', 'Dashboard displays outdated statistics.',
         'emma@example.com', 'daniel@example.com', 'agent',
         'The dashboard still shows yesterday''s totals even after I reload the page.',
         'I cleared the stale dashboard cache and verified that the totals now match the underlying records.'),
        ('Application crashes on startup', 'The application closes immediately after launch.',
         'james@example.com', 'james@example.com', 'customer',
         'The application closes at the splash screen before I can sign in.',
         'Restarting the computer did not help. The crash started right after the latest update.')
), demo_messages AS (
    SELECT ticket.id AS ticket_id, message.sender_id, message.body,
           ticket.created_at + message.delay AS created_at
    FROM demo_cases AS demo
    JOIN users AS customer
        ON customer.email = demo.customer_email AND customer.role = 'customer' AND NOT customer.can_login
    JOIN users AS responder
        ON responder.email = demo.reply_email AND responder.role = demo.reply_role AND NOT responder.can_login
    JOIN LATERAL (
        SELECT id, created_at
        FROM tickets
        WHERE customer_id = customer.id AND title = demo.title AND description = demo.description
        ORDER BY id
        LIMIT 1
    ) AS ticket ON TRUE
    CROSS JOIN LATERAL (
        VALUES
            (customer.id, demo.customer_message, INTERVAL '1 minute'),
            (responder.id, demo.reply_message, INTERVAL '2 minutes')
    ) AS message (sender_id, body, delay)
)
INSERT INTO ticket_messages (ticket_id, sender_id, message, created_at)
SELECT demo.ticket_id, demo.sender_id, demo.body, demo.created_at
FROM demo_messages AS demo
WHERE NOT EXISTS (
    SELECT 1 FROM ticket_messages AS existing
    WHERE existing.ticket_id = demo.ticket_id AND existing.sender_id = demo.sender_id
      AND existing.message = demo.body
);

COMMIT;
