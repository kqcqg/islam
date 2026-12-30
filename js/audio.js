import { cloneTemplate } from './dom.js';

export function createWordPlayer() {
  let activeWord = null;
  const audio = new Audio();

  function replaceWord(element, templateId) {
    const next = cloneTemplate(templateId);
    next.textContent = element.textContent;
    if (element.dataset.audio) {
      next.dataset.audio = element.dataset.audio;
    }
    element.replaceWith(next);
    return next;
  }

  function stop() {
    if (activeWord) {
      replaceWord(activeWord, 'wordTemplate');
      activeWord = null;
    }
  }

  function pause() {
    audio.pause();
    stop();
  }

  function play(element) {
    if (activeWord && activeWord !== element) {
      replaceWord(activeWord, 'wordTemplate');
    }
    activeWord = element.dataset.playing ? element : replaceWord(element, 'wordPlayingTemplate');
    activeWord.dataset.playing = 'true';
    audio.src = activeWord.dataset.audio;
    audio.play().catch(stop);
  }

  audio.addEventListener('ended', stop);
  audio.addEventListener('error', stop);

  return { play, pause };
}
