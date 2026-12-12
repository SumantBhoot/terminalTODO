// The Server-Sent Events connection. SPEC.md, section 7.

const RETRY_MS = 10_000;

const TODO_EVENTS = ['todo.created', 'todo.updated', 'todo.deleted', 'todos.pruned'];
const CLIENT_EVENTS = ['ready', 'presence'];

// onState({ state: 'connecting' | 'live' | 'off', clients, problem })
// onChange(type, data)
export function connect({ onState, onChange }) {
  const status = { state: 'connecting', clients: null, problem: null };
  const report = (patch) => onState({ ...Object.assign(status, patch) });

  function read(event) {
    try {
      return JSON.parse(event.data);
    } catch {
      report({ problem: `the ${event.type} event's data is not valid JSON` });
      return null;
    }
  }

  function open() {
    const source = new EventSource('/api/events');
    report({ state: 'connecting' });

    for (const type of CLIENT_EVENTS) {
      source.addEventListener(type, (event) => {
        const data = read(event);
        if (data) report({ state: 'live', problem: null, clients: data.clients ?? null });
      });
    }

    for (const type of TODO_EVENTS) {
      source.addEventListener(type, (event) => {
        const data = read(event);
        if (data) onChange(type, data);
      });
    }

    source.addEventListener('open', () => report({ state: 'live', problem: null }));

    source.addEventListener('error', () => {
      if (source.readyState === EventSource.CLOSED) {
        // The browser only gives up for good when the reply was not an event stream.
        report({
          state: 'off',
          clients: null,
          problem: '/api/events did not answer 200 with text/event-stream',
        });
        setTimeout(open, RETRY_MS);
      } else {
        report({ state: 'connecting', clients: null, problem: 'the connection dropped' });
      }
    });
  }

  open();
}
