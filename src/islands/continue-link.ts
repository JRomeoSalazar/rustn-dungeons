import { isCompleted, nextLesson } from '../lib/progress.ts';
import { loadProgress, resetProgress } from './storage.ts';

/** Enlace de la portada: lleva al primer nivel pendiente. */
class ContinueLink extends HTMLElement {
  connectedCallback() {
    const progress = loadProgress();
    const order = this.dataset.order!.split(' ');
    const link = this.querySelector('a')!;
    if (!isCompleted(progress, order[0]!)) return;
    const next = nextLesson(progress, order);
    link.textContent = next ? 'Continuar' : 'Ver el mapa';
    link.href = next ? `/nivel/${next}/` : '/mapa/';
  }
}

/** Borrado en dos pasos: la primera pulsación solo pide confirmación. */
class ResetProgress extends HTMLElement {
  connectedCallback() {
    const button = this.querySelector('button')!;
    const status = this.querySelector('[role=status]')!;
    let armed = false;
    button.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        button.textContent = 'Sí, borrar mi partida';
        status.textContent = 'Se perderán los niveles y la experiencia. Pulsa otra vez para confirmarlo.';
        return;
      }
      resetProgress();
      armed = false;
      button.textContent = 'Borrar la partida';
      status.textContent = 'Partida borrada. La mina vuelve a estar a oscuras.';
    });
  }
}

customElements.define('continue-link', ContinueLink);
customElements.define('reset-progress', ResetProgress);
