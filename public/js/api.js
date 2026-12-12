// Every HTTP request the app makes goes through this file.
// When a reply does not match SPEC.md, the error says what was wrong and which section to read.

export const STATUSES = ['pending', 'in_progress', 'done'];
export const PRIORITIES = ['high', 'medium', 'low'];

export class ApiError extends Error {
  constructor(message, { hint, code } = {}) {
    super(message);
    this.name = 'ApiError';
    this.hint = hint;
    this.code = code;
  }
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function todoProblem(todo) {
  if (!isObject(todo)) return 'it is not an object';
  if (!Number.isInteger(todo.id) || todo.id < 1) return '`id` is not a positive integer';
  if (typeof todo.text !== 'string') return '`text` is not a string';
  if (!STATUSES.includes(todo.status)) return `\`status\` is not one of ${STATUSES.join(', ')}`;
  if (!PRIORITIES.includes(todo.priority)) return `\`priority\` is not one of ${PRIORITIES.join(', ')}`;
  if (todo.tag !== null && typeof todo.tag !== 'string') return '`tag` is neither a string nor null';
  for (const key of ['createdAt', 'updatedAt']) {
    if (typeof todo[key] !== 'string' || Number.isNaN(Date.parse(todo[key]))) {
      return `\`${key}\` is not an ISO date string`;
    }
  }
  if (todo.completedAt !== null &&
      (typeof todo.completedAt !== 'string' || Number.isNaN(Date.parse(todo.completedAt)))) {
    return '`completedAt` is neither null nor an ISO date string';
  }
  return null;
}

export const isTodo = (value) => todoProblem(value) === null;

// trace: an array this client pushes every exchange onto, shown by Ctrl+O.
export function createClient({ signal, trace = [] } = {}) {
  async function send(method, path, { body, expect, section }) {
    const label = `${method} ${path}`;
    const bad = (problem) =>
      new ApiError(`${label}: ${problem}`, { hint: `SPEC.md, section ${section}` });

    const exchange = { method, path, requestBody: body === undefined ? null : JSON.stringify(body) };
    const started = performance.now();
    trace.push(exchange);

    let response;
    let text;
    try {
      response = await fetch(path, {
        method,
        signal,
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: exchange.requestBody ?? undefined,
      });
      text = await response.text();
    } catch (error) {
      if (error.name === 'AbortError') throw error;
      exchange.failure = error.message;
      throw new ApiError(`No reply from ${location.origin}`, {
        hint: 'Check that your server is running and that this route ends its response.',
        code: 'NETWORK',
      });
    }

    const type = response.headers.get('content-type') ?? 'no Content-Type';
    Object.assign(exchange, {
      status: response.status,
      type,
      responseBody: text,
      ms: Math.round(performance.now() - started),
    });

    if (response.status === 204) {
      if (expect !== 204) throw bad(`got 204, expected ${expect}`);
      return null;
    }

    if (!type.toLowerCase().startsWith('application/json')) {
      throw bad(`got ${response.status} with ${type}, expected application/json`);
    }

    let json;
    try {
      json = JSON.parse(text);
    } catch {
      throw bad(`got ${response.status}, but the body is not valid JSON`);
    }

    if (!response.ok) {
      if (!isObject(json?.error) || typeof json.error.message !== 'string') {
        throw new ApiError(`${label}: got ${response.status} without an \`error.message\``, {
          hint: 'SPEC.md, section 5.2',
        });
      }
      throw new ApiError(json.error.message, {
        code: json.error.code,
        hint: json.error.code === 'NOT_FOUND' && !/\/api\/todos\/\d+/.test(path)
          ? `SPEC.md, section ${section}`
          : undefined,
      });
    }

    if (response.status !== expect) throw bad(`got ${response.status}, expected ${expect}`);
    return { json, bad };
  }

  async function one(method, path, options) {
    const { json, bad } = await send(method, path, options);
    const problem = todoProblem(json?.todo);
    if (problem) throw bad(`the reply's \`todo\` is wrong: ${problem}`);
    return json.todo;
  }

  return {
    trace,

    async list(query = {}) {
      const params = new URLSearchParams(query);
      const path = params.size ? `/api/todos?${params}` : '/api/todos';
      const { json, bad } = await send('GET', path, { expect: 200, section: '6.1' });
      if (!Array.isArray(json?.todos)) throw bad('the reply has no `todos` array');
      for (const todo of json.todos) {
        const problem = todoProblem(todo);
        if (problem) throw bad(`a todo in the reply is wrong: ${problem}`);
      }
      if (!Number.isInteger(json.total)) throw bad('the reply has no whole-number `total`');
      return json;
    },

    get: (id) => one('GET', `/api/todos/${id}`, { expect: 200, section: '6.2' }),
    create: (body) => one('POST', '/api/todos', { body, expect: 201, section: '6.3' }),
    update: (id, body) => one('PATCH', `/api/todos/${id}`, { body, expect: 200, section: '6.4' }),
    remove: (id) => send('DELETE', `/api/todos/${id}`, { expect: 204, section: '6.5' }),

    async prune() {
      const { json, bad } = await send('DELETE', '/api/todos?status=done', { expect: 200, section: '6.6' });
      if (!Array.isArray(json?.deleted)) throw bad('the reply has no `deleted` array');
      return json.deleted;
    },

    async stats() {
      const { json, bad } = await send('GET', '/api/stats', { expect: 200, section: '6.7' });
      for (const key of ['byStatus', 'byPriority', 'byTag']) {
        if (!isObject(json?.[key])) throw bad(`the reply has no \`${key}\` object`);
      }
      for (const key of ['total', 'completedToday']) {
        if (!Number.isInteger(json[key])) throw bad(`the reply has no whole-number \`${key}\``);
      }
      return json;
    },
  };
}

// The "!" prompt mode: send exactly what was typed and report exactly what came back.
export async function sendRaw({ method, path, type, body }, signal) {
  const started = performance.now();
  // Its own controller, so an endless stream can be dropped once its headers are in.
  const controller = new AbortController();
  const stop = () => controller.abort();
  signal.addEventListener('abort', stop, { once: true });
  if (signal.aborted) stop();
  try {
    const response = await fetch(path, {
      method,
      signal: controller.signal,
      cache: 'no-store',
      redirect: 'manual',
      headers: body ? { 'Content-Type': type ?? 'application/json' } : {},
      body: body || undefined,
    });
    const streaming = (response.headers.get('content-type') ?? '').startsWith('text/event-stream');
    const text = streaming ? null : await response.text();
    if (streaming) controller.abort();
    return {
      status: response.status,
      statusText: response.statusText,
      headers: [...response.headers],
      text,
      ms: Math.round(performance.now() - started),
    };
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(`${method} ${path}: ${error.message}`, {
      hint: 'Check that your server is running and that this route ends its response.',
    });
  } finally {
    signal.removeEventListener('abort', stop);
  }
}
