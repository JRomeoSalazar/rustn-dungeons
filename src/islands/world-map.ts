import { isCompleted, nextLesson } from '../lib/progress.ts';
import { loadProgress, PROGRESS_EVENT } from './storage.ts';

const STATE_LABEL = { done: 'superado', current: 'disponible', locked: 'bloqueado' } as const;

class WorldMap extends HTMLElement {
  connectedCallback() {
    this.refresh();
    document.addEventListener(PROGRESS_EVENT, this.refresh);
    window.addEventListener('storage', this.refresh);
  }

  disconnectedCallback() {
    document.removeEventListener(PROGRESS_EVENT, this.refresh);
    window.removeEventListener('storage', this.refresh);
  }

  private refresh = () => {
    const progress = loadProgress();
    const nodes = [...this.querySelectorAll<HTMLElement>('[data-lesson]')];
    const current = nextLesson(progress, nodes.map((node) => node.dataset.lesson!));
    for (const node of nodes) {
      const id = node.dataset.lesson!;
      const state = isCompleted(progress, id) ? 'done' : id === current ? 'current' : 'locked';
      node.dataset.state = state;
      node.querySelector('[data-state-label]')!.textContent = STATE_LABEL[state];
      const link = node.querySelector('a')!;
      if (state === 'locked') {
        link.removeAttribute('href');
        link.setAttribute('aria-disabled', 'true');
      } else {
        link.href = link.dataset.href!;
        link.removeAttribute('aria-disabled');
      }
      if (state === 'current') link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
  };
}

customElements.define('world-map', WorldMap);
