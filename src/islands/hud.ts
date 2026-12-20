import { totalXp } from '../lib/progress.ts';
import { loadProgress, PROGRESS_EVENT } from './storage.ts';

class XpHud extends HTMLElement {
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
    const done = Object.values(progress.lessons).filter((lesson) => lesson.completed).length;
    this.querySelector('[data-xp]')!.textContent = String(totalXp(progress)).padStart(4, '0');
    this.querySelector('[data-done]')!.textContent = String(done);
  };
}

customElements.define('xp-hud', XpHud);
