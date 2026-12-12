// Builds everything that lands in the transcript.
// Text only ever enters the page through text nodes, never through innerHTML.

export function el(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter((child) => child !== null && child !== undefined && child !== false && child !== ''));
  return node;
}

const transcript = document.querySelector('#transcript');
const MAX_ENTRIES = 400;

export function scrollToEnd() {
  window.scrollTo(0, document.documentElement.scrollHeight);
}

function print(...nodes) {
  transcript.append(...nodes);
  while (transcript.childElementCount > MAX_ENTRIES) transcript.firstElementChild.remove();
  scrollToEnd();
}

export function clear() {
  transcript.replaceChildren();
}

export function plural(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function hidden(glyph, className) {
  const node = el('span', className, glyph);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

export function result(...body) {
  return el('div', 'result', hidden('⎿', 'elbow'), el('div', 'result-body', ...body));
}

function pretty(text) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function wire(trace) {
  return trace.map((exchange) => {
    const status = exchange.status
      ? `${exchange.status} ${exchange.type}, ${exchange.ms} ms`
      : exchange.failure ?? 'no reply';
    return el('div', 'wire',
      el('p', '', `${exchange.method} ${exchange.path}`),
      exchange.requestBody && el('pre', '', pretty(exchange.requestBody)),
      el('p', '', status),
      exchange.responseBody && el('pre', '', pretty(exchange.responseBody).slice(0, 4000)));
  });
}

export function echo(input) {
  print(el('div', 'entry echo', hidden('>'), el('span', '', input)));
}

// A tool-call style block: ● Add(buy milk), with a result hanging under it.
export function block(name, args, body, { tone = 'good', trace = [] } = {}) {
  const title = el('div', 'block-title', el('b', '', name), args ? `(${args})` : '');
  print(
    el('div', 'entry block', hidden('●', `bullet ${tone}`), title),
    result(...body, ...wire(trace)));
}

export function note(text, className = 'dim') {
  print(result(el('p', className, text)));
}

export function failure(message, hint, trace = []) {
  print(result(
    el('p', 'bad', `Error: ${message}`),
    hint && el('p', 'dim', hint),
    ...wire(trace)));
}

const STATUS_LABEL = { pending: 'pending', in_progress: 'in progress', done: 'done' };

export function todoRow(todo) {
  const main = el('span', 'todo-main', el('span', 'todo-text', todo.text));
  if (todo.tag) main.append(' ', el('span', 'todo-tag', `#${todo.tag}`));
  if (todo.priority !== 'medium') {
    main.append(' ', el('span', `todo-pri ${todo.priority}`, `!${todo.priority}`));
  }
  const row = el('li', `todo ${todo.status}`,
    hidden(todo.status === 'done' ? '☒' : '☐', 'todo-box'),
    el('span', 'todo-id', String(todo.id)),
    main);
  main.append(el('span', 'sr-only', ` (${STATUS_LABEL[todo.status]})`));
  return row;
}

export function todoList(todos) {
  return el('ul', '', ...todos.map(todoRow));
}

export function pairs(entries) {
  return el('dl', 'pairs', ...entries.flatMap(([key, value]) => [el('dt', '', key), el('dd', '', value)]));
}

export function todoDetails(todo) {
  const when = (iso) => new Date(iso).toLocaleString();
  return pairs([
    ['status', STATUS_LABEL[todo.status]],
    ['priority', todo.priority],
    ['tag', todo.tag ? `#${todo.tag}` : 'none'],
    ['created', when(todo.createdAt)],
    ['updated', when(todo.updatedAt)],
    ...(todo.completedAt ? [['completed', when(todo.completedAt)]] : []),
  ]);
}

export function bar(part, whole, width = 24) {
  const filled = whole ? Math.round((part / whole) * width) : 0;
  return el('span', 'bar', '█'.repeat(filled), el('span', 'dim', '░'.repeat(width - filled)));
}

export function welcome() {
  const box = el('div', 'welcome',
    el('p', '', hidden('✻ ', 'claude'), 'Welcome to ', el('b', '', 'Terminal Todo'), '!'),
    el('div', 'welcome-body',
      el('p', 'dim', '/help for help, /status for your current setup'),
      el('p', 'dim', `server: ${location.origin}`)));

  const tips = [
    'Type a todo and press Enter to add it',
    'Type / to see every command',
    'Type ! to send a raw HTTP request to your server',
  ];
  print(
    box,
    el('div', 'tips',
      el('p', 'dim', 'Tips for getting started:'),
      el('ol', 'dim tips-list', ...tips.map((tip, i) => el('li', '', `${i + 1}.`, ' ', el('span', '', tip))))));
}
