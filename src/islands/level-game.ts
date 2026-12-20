import { addFailure, complete, isCompleted, isUnlocked } from '../lib/progress.ts';
import { canPersist, loadProgress, saveProgress } from './storage.ts';

const HIT_MS = 400;

/**
 * Un nivel: una o varias tandas de preguntas ([data-step]) que se abren en orden.
 * El HTML, con sus respuestas y explicaciones, ya viene generado del build.
 */
class LevelGame extends HTMLElement {
  private steps: HTMLElement[] = [];
  private solved = 0;

  connectedCallback() {
    this.steps = [...this.querySelectorAll<HTMLElement>('[data-step]')];
    const progress = loadProgress();
    const locked = canPersist() && !isUnlocked(progress, this.dataset.previous);
    this.region('locked').hidden = !locked;
    this.region('arena').hidden = locked;
    if (isCompleted(progress, this.lessonId)) this.showReward(false);
    this.addEventListener('submit', this.onSubmit);
    this.addEventListener('change', this.onChange);
    this.addEventListener('click', this.onClick);
    this.dataset.ready = '';
  }

  private get lessonId() {
    return this.dataset.lesson!;
  }

  private region(name: string) {
    return this.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  }

  /** Al elegir una opción de un hueco, el código la muestra en su sitio. */
  private onChange = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const slot = input.dataset.fills && this.querySelector(`[data-slot="${input.dataset.fills}"]`);
    if (!slot) return;
    slot.textContent = input.dataset.text!;
    slot.classList.add('filled');
  };

  private onClick = async (event: Event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>('[data-copy]');
    if (!button) return;
    try {
      await navigator.clipboard.writeText(button.dataset.copy!);
      button.textContent = 'Copiado';
    } catch {
      button.textContent = 'No se pudo copiar: selecciona el código';
    }
  };

  private onSubmit = (event: Event) => {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const step = form.closest<HTMLElement>('[data-step]');
    const result = form.querySelector<HTMLElement>('[data-result]')!;
    if (!step) return this.finish();
    const questions = [...step.querySelectorAll<HTMLElement>('[data-question]')];
    const answers = questions.map((q) => q.querySelector<HTMLInputElement>('input:checked'));
    const missing = answers.findIndex((answer) => !answer);
    if (missing >= 0) {
      result.textContent = 'Elige una respuesta antes de golpear.';
      questions[missing]!.querySelector<HTMLInputElement>('input')!.focus();
      return;
    }
    questions.forEach((question, i) => this.showFeedback(question, answers[i]!));
    const failures = answers.filter((answer) => !('correct' in answer!.dataset)).length;
    if (failures > 0) this.miss(result, failures);
    else this.hit(step, result);
  };

  private showFeedback(question: HTMLElement, answer: HTMLInputElement) {
    for (const feedback of question.querySelectorAll<HTMLElement>('[data-feedback]')) {
      feedback.hidden = feedback.dataset.feedback !== answer.id;
    }
    question.dataset.verdict = 'correct' in answer.dataset ? 'right' : 'wrong';
  }

  private miss(result: HTMLElement, failures: number) {
    saveProgress(addFailure(loadProgress(), this.lessonId));
    result.textContent =
      failures === 1 ? 'El golpe falla. Lee la pista y prueba otra vez.' : 'Varios golpes fallan. Lee las pistas y prueba otra vez.';
    this.playEffect('miss');
  }

  private hit(step: HTMLElement, result: HTMLElement) {
    this.solved += 1;
    step.querySelectorAll('input').forEach((input) => (input.disabled = true));
    step.querySelector('button')!.hidden = true;
    step.dataset.solved = '';
    step.querySelectorAll<HTMLElement>('[data-on-solved]').forEach((extra) => (extra.hidden = false));
    this.updateHealth();
    const next = this.steps[this.solved];
    result.textContent = next ? '¡Golpe certero! Sigue con la siguiente pregunta.' : '¡Derribado!';
    result.focus();
    if (next) {
      next.hidden = false;
      next.closest<HTMLElement>('[data-challenge]')!.hidden = false;
      this.playEffect('hit');
    } else {
      this.finish();
    }
  }

  private updateHealth() {
    const left = this.steps.length - this.solved;
    this.querySelectorAll('[data-heart]').forEach((heart, i) => heart.classList.toggle('lost', i >= left));
    const label = this.querySelector('[data-health]');
    if (label) label.textContent = `${left} de ${this.steps.length}`;
  }

  private playEffect(effect: 'hit' | 'miss') {
    this.dataset.effect = effect;
    setTimeout(() => delete this.dataset.effect, HIT_MS);
  }

  private finish() {
    const before = loadProgress();
    const after = complete(before, this.lessonId);
    saveProgress(after);
    this.dataset.defeated = '';
    this.showReward(true, after.lessons[this.lessonId]!.xp, isCompleted(before, this.lessonId));
  }

  private showReward(justWon: boolean, xp = 0, again = false) {
    this.region('reward').hidden = false;
    if (!justWon) return;
    const message = again ? 'Ya tenías la experiencia de este nivel.' : `+${xp} de experiencia.`;
    this.region('xp').textContent = message;
    if (this.steps.length === 0) this.region('reward').querySelector<HTMLElement>('h2')!.focus();
  }
}

customElements.define('level-game', LevelGame);
