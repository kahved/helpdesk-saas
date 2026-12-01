import { useEffect, useState } from "react";
import { fetchTickets } from "./api/tickets";
import { TicketTable } from "./components/TicketTable";
import { TicketDetailView } from "./components/TicketDetailView";
import { TicketList } from "./components/TicketList";
import { priorityLabels } from "./types/ticket";
import type { Ticket } from "./types/ticket";
import "./App.css";

type TicketListState =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "ready"; tickets: Ticket[] };

function App() {
    const [state, setState] = useState<TicketListState>({ status: "loading" });
    const [view, setView] = useState<"overview" | "tickets">("overview");
    const [attempt, setAttempt] = useState(0);
    const [listPriority, setListPriority] = useState("all");
    const [selectedPriority, setSelectedPriority] = useState("all");
    const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
    useEffect(() => {
        const controller = new AbortController();

        fetchTickets(controller.signal)
            .then((tickets) => {
                if (!controller.signal.aborted)
                    setState({ status: "ready", tickets });
            })
            .catch((error: unknown) => {
                if (controller.signal.aborted) return;
                const message =
                    error instanceof Error
                        ? error.message
                        : "An unexpected error occurred.";
                setState({ status: "error", message });
            });

        return () => controller.abort();
    }, [attempt]);

    function retry() {
        setState({ status: "loading" });
        setAttempt((current) => current + 1);
    }

    return (
        <div className="app-shell">
            <aside className="sidebar" aria-label="Helpdesk">
                <div className="profile-placeholder" role="img" aria-label="Profile placeholder">
                    <span aria-hidden="true">HD</span>
                </div>
                <nav className="sidebar-nav" aria-label="Workspace">
                    <button type="button" className="sidebar-link" aria-label="Overview" title="Overview"
                        aria-pressed={view === "overview"} onClick={() => { setView("overview"); setSelectedTicketId(null); }}>
                        <span className="overview-icon" aria-hidden="true" />
                        <span className="sidebar-label">Overview</span>
                    </button>
                    <button type="button" className="sidebar-link" aria-label="Tickets" title="Tickets"
                        aria-pressed={view === "tickets"} onClick={() => {
                            setView("tickets");
                            setSelectedTicketId(null);
                        }}>
                        <span className="tickets-icon" aria-hidden="true" />
                        <span className="sidebar-label">Tickets</span>
                    </button>
                </nav>
            </aside>
            <main className="ticket-page" id="overview">
                {view === "tickets" ? (
                    <header className="ticket-list-bar">
                        <h1>Ticket list</h1>
                        {selectedTicketId === null && (
                            <label className="ticket-list-filter">
                                <span>Priority</span>
                                <select value={listPriority} onChange={(event) => setListPriority(event.target.value)}>
                                    <option value="all">All priorities</option>
                                    {Object.entries(priorityLabels).map(([priority, label]) => (
                                        <option key={priority} value={priority}>{label}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                    </header>
                ) : (
                    <h1>Support tickets</h1>
                )}
                {view === "overview" && <p className="intro">Manage customer support requests.</p>}
                {state.status === "loading" && (
                    <p className="notice" role="status">
                        Loading tickets…
                    </p>
                )}
                {state.status === "error" && (
                    <div className="notice">
                        <p role="alert">{state.message}</p>
                        <button type="button" onClick={retry}>
                            Try again
                        </button>
                    </div>
                )}
                {state.status === "ready" && (
                    <>
                        {view === "overview" && <dl className="summary">
                            <div>
                                <dt>Total tickets</dt>
                                <dd>{state.tickets.length}</dd>
                            </div>
                            <div>
                                <dt>Open</dt>
                                <dd>
                                    {
                                        state.tickets.filter(
                                            (ticket) =>
                                                ticket.status === "open",
                                        ).length
                                    }
                                </dd>
                            </div>
                            <div>
                                <dt>Resolved</dt>
                                <dd>
                                    {
                                        state.tickets.filter(
                                            (ticket) =>
                                                ticket.status === "resolved",
                                        ).length
                                    }
                                </dd>
                            </div>
                            <div>
                                <dt>Unassigned</dt>
                                <dd>
                                    {
                                        state.tickets.filter(
                                            (ticket) =>
                                                ticket.assignee_name === null,
                                        ).length
                                    }
                                </dd>
                            </div>
                        </dl>}
                        {selectedTicketId !== null ? (
                            <TicketDetailView
                                key={selectedTicketId}
                                id={selectedTicketId}
                                onBack={() => setSelectedTicketId(null)}
                            />
                        ) : view === "tickets" ? (
                            <TicketList
                                tickets={listPriority === "all"
                                    ? state.tickets
                                    : state.tickets.filter((ticket) => ticket.priority === listPriority)}
                                isFiltered={listPriority !== "all"}
                                onTicketSelect={setSelectedTicketId}
                            />
                        ) : (
                            <TicketTable
                                tickets={
                                    selectedPriority === "all"
                                        ? state.tickets
                                        : state.tickets.filter(
                                              (ticket) =>
                                                  ticket.priority === selectedPriority,
                                          )
                                }
                                selectedPriority={selectedPriority}
                                onPriorityChange={setSelectedPriority}
                                onTicketSelect={setSelectedTicketId}
                            />
                        )}
                    </>
                )}
            </main>
        </div>
    );
}

export default App;
