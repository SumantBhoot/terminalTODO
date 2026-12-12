import { suggest } from './commands.js';
import { el, scrollToEnd } from './view.js';

const form = document.querySelector('#prompt');
const glyph = document.querySelector('#prompt-glyph');
const input = document.querySelector('#input');
const menu = document.querySelector('#menu');
const shortcuts = document.querySelector('#shortcuts');

const MENU_SIZE = 8;

const SHORTCUTS = [
  '/ for commands', '! for raw HTTP', 'enter to run',
  'tab to complete a command', '↑ ↓ for history', 'shift+tab to change the view',
  'esc to clear or interrupt', 'ctrl+o for HTTP details', 'ctrl+l to clear the screen',
];

// handlers: onSubmit(text) -> boolean accepted, onEscape() -> boolean handled,
//           onCycle(), onVerbose(), onClear(), onMode(raw)
export function createPrompt(handlers) {
  let raw = false;
  let items = [];
  let selected = 0;
  let dismissed = false;
  let draft = '';
  const history = JSON.parse(sessionStorage.getItem('history') ?? '[]');
  let cursor = history.length;

  shortcuts.append(...SHORTCUTS.map((text) => el('span', '', text)));

  function fit() {
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight}px`;
  }

  function setRaw(next) {
    if (raw === next) return;
    raw = next;
    form.classList.toggle('raw', raw);
    glyph.textContent = raw ? '!' : '>';
    input.placeholder = raw ? 'GET /api/todos' : 'Try "buy oat milk #home !high"';
    handlers.onMode(raw);
  }

  const fullText = () => (raw ? '!' : '') + input.value;

  function setText(text) {
    setRaw(text.startsWith('!'));
    input.value = raw ? text.slice(1) : text;
    refresh();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function paintMenu() {
    const open = items.length > 0;
    menu.hidden = !open;
    if (!open) {
      menu.replaceChildren();
      input.removeAttribute('aria-activedescendant');
      return;
    }
    const start = Math.min(Math.max(0, selected - MENU_SIZE + 1), Math.max(0, items.length - MENU_SIZE));
    menu.replaceChildren(...items.slice(start, start + MENU_SIZE).map((command, offset) => {
      const index = start + offset;
      const row = el('li', 'menu-item',
        el('span', '', `/${command.name} ${command.args}`),
        el('span', 'menu-about', command.about));
      row.id = `menu-${command.name}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', String(index === selected));
      // mousedown, so the prompt keeps focus.
      row.addEventListener('mousedown', (event) => {
        event.preventDefault();
        pick(command);
      });
      return row;
    }));
    input.setAttribute('aria-activedescendant', `menu-${items[selected].name}`);
    scrollToEnd();
  }

  function refresh() {
    items = raw || dismissed ? [] : suggest(input.value);
    selected = 0;
    paintMenu();
    if (input.value) shortcuts.hidden = true;
    fit();
  }

  function pick(command) {
    setText(`/${command.name}${command.args ? ' ' : ''}`);
    items = [];
    paintMenu();
    input.focus();
  }

  function submit() {
    const text = fullText().trim();
    if (!text || text === '!') return;
    if (!handlers.onSubmit(text)) return;
    if (history.at(-1) !== text) history.push(text);
    sessionStorage.setItem('history', JSON.stringify(history.slice(-100)));
    cursor = history.length;
    dismissed = false;
    shortcuts.hidden = true;
    // Handlers may prefill the prompt later, so clear it before they get the chance.
    setText('');
  }

  function recall(step) {
    const next = cursor + step;
    if (next < 0 || next > history.length) return;
    if (cursor === history.length) draft = fullText();
    cursor = next;
    dismissed = true;
    setText(next === history.length ? draft : history[next]);
    dismissed = false;
  }

  function caretOnEdgeRow(step) {
    // With soft-wrapped text, only leave the prompt from its very start or end.
    const oneRow = input.scrollHeight < 2 * parseFloat(getComputedStyle(input).lineHeight);
    return oneRow || (step < 0 ? input.selectionStart === 0 : input.selectionEnd === input.value.length);
  }

  input.addEventListener('input', () => {
    dismissed = false;
    cursor = history.length;
    const clean = input.value.replace(/[\r\n]+/g, ' ');
    if (clean !== input.value) input.value = clean;
    if (!raw && input.value.startsWith('!')) {
      setText(input.value);
      return;
    }
    refresh();
  });

  input.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    const menuOpen = items.length > 0;
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];

    if (event.key === 'Enter') {
      event.preventDefault();
      if (menuOpen) {
        const command = items[selected];
        const needsArgs = command.args.startsWith('<');
        pick(command);
        if (!needsArgs) submit();
      } else {
        submit();
      }
    } else if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      handlers.onCycle();
    } else if (event.key === 'Tab' && menuOpen) {
      event.preventDefault();
      pick(items[selected]);
    } else if (step && !event.shiftKey && menuOpen) {
      event.preventDefault();
      selected = (selected + step + items.length) % items.length;
      paintMenu();
    } else if (step && !event.shiftKey && caretOnEdgeRow(step)) {
      event.preventDefault();
      recall(step);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (menuOpen) {
        dismissed = true;
        refresh();
      } else if (!handlers.onEscape()) {
        shortcuts.hidden = true;
        setText('');
      }
    } else if (event.key === 'Backspace' && raw && input.value === '') {
      event.preventDefault();
      setText('');
    } else if (event.key === '?' && !raw && input.value === '') {
      event.preventDefault();
      shortcuts.hidden = !shortcuts.hidden;
      scrollToEnd();
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
      if (key === 'o') {
        event.preventDefault();
        handlers.onVerbose();
      } else if (key === 'l') {
        event.preventDefault();
        handlers.onClear();
      }
      return;
    }
    // Typing anywhere on the page goes to the prompt.
    const typing = event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (typing && !form.hidden && document.activeElement === document.body) input.focus();
  });

  document.addEventListener('mouseup', (event) => {
    const interactive = event.target instanceof Element && event.target.closest('a, button, [role="option"]');
    if (!form.hidden && !interactive && getSelection().isCollapsed) input.focus();
  });

  window.addEventListener('resize', fit);
  fit();
  input.focus();

  return { setText };
}
