/** Prefix a public/ file so it works at the site root and under GitHub Pages. */
export function publicUrl(path) {
  const value = String(path || '');
  if (!value || /^(https?:|data:|blob:)/.test(value)) return value;
  const base = import.meta.env.BASE_URL || '/';
  if (value.startsWith(base)) return value;
  return `${base}${value.replace(/^\//, '')}`;
}
