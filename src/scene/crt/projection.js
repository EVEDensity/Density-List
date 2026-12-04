function solveLinear(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, index) => row.concat(vector[index]));
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    }
    if (Math.abs(m[pivot][col]) < 1e-8) return null;
    const hold = m[col];
    m[col] = m[pivot];
    m[pivot] = hold;
    const div = m[col][col];
    for (let k = col; k <= n; k += 1) m[col][k] /= div;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = m[row][col];
      for (let k = col; k <= n; k += 1) m[row][k] -= factor * m[col][k];
    }
  }
  return m.map((row) => row[n]);
}

function homography(src, dst) {
  const rows = [];
  const target = [];
  for (let i = 0; i < 4; i += 1) {
    const s = src[i];
    const d = dst[i];
    rows.push([s.x, s.y, 1, 0, 0, 0, -s.x * d.x, -s.y * d.x]);
    target.push(d.x);
    rows.push([0, 0, 0, s.x, s.y, 1, -s.x * d.y, -s.y * d.y]);
    target.push(d.y);
  }
  return solveLinear(rows, target);
}

export function matrix3d(width, height, dest) {
  const src = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  const h = homography(src, dest);
  if (!h || h.some((n) => !Number.isFinite(n))) return null;
  const [h00, h01, h02, h10, h11, h12, h20, h21] = h;
  const values = [h00, h10, 0, h20, h01, h11, 0, h21, 0, 0, 1, 0, h02, h12, 0, 1];
  if (values.some((n) => !Number.isFinite(n))) return null;
  return `matrix3d(${values.join(',')})`;
}
