// Turns typed text into request data. No DOM and no network in here.

const TAG = /^#([a-z0-9-]{1,20})$/i;
const PRIORITY = /^!(high|medium|low)$/i;

const words = (text) => text.trim().split(/\s+/).filter(Boolean);

// "buy oat milk #home !high" -> { text: 'buy oat milk', tag: 'home', priority: 'high' }
export function parseNewTodo(input) {
  const todo = {};
  const rest = [];
  for (const word of words(input)) {
    const tag = word.match(TAG);
    const priority = word.match(PRIORITY);
    if (tag) todo.tag = tag[1].toLowerCase();
    else if (priority) todo.priority = priority[1].toLowerCase();
    else rest.push(word);
  }
  return { text: rest.join(' '), ...todo };
}

const STATUS_WORDS = {
  open: 'pending,in_progress',
  pending: 'pending',
  doing: 'in_progress',
  done: 'done',
};

// "open #home !high sort:priority milk" -> query params for GET /api/todos
export function parseFilter(input) {
  const query = {};
  const rest = [];
  for (const word of words(input)) {
    const lower = word.toLowerCase();
    const tag = word.match(TAG);
    const priority = word.match(PRIORITY);
    const sort = word.match(/^sort:(\w+)$/i);
    const order = lower.match(/^order:(asc|desc)$/);
    if (Object.hasOwn(STATUS_WORDS, lower)) query.status = STATUS_WORDS[lower];
    else if (tag) query.tag = tag[1].toLowerCase();
    else if (priority) query.priority = priority[1].toLowerCase();
    else if (sort) query.sort = sort[1];
    else if (order) query.order = order[1];
    else if (lower !== 'all') rest.push(word);
  }
  if (rest.length) query.q = rest.join(' ');
  return query;
}

// "3 4" -> [3, 4]; null when anything is not a todo number.
export function parseIds(input) {
  const parts = words(input);
  if (!parts.length || !parts.every((part) => /^[1-9]\d{0,14}$/.test(part))) return null;
  return [...new Set(parts.map(Number))];
}

// "3 new text here" -> { id: 3, rest: 'new text here' }
export function parseIdAndRest(input) {
  const match = input.trim().match(/^([1-9]\d{0,14})(?:\s+([\s\S]*))?$/);
  return match ? { id: Number(match[1]), rest: (match[2] ?? '').trim() } : null;
}

// "POST /api/todos --type text/plain {...}" -> request parts, or { problem }
export function parseRaw(input) {
  const match = input.trim().match(/^([a-z]+)\s+(\S+)(?:\s+--type\s+(\S+))?(?:\s+([\s\S]+))?$/i);
  if (!match) return { problem: 'Usage: ! METHOD /path [--type media/type] [body]' };
  const [, verb, path, type, body] = match;
  const method = verb.toUpperCase();
  if (!/^\/(?![/\\])/.test(path)) return { problem: 'The path must start with a single /' };
  if (body && (method === 'GET' || method === 'HEAD')) {
    return { problem: `Browsers cannot send a body with ${method}` };
  }
  return { method, path, type, body };
}
