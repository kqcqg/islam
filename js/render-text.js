import { cloneTemplate } from './dom.js';
import { splitWords } from './format.js';

export function renderVerses(versesList, translationBody, verses) {
  versesList.replaceChildren();
  translationBody.replaceChildren();

  verses.forEach(function (verse) {
    const verseEl = cloneTemplate('verseTemplate');
    verseEl.querySelector('[data-slot="key"]').textContent = verse.verse_key;

    const sajdahEl = verseEl.querySelector('[data-slot="sajdah"]');
    if (verse.sajdah_badge) {
      sajdahEl.textContent = verse.sajdah_badge;
      sajdahEl.hidden = false;
    }

    const arabicEl = verseEl.querySelector('[data-slot="arabic"]');
    const lastIdx = verse.words.length - 1;
    verse.words.forEach(function (word, idx) {
      if (idx > 0) arabicEl.appendChild(document.createTextNode(' '));
      const wordEl = cloneTemplate('wordTemplate');
      wordEl.textContent = word.text;
      if (word.audio_url) {
        wordEl.dataset.audio = word.audio_url;
      }
      if (verse.end_marker && idx === lastIdx) {
        const groupEl = cloneTemplate('endGroupTemplate');
        groupEl.appendChild(wordEl);
        groupEl.appendChild(document.createTextNode('\u00A0'));
        const markerEl = cloneTemplate('endMarkerTemplate');
        markerEl.textContent = verse.end_marker;
        groupEl.appendChild(markerEl);
        arabicEl.appendChild(groupEl);
      } else {
        arabicEl.appendChild(wordEl);
      }
    });

    if (verse.end_marker && verse.words.length === 0) {
      const markerEl = cloneTemplate('endMarkerTemplate');
      markerEl.textContent = verse.end_marker;
      arabicEl.appendChild(markerEl);
    }

    versesList.appendChild(verseEl);

    const transItem = cloneTemplate('readingItemTemplate');
    transItem.querySelector('[data-slot="meta"]').textContent = verse.verse_key;
    const transText = cloneTemplate('readingTextTemplate');
    transText.textContent = verse.translation;
    transItem.appendChild(transText);
    translationBody.appendChild(transItem);
  });
}

export function renderTafsirs(tafsirBody, tafsirs) {
  tafsirBody.replaceChildren();

  tafsirs.forEach(function (tafsir) {
    const item = cloneTemplate('readingItemTemplate');
    const metaEl = item.querySelector('[data-slot="meta"]');
    if (tafsir.badge) {
      metaEl.textContent = tafsir.badge;
    } else {
      metaEl.hidden = true;
    }
    String(tafsir.text).split('\n').filter(Boolean).forEach(function (line) {
      const textEl = cloneTemplate('readingTextTemplate');
      textEl.textContent = line;
      item.appendChild(textEl);
    });
    tafsirBody.appendChild(item);
  });
}

export function renderWords(container, text) {
  container.replaceChildren();
  splitWords(text).forEach(function (word) {
    const wordEl = cloneTemplate('duaWordTemplate');
    wordEl.textContent = word;
    container.appendChild(wordEl);
  });
}
