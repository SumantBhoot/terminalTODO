import { el, scrollToEnd } from './view.js';

const mount = document.querySelector('#dialog');
const prompt = document.querySelector('#prompt');
const footer = document.querySelector('#footer');
const input = document.querySelector('#input');

// Shows a permission-style box and resolves to the chosen index, or null on Esc.
export function choose({ title, body, question, options, selected = 0 }) {
  return new Promise((resolve) => {
    const rows = options.map((label, index) => {
      const row = el('li', 'option', el('span', '', ''), el('span', '', `${index + 1}. ${label}`));
      row.id = `option-${index}`;
      row.setAttribute('role', 'option');
      row.addEventListener('click', () => finish(index));
      return row;
    });
    const list = el('ul', '', ...rows);
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', question);
    list.tabIndex = 0;
    list.style.outline = 'none';

    const box = el('section', 'dialog',
      el('h2', '', title),
      body && el('div', 'dialog-body', body),
      el('p', '', question),
      list);

    function paint() {
      rows.forEach((row, index) => {
        row.setAttribute('aria-selected', String(index === selected));
        row.firstChild.textContent = index === selected ? '❯' : '';
      });
      list.setAttribute('aria-activedescendant', rows[selected].id);
    }

    function finish(value) {
      mount.replaceChildren();
      prompt.hidden = false;
      footer.hidden = false;
      input.focus();
      resolve(value);
    }

    list.addEventListener('keydown', (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      const number = Number(event.key);
      if (step) {
        selected = (selected + step + rows.length) % rows.length;
        paint();
      } else if (event.key === 'Enter') {
        finish(selected);
      } else if (event.key === 'Escape') {
        finish(null);
      } else if (event.key !== ' ' && number >= 1 && number <= rows.length) {
        finish(number - 1);
      } else {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    });

    paint();
    prompt.hidden = true;
    footer.hidden = true;
    mount.replaceChildren(box);
    list.focus();
    scrollToEnd();
  });
}
