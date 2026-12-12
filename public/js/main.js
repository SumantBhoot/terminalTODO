import { createClient, isTodo } from './api.js';
import { run } from './commands.js';
import { connect } from './live.js';
import { createPrompt } from './prompt.js';
import * as view from './view.js';

const { el, plural } = view;

const pinned = document.querySelector('#pinned');
const promptForm = document.querySelector('#prompt');
const footerLeft = document.querySelector('#footer-left');
const footerRight = document.querySelector('#footer-right');

const PINNED_ROWS = 10;
const FRAMES = ['·', '✢', '✶', '✻', '✽', '✻', '✶', '✢'];
const VERBS = ['Noodling', 'Pondering', 'Tallying', 'Jotting', 'Percolating', 'Scribbling', 'Ruminating'];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const VIEWS = [
  { label: null, query: {} },
  { label: 'showing open todos', query: { status: 'pending,in_progress' } },
  { label: 'showing done todos', query: { status: 'done' } },
];

let viewIndex = 0;
let rawMode = false;
let running = null; // { controller } while a command runs
let live = { state: 'connecting', clients: null, problem: null };
let list = null; // last reply from GET /api/todos
let listError = null;

/* ---------- Pinned list ---------- */

const activity = el('div', 'activity idle');
const listSlot = el('div');
pinned.append(activity, listSlot);

function paintActivity(glyph, text, idle) {
  activity.className = idle ? 'activity idle' : 'activity';
  const mark = el('span', '', glyph);
  mark.setAttribute('aria-hidden', 'true');
  activity.replaceChildren(mark, el('span', '', text));
}

function idleActivity() {
  if (listError) return paintActivity('✻', 'Todos not loaded', true);
  if (!list) return paintActivity('✻', 'Loading todos…', true);
  const doing = list.todos.find((todo) => todo.status === 'in_progress');
  if (doing) return paintActivity('✻', `${doing.text}…`, false);
  const count = viewIndex === 0 ? plural(list.total, 'todo') : `${list.todos.length} of ${plural(list.total, 'todo')}`;
  paintActivity('✻', list.total ? count : 'No todos yet. Type one below and press Enter.', true);
}

function paintList() {
  if (!running) idleActivity();
  if (listError) {
    listSlot.replaceChildren(view.result(
      el('p', 'bad', listError.message),
      listError.hint && el('p', 'dim', listError.hint)));
  } else if (list?.todos.length) {
    const extra = list.todos.length - PINNED_ROWS;
    listSlot.replaceChildren(view.result(
      view.todoList(list.todos.slice(0, PINNED_ROWS)),
      extra > 0 && el('p', 'dim', `… +${extra} more (/list to see all)`)));
  } else {
    listSlot.replaceChildren();
  }
}

// Only the newest reply counts, however the replies are ordered on the way back.
let refreshId = 0;
async function refresh() {
  const id = ++refreshId;
  try {
    const reply = await createClient().list(VIEWS[viewIndex].query);
    if (id !== refreshId) return;
    list = reply;
    listError = null;
  } catch (error) {
    if (id !== refreshId) return;
    listError = error;
  }
  paintList();
}

let refreshTimer = null;
function refreshSoon() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, 40);
}

/* ---------- Footer ---------- */

function paintFooter() {
  const { label } = VIEWS[viewIndex];
  if (rawMode) {
    footerLeft.replaceChildren(el('span', 'rawmode', '! for raw HTTP mode'));
  } else if (label) {
    footerLeft.replaceChildren(el('span', 'mode', `⏵⏵ ${label}`), ' (shift+tab to cycle)');
  } else {
    footerLeft.replaceChildren('? for shortcuts');
  }

  const sessions = live.clients === null ? '' : `, ${plural(live.clients, 'session')}`;
  const [tone, text] = {
    live: ['good', `live${sessions}`],
    connecting: ['warn', 'connecting'],
    off: ['bad', 'live updates off (/status)'],
  }[live.state];
  footerRight.replaceChildren(el('span', tone, '● '), text);
}

/* ---------- Live events ---------- */

// Our own writes come back as events too. Remember them so they are not announced twice.
const own = new Set();
let waiting = [];

const eventKey = (type, data) => {
  if (type === 'todos.pruned') return `${type}:${data.deleted}`;
  return type === 'todo.deleted' ? `${type}:${data.id}` : `${type}:${data.id}:${data.updatedAt}`;
};

function remember(type, data) {
  if (live.state === 'live') own.add(eventKey(type, data));
  if (own.size > 200) own.delete(own.values().next().value);
  refreshSoon();
}

function announce(type, data) {
  const problem = type === 'todos.pruned'
    ? !Array.isArray(data.deleted) && 'has no `deleted` array'
    : !isTodo(data.todo) && 'has no valid `todo`';
  if (problem) return view.failure(`The ${type} event ${problem}`, 'SPEC.md, section 7.2');

  refreshSoon();
  if (own.delete(eventKey(type, data.todo ?? data))) return;

  if (type === 'todos.pruned') {
    view.block('Live', 'pruned', [el('p', '', `Deleted ${plural(data.deleted.length, 'todo')}`)], { tone: 'permission' });
  } else {
    view.block('Live', type.replace('todo.', ''), [view.todoList([data.todo])], { tone: 'permission' });
  }
}

function flushEvents() {
  const events = waiting;
  waiting = [];
  for (const [type, data] of events) announce(type, data);
}

/* ---------- Running commands ---------- */

function startSpinner() {
  const verb = VERBS[Math.floor(Math.random() * VERBS.length)];
  const started = Date.now();
  let frame = 0;
  const paint = () => {
    // While a question is on screen, nothing is loading.
    if (promptForm.hidden) return idleActivity();
    const glyph = reducedMotion.matches ? '✻' : FRAMES[frame++ % FRAMES.length];
    const seconds = Math.floor((Date.now() - started) / 1000);
    paintActivity(glyph, `${verb}… (${seconds}s, esc to interrupt)`, false);
  };
  // Quick replies never show the spinner, so it does not flicker on localhost.
  let interval = null;
  const delay = setTimeout(() => {
    paint();
    interval = setInterval(paint, 120);
  }, 150);
  return () => {
    clearTimeout(delay);
    clearInterval(interval);
  };
}

async function execute(text) {
  const controller = new AbortController();
  const api = createClient({ signal: controller.signal });
  running = { controller };
  const stopSpinner = startSpinner();
  try {
    await run({
      api,
      signal: controller.signal,
      changed: remember,
      refresh: refreshSoon,
      prefill: (value) => prompt.setText(value),
      status: () => live,
      toggleVerbose,
    }, text);
  } catch (error) {
    if (error.name === 'AbortError') {
      view.note('Interrupted by you', 'bad');
      refreshSoon();
    } else {
      if (error.name !== 'ApiError') console.error(error);
      view.failure(error.message, error.hint, api.trace.splice(0));
    }
  } finally {
    stopSpinner();
    running = null;
    flushEvents();
    paintList();
    view.scrollToEnd();
  }
}

function toggleVerbose() {
  const on = document.body.classList.toggle('verbose');
  view.note(on ? 'HTTP details shown (ctrl+o to hide)' : 'HTTP details hidden (ctrl+o to show)');
}

/* ---------- Boot ---------- */

if (localStorage.getItem('theme') === 'light') document.documentElement.dataset.theme = 'light';

view.clear();
view.welcome();

const prompt = createPrompt({
  onSubmit(text) {
    if (running) return false;
    view.echo(text);
    // Start on the next tick, after the prompt has cleared itself.
    queueMicrotask(() => execute(text));
    return true;
  },
  onEscape() {
    if (!running) return false;
    running.controller.abort();
    return true;
  },
  onCycle() {
    viewIndex = (viewIndex + 1) % VIEWS.length;
    paintFooter();
    refresh();
  },
  onVerbose: toggleVerbose,
  onClear() {
    view.clear();
    view.welcome();
  },
  onMode(raw) {
    rawMode = raw;
    paintFooter();
  },
});

paintFooter();
paintList();
refresh();

connect({
  onState(next) {
    const cameBack = next.state === 'live' && live.state !== 'live';
    live = next;
    paintFooter();
    // Anything that changed while the stream was down was never sent to us.
    if (cameBack) refreshSoon();
  },
  onChange(type, data) {
    // An event can beat the reply to the request that caused it.
    if (running) waiting.push([type, data]);
    else announce(type, data);
  },
});
