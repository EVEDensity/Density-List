import { i18n } from '../i18n.js';
import '../styles/versions.css';

export function renderVersions(container, versions, current, select) {
  container.replaceChildren();
  const label = document.createElement('span');
  label.textContent = i18n.t('workVersion');
  container.append(label);
  for (const entry of versions) {
    const name = entry.version === 'original' ? i18n.t('originalVersion') : entry.version;
    const control = document.createElement(versions.length === 1 ? 'span' : 'button');
    control.textContent = name;
    if (versions.length > 1) {
      control.type = 'button';
      control.setAttribute('aria-pressed', String(entry.version === current));
      control.addEventListener('click', () => {
        if (entry.version === current) return;
        select(entry);
        container.querySelector('[aria-pressed="true"]')?.focus();
      });
    }
    container.append(control);
  }
}
