/** Prefix a public/ file so it works at the site root and under GitHub Pages. */
export function publicUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  const clean = String(path || '').replace(/^\//, '');
  return `${base}${clean}`;
}
