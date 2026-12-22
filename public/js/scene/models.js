// Đọc tệp mô hình đã đóng gói và dựng thành BufferGeometry.
import * as THREE from '../../vendor/three.js';

const cache = new Map();

function bytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeNode(n) {
  const q = new Uint16Array(bytes(n.pos).buffer);
  const position = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) position[i] = n.lo[i % 3] + (q[i] / 65535) * n.size[i % 3];
  const normal = new Int8Array(bytes(n.nor).buffer);
  const ext = bytes(n.ext);
  const Idx = n.wide ? Uint32Array : Uint16Array;
  const make = (b64) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true));
    g.setAttribute('aExt', new THREE.BufferAttribute(ext, 3));
    g.setIndex(new THREE.BufferAttribute(new Idx(bytes(b64).buffer), 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  };
  return { high: make(n.idx), low: make(n.low), pivot: n.pivot };
}

// Tải một bộ mô hình. Trả về { tên: { node: {high, low, pivot} } }.
export async function loadModels(url) {
  if (!cache.has(url)) {
    cache.set(url, (async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Không tải được mô hình ${url}`);
      const data = await res.json();
      const out = {};
      for (const [name, m] of Object.entries(data.models)) {
        out[name] = {};
        for (const [node, n] of Object.entries(m.nodes)) out[name][node] = decodeNode(n);
      }
      return out;
    })().catch((e) => { cache.delete(url); throw e; }));
  }
  return cache.get(url);
}
