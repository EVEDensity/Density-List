import { publicUrl } from '../publicUrl.js';

export const githubProfile = /^https:\/\/github\.com\/([a-z\d][a-z\d-]{0,38})\/?$/i;

export function showAvatar(container, author, size) {
  container.textContent = Array.from(author?.name?.trim() || '?')[0].toUpperCase();
  const profile = githubProfile.exec(author?.profiles?.github ?? '') ?? githubProfile.exec(author?.url ?? '');
  const sources = [];
  if (author?.avatar) sources.push(publicUrl(author.avatar));
  if (profile) sources.push(`https://github.com/${profile[1]}.png?size=${size * 2}`);
  if (!sources.length) return;

  const image = new Image(size, size);
  image.alt = '';
  image.hidden = true;
  image.onload = () => { image.hidden = false; };
  image.onerror = () => {
    if (!image.isConnected || !sources.length) image.remove();
    else image.src = sources.shift();
  };
  container.append(image);
  image.src = sources.shift();
}
