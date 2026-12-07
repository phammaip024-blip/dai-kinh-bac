const CATEGORY_UNKNOWN = '__unknown__';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizeCategory(value) {
  return value === null || value === undefined || value === '' ? CATEGORY_UNKNOWN : String(value);
}

function numericBlock(rawValues) {
  const n = rawValues.length;
  const mean = n ? rawValues.reduce((a, b) => a + b, 0) / n : 0;
  const variance = n ? rawValues.reduce((a, b) => a + (b - mean) ** 2, 0) / n : 0;
  const std = Math.sqrt(variance);
  return { kind: 'numeric', mean, std, dims: 1, encode: value => [std ? (value - mean) / std : 0] };
}

function categoricalBlock(rawValues, knownCategories = []) {
  const normalized = rawValues.map(normalizeCategory);
  const seen = new Set(normalized);
  const categories = [];
  for (const c of knownCategories) if (seen.has(c)) categories.push(c);
  for (const c of seen) if (!categories.includes(c)) categories.push(c);
  const scale = categories.length ? 1 / Math.sqrt(categories.length) : 0;
  const index = new Map(categories.map((c, i) => [c, i]));
  return {
    kind: 'categorical', categories, scale, dims: categories.length,
    encode: value => {
      const vec = new Array(categories.length).fill(0);
      const i = index.get(normalizeCategory(value));
      if (i !== undefined) vec[i] = scale;
      return vec;
    }
  };
}

function distanceSq(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return sum;
}

function kmeansPlusPlusInit(points, k, rng) {
  const n = points.length;
  const centroids = [points[Math.floor(rng() * n)].slice()];
  const dist = new Array(n).fill(Infinity);
  while (centroids.length < k) {
    let total = 0;
    for (let i = 0; i < n; i++) {
      const d = distanceSq(points[i], centroids[centroids.length - 1]);
      if (d < dist[i]) dist[i] = d;
      total += dist[i];
    }
    if (total <= 0) {
      centroids.push(points[Math.floor(rng() * n)].slice());
      continue;
    }
    let r = rng() * total;
    let chosen = n - 1;
    for (let i = 0; i < n; i++) {
      r -= dist[i];
      if (r <= 0) { chosen = i; break; }
    }
    centroids.push(points[chosen].slice());
  }
  return centroids;
}

function runOnce(points, k, rng, maxIter) {
  const dims = points[0].length;
  let centroids = kmeansPlusPlusInit(points, k, rng);
  let labels = new Array(points.length).fill(-1);
  let iterations = 0;
  let converged = false;
  for (; iterations < maxIter; iterations++) {
    let changed = false;
    for (let i = 0; i < points.length; i++) {
      let best = 0, bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const d = distanceSq(points[i], centroids[c]);
        if (d < bestDist) { bestDist = d; best = c; }
      }
      if (labels[i] !== best) { labels[i] = best; changed = true; }
    }
    const sums = Array.from({ length: k }, () => new Array(dims).fill(0));
    const counts = new Array(k).fill(0);
    for (let i = 0; i < points.length; i++) {
      const c = labels[i];
      counts[c]++;
      for (let d = 0; d < dims; d++) sums[c][d] += points[i][d];
    }
    const next = centroids.map((centroid, c) => (counts[c] ? sums[c].map(s => s / counts[c]) : centroid));
    let moved = 0;
    for (let c = 0; c < k; c++) moved += distanceSq(next[c], centroids[c]);
    centroids = next;
    if (!changed || moved < 1e-10) { converged = true; iterations++; break; }
  }
  const inertia = points.reduce((sum, point, i) => sum + distanceSq(point, centroids[labels[i]]), 0);
  return { labels, centroids, inertia, iterations, converged };
}

function kmeans(points, k, { seed = 1, nInit = 10, maxIter = 300 } = {}) {
  if (k < 1) throw new Error('k must be >= 1');
  if (points.length < k) throw new Error('not enough points for k');
  const rng = mulberry32(seed);
  let best = null;
  for (let attempt = 0; attempt < nInit; attempt++) {
    const result = runOnce(points, k, rng, maxIter);
    if (!best || result.inertia < best.inertia) best = result;
  }
  return best;
}

function silhouetteScore(points, labels) {
  const n = points.length;
  const k = labels.reduce((max, c) => Math.max(max, c), -1) + 1;
  if (k < 2 || k >= n) return null;
  const clusters = Array.from({ length: k }, () => []);
  labels.forEach((c, i) => clusters[c].push(i));
  let total = 0;
  for (let i = 0; i < n; i++) {
    const own = labels[i];
    const sameCluster = clusters[own];
    let a = 0;
    if (sameCluster.length > 1) {
      let sum = 0;
      for (const j of sameCluster) if (j !== i) sum += Math.sqrt(distanceSq(points[i], points[j]));
      a = sum / (sameCluster.length - 1);
    }
    let b = Infinity;
    for (let c = 0; c < k; c++) {
      if (c === own || !clusters[c].length) continue;
      let sum = 0;
      for (const j of clusters[c]) sum += Math.sqrt(distanceSq(points[i], points[j]));
      const avg = sum / clusters[c].length;
      if (avg < b) b = avg;
    }
    total += sameCluster.length > 1 && b < Infinity ? (b - a) / Math.max(a, b) : 0;
  }
  return total / n;
}

function elbowScan(points, ks, { seed = 1, nInit = 10, maxIter = 300 } = {}) {
  return ks
    .filter(k => k >= 1 && k <= points.length)
    .map(k => {
      const result = kmeans(points, k, { seed, nInit, maxIter });
      return { k, inertia: result.inertia, silhouette: silhouetteScore(points, result.labels) };
    });
}

function covarianceMatrix(points) {
  const n = points.length, dims = points[0].length;
  const mean = new Array(dims).fill(0);
  for (const p of points) for (let d = 0; d < dims; d++) mean[d] += p[d];
  for (let d = 0; d < dims; d++) mean[d] /= n;
  const cov = Array.from({ length: dims }, () => new Array(dims).fill(0));
  for (const p of points) {
    for (let i = 0; i < dims; i++) {
      const di = p[i] - mean[i];
      for (let j = i; j < dims; j++) cov[i][j] += di * (p[j] - mean[j]);
    }
  }
  for (let i = 0; i < dims; i++) for (let j = i; j < dims; j++) { cov[i][j] /= n; cov[j][i] = cov[i][j]; }
  return { cov, mean };
}

function jacobiEigen(matrix, maxSweeps = 100) {
  const n = matrix.length;
  const a = matrix.map(row => row.slice());
  const v = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-12) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = (theta >= 0 ? 1 : -1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1);
      const s = t * c;
      const app = a[p][p], aqq = a[q][q], apq = a[p][q];
      a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
      a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
      a[p][q] = 0; a[q][p] = 0;
      for (let i = 0; i < n; i++) {
        if (i !== p && i !== q) {
          const aip = a[i][p], aiq = a[i][q];
          a[i][p] = c * aip - s * aiq; a[p][i] = a[i][p];
          a[i][q] = s * aip + c * aiq; a[q][i] = a[i][q];
        }
      }
      for (let i = 0; i < n; i++) {
        const vip = v[i][p], viq = v[i][q];
        v[i][p] = c * vip - s * viq;
        v[i][q] = s * vip + c * viq;
      }
    }
  }
  const eigenvalues = a.map((row, i) => row[i]);
  const eigenvectors = Array.from({ length: n }, (_, i) => v.map(row => row[i]));
  return { eigenvalues, eigenvectors };
}

function pca2(points) {
  const n = points.length;
  const dims = n ? points[0].length : 0;
  if (!n || dims < 2) return points.map(() => [0, 0]);
  const { cov, mean } = covarianceMatrix(points);
  const { eigenvalues, eigenvectors } = jacobiEigen(cov);
  const order = eigenvalues.map((v, i) => i).sort((a, b) => eigenvalues[b] - eigenvalues[a]);
  const pc1 = eigenvectors[order[0]];
  const pc2 = eigenvectors[order[1]] ?? pc1.map(() => 0);
  return points.map(p => {
    const centered = p.map((v, i) => v - mean[i]);
    const x = centered.reduce((sum, v, i) => sum + v * pc1[i], 0);
    const y = centered.reduce((sum, v, i) => sum + v * pc2[i], 0);
    return [x, y];
  });
}
