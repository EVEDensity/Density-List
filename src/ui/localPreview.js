import { i18n } from '../i18n.js';

export function bindLocalPreview({ onSelect, onClear }) {
  const clear = document.getElementById('local-clear');
  const veil = document.getElementById('drop-veil');
  let dragDepth = 0;

  function refresh() {
    clear.textContent = i18n.t('clear');
    veil.textContent = i18n.t('drop');
  }

  function select(file) {
    if (!file?.type.startsWith('video/')) return;
    onSelect(URL.createObjectURL(file));
    clear.hidden = false;
  }

  clear.addEventListener('click', () => {
    onClear();
    clear.hidden = true;
  });

  function hasFiles(event) {
    return [...(event.dataTransfer?.types || [])].includes('Files');
  }

  window.addEventListener('dragenter', (event) => {
    if (!hasFiles(event)) return;
    dragDepth += 1;
    veil.hidden = false;
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) veil.hidden = true;
  });
  window.addEventListener('dragover', (event) => {
    if (hasFiles(event)) event.preventDefault();
  });
  window.addEventListener('drop', (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    dragDepth = 0;
    veil.hidden = true;
    select([...event.dataTransfer.files].find((file) => file.type.startsWith('video/')));
  });

  return { refresh };
}
