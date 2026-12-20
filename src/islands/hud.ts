import { completedCount, totalXp } from '../lib/progress.ts';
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
    this.querySelector('[data-xp]')!.textContent = String(totalXp(progress)).padStart(4, '0');
    this.querySelector('[data-done]')!.textContent = String(completedCount(progress));
  };
}

customElements.define('xp-hud', XpHud);
