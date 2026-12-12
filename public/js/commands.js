import { PRIORITIES, sendRaw } from './api.js';
import { choose } from './dialog.js';
import { parseFilter, parseIdAndRest, parseIds, parseNewTodo, parseRaw } from './parse.js';
import * as view from './view.js';

const { el, plural } = view;

// Each command gets a context from main.js:
//   api      client bound to this command's abort signal and trace
//   changed  call with an event type and id after a successful write
//   prefill  put text back in the prompt
//   status   the live connection's current status
// and returns nothing. Throwing an ApiError prints it.

const usage = (text) => view.failure(`Usage: ${text}`);
const wired = (ctx, tone) => ({ tone, trace: ctx.api.trace.splice(0) });

let skipDeletePrompt = false;

async function setStatus(ctx, args, name, status) {
  const ids = parseIds(args);
  if (!ids) return usage(`/${name.toLowerCase()} <number> [more numbers]`);
  for (const id of ids) {
    const todo = await ctx.api.update(id, { status });
    ctx.changed('todo.updated', todo);
    view.block(name, String(id), [view.todoList([todo])], wired(ctx));
  }
}

async function add(ctx, args) {
  const body = parseNewTodo(args);
  if (!body.text) return usage('/add <text> [#tag] [!high|!low]');
  const todo = await ctx.api.create(body);
  ctx.changed('todo.created', todo);
  view.block('Add', todo.text, [view.todoList([todo])], wired(ctx));
}

async function patchOne(ctx, name, id, body) {
  const todo = await ctx.api.update(id, body);
  ctx.changed('todo.updated', todo);
  view.block(name, String(id), [view.todoList([todo])], wired(ctx));
}

export const commands = [
  {
    name: 'add',
    args: '<text> [#tag] [!high]',
    about: 'Add a todo (or type it without /add)',
    run: add,
  },
  {
    name: 'list',
    args: '[filters]',
    about: 'List todos: open, doing, done, #tag, !high, sort:priority, any words',
    async run(ctx, args) {
      const { todos, total } = await ctx.api.list(parseFilter(args));
      const summary = `${plural(todos.length, 'todo')} of ${total}`;
      const body = todos.length
        ? [view.todoList(todos), el('p', 'dim', summary)]
        : [el('p', 'dim', total ? `No todos match. ${total} in total.` : 'No todos yet. Type one to add it.')];
      view.block('List', args || 'all', body, wired(ctx));
    },
  },
  {
    name: 'show',
    args: '<number>',
    about: 'Show everything about one todo',
    async run(ctx, args) {
      const parsed = parseIdAndRest(args);
      if (!parsed || parsed.rest) return usage('/show <number>');
      const todo = await ctx.api.get(parsed.id);
      view.block('Show', String(todo.id), [view.todoList([todo]), view.todoDetails(todo)], wired(ctx));
    },
  },
  {
    name: 'start',
    args: '<number>',
    about: 'Mark a todo as in progress',
    run: (ctx, args) => setStatus(ctx, args, 'Start', 'in_progress'),
  },
  {
    name: 'done',
    args: '<number>',
    about: 'Mark a todo as done',
    run: (ctx, args) => setStatus(ctx, args, 'Done', 'done'),
  },
  {
    name: 'reopen',
    args: '<number>',
    about: 'Move a todo back to pending',
    run: (ctx, args) => setStatus(ctx, args, 'Reopen', 'pending'),
  },
  {
    name: 'edit',
    args: '<number> <new text>',
    about: "Change a todo's text",
    async run(ctx, args) {
      const parsed = parseIdAndRest(args);
      if (!parsed) return usage('/edit <number> <new text>');
      if (parsed.rest) return patchOne(ctx, 'Edit', parsed.id, { text: parsed.rest });
      const todo = await ctx.api.get(parsed.id);
      ctx.prefill(`/edit ${todo.id} ${todo.text}`);
      view.note('Change the text below, then press Enter.');
    },
  },
  {
    name: 'priority',
    args: '<number> high|medium|low',
    about: "Change a todo's priority",
    async run(ctx, args) {
      const parsed = parseIdAndRest(args);
      const priority = parsed?.rest.replace(/^!/, '').toLowerCase();
      if (!PRIORITIES.includes(priority)) return usage('/priority <number> high|medium|low');
      await patchOne(ctx, 'Priority', parsed.id, { priority });
    },
  },
  {
    name: 'tag',
    args: '<number> <tag>',
    about: "Change a todo's tag, or use none to remove it",
    async run(ctx, args) {
      const parsed = parseIdAndRest(args);
      const tag = parsed?.rest.replace(/^#/, '').toLowerCase();
      if (!tag) return usage('/tag <number> <tag>, or /tag <number> none');
      await patchOne(ctx, 'Tag', parsed.id, { tag: tag === 'none' ? null : tag });
    },
  },
  {
    name: 'delete',
    args: '<number>',
    about: 'Delete a todo',
    async run(ctx, args) {
      const parsed = parseIdAndRest(args);
      if (!parsed || parsed.rest) return usage('/delete <number>');
      const todo = await ctx.api.get(parsed.id);
      if (!skipDeletePrompt) {
        const answer = await choose({
          title: 'Delete todo',
          body: view.todoList([todo]),
          question: 'Do you want to delete this todo?',
          options: ['Yes', "Yes, and don't ask again until I reload", 'No, keep it (esc)'],
        });
        if (answer === null || answer === 2) return view.note('Kept. Nothing was deleted.');
        skipDeletePrompt = answer === 1;
      }
      await ctx.api.remove(todo.id);
      ctx.changed('todo.deleted', todo);
      view.block('Delete', String(todo.id), [el('p', '', `Deleted "${todo.text}"`)], wired(ctx));
    },
  },
  {
    name: 'prune',
    args: '',
    about: 'Delete every todo that is done',
    async run(ctx) {
      const answer = await choose({
        title: 'Delete done todos',
        question: 'Do you want to delete every todo that is done?',
        options: ['Yes', 'No, keep them (esc)'],
      });
      if (answer !== 0) return view.note('Kept. Nothing was deleted.');
      const deleted = await ctx.api.prune();
      ctx.changed('todos.pruned', { deleted });
      view.block('Prune', 'done', [el('p', '', `Deleted ${plural(deleted.length, 'todo')}`)], wired(ctx));
    },
  },
  {
    name: 'stats',
    args: '',
    about: 'Count todos by status, priority and tag',
    async run(ctx) {
      const stats = await ctx.api.stats();
      const done = stats.byStatus.done ?? 0;
      const tags = Object.entries(stats.byTag);
      view.block('Stats', '', [
        el('p', '', view.bar(done, stats.total), ` ${done} of ${stats.total} done`),
        view.pairs([
          ['today', `${stats.completedToday} completed`],
          ['status', `${stats.byStatus.pending ?? 0} pending, ${stats.byStatus.in_progress ?? 0} in progress, ${done} done`],
          ['priority', PRIORITIES.map((key) => `${stats.byPriority[key] ?? 0} ${key}`).join(', ')],
          ['tags', tags.length ? tags.map(([tag, count]) => `#${tag} ${count}`).join(', ') : 'none'],
        ]),
      ], wired(ctx));
    },
  },
  {
    name: 'status',
    args: '',
    about: 'Check the connection to your server',
    async run(ctx) {
      const { state, clients, problem } = ctx.status();
      let api;
      try {
        api = `working, ${plural((await ctx.api.list()).total, 'todo')}`;
      } catch (error) {
        if (error.name === 'AbortError') throw error;
        api = [error.message, error.hint].filter(Boolean).join('. ');
      }
      const live = { live: 'connected', connecting: 'connecting', off: 'not connected' }[state];
      view.block('Status', '', [view.pairs([
        ['server', location.origin],
        ['api', api],
        ['live updates', problem ? `${live}: ${problem}. SPEC.md, section 7` : live],
        ['sessions', clients === null ? 'unknown' : String(clients)],
      ])], wired(ctx));
    },
  },
  {
    name: 'theme',
    args: '',
    about: 'Switch between dark and light',
    async run() {
      const themes = ['dark', 'light'];
      const current = themes.indexOf(document.documentElement.dataset.theme);
      const answer = await choose({
        title: 'Theme',
        question: 'Which theme looks best in your terminal?',
        options: ['Dark', 'Light'],
        selected: Math.max(current, 0),
      });
      if (answer === null) return view.note('Theme unchanged.');
      document.documentElement.dataset.theme = themes[answer];
      localStorage.setItem('theme', themes[answer]);
      view.note(`Theme set to ${themes[answer]}.`);
    },
  },
  {
    name: 'verbose',
    args: '',
    about: 'Show or hide the HTTP exchange behind each command (ctrl+o)',
    run: (ctx) => ctx.toggleVerbose(),
  },
  {
    name: 'clear',
    args: '',
    about: 'Clear the screen (ctrl+l)',
    run() {
      view.clear();
      view.welcome();
    },
  },
  {
    name: 'help',
    args: '',
    about: 'Show every command',
    run() {
      view.block('Help', '', [
        view.pairs(commands.map((command) => [`/${command.name} ${command.args}`.trim(), command.about])),
        el('p', 'dim', 'Todos: buy oat milk #home !high'),
        el('p', 'dim', 'Raw HTTP: ! PATCH /api/todos/1 {"status":"done"}'),
      ], { tone: 'claude' });
    },
  },
];

export function suggest(input) {
  const match = input.match(/^\/(\w*)$/);
  return match ? commands.filter((command) => command.name.startsWith(match[1].toLowerCase())) : [];
}

async function runRaw(ctx, input) {
  const request = parseRaw(input);
  if (request.problem) return view.failure(request.problem);
  const reply = await sendRaw(request, ctx.signal);
  let body = reply.text;
  if (body === null) {
    body = '(event stream: headers received, connection closed by this prompt)';
  } else {
    try {
      body = JSON.stringify(JSON.parse(body), null, 2);
    } catch {
      body = body.slice(0, 4000) || '(empty body)';
    }
  }
  view.block(request.method, request.path, [
    el('p', reply.status < 400 ? 'good' : 'bad', `${reply.status} ${reply.statusText}, ${reply.ms} ms`),
    el('pre', 'dim', reply.headers.map(([key, value]) => `${key}: ${value}`).join('\n')),
    el('pre', '', body),
  ], { tone: reply.status < 400 ? 'good' : 'bad' });
  if (request.method !== 'GET') ctx.refresh();
}

export async function run(ctx, input) {
  if (input.startsWith('!')) return runRaw(ctx, input.slice(1));
  if (!input.startsWith('/')) return add(ctx, input);
  const [, name, args] = input.match(/^\/(\S*)\s*([\s\S]*)$/);
  const command = commands.find((candidate) => candidate.name === name.toLowerCase());
  if (!command) return view.failure(`Unknown command: /${name}`, 'Type /help to see every command.');
  return command.run(ctx, args.trim());
}
