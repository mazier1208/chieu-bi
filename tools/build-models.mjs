// Dựng các bộ quân, chạy song song theo số nhân CPU:
//   node tools/build-models.mjs [bộ...] [--only=pawn,king]
import { writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { availableParallelism } from 'node:os';

if (!isMainThread) {
  const { buildModel } = await import('./model.mjs');
  const loaded = {};
  parentPort.on('message', async ({ set, name }) => {
    try {
      loaded[set] ??= await import(`./sets/${set}.mjs`);
      const t = Date.now();
      let line = '';
      const m = buildModel(`${set}/${name}`, loaded[set].models[name], (s) => { line = `${s} ${((Date.now() - t) / 1000).toFixed(1)}s`; });
      parentPort.postMessage({ set, name, nodes: m.nodes, line });
    } catch (e) { parentPort.postMessage({ set, name, error: e.stack }); }
  });
} else {
  const args = process.argv.slice(2);
  const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
  const picked = args.filter((a) => !a.startsWith('--'));
  const all = readdirSync(new URL('./sets/', import.meta.url)).filter((f) => f.endsWith('.mjs') && !f.startsWith('common')).map((f) => f.slice(0, -4));
  const sets = {};
  const queue = [];
  for (const set of picked.length ? picked : all) {
    const { models, materials } = await import(`./sets/${set}.mjs`);
    const file = new URL(`../public/assets/models/${set}.json`, import.meta.url);
    const old = only && existsSync(file) ? JSON.parse(readFileSync(file)).models : {};
    sets[set] = { file, out: { set, materials, models: {} }, order: Object.keys(models) };
    for (const name of sets[set].order) {
      if (only && !only.includes(name)) { if (old[name]) sets[set].out.models[name] = old[name]; } else queue.push({ set, name });
    }
  }
  let failed = false;
  // Quân nặng (Mã, Hậu, Vua) làm trước để chia tải đều hơn.
  queue.sort((a, b) => Number(/king|queen|knight|bishop/.test(b.name)) - Number(/king|queen|knight|bishop/.test(a.name)));
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), queue.length) }, () => new Promise((done) => {
    const w = new Worker(new URL(import.meta.url));
    const next = () => { const job = queue.shift(); if (job) w.postMessage(job); else { w.terminate(); done(); } };
    w.on('message', (r) => {
      if (r.error) { console.error(`${r.set}/${r.name} LỖI\n${r.error}`); failed = true; } else { console.log(r.line); sets[r.set].out.models[r.name] = { nodes: r.nodes }; }
      next();
    });
    w.on('error', (e) => { console.error(e); failed = true; done(); });
    next();
  })));
  for (const { file, out, order } of Object.values(sets)) {
    out.models = Object.fromEntries(order.filter((n) => out.models[n]).map((n) => [n, out.models[n]]));
    const text = JSON.stringify(out);
    writeFileSync(file, text);
    console.log(`${out.set}.json ${(text.length / 1024).toFixed(0)} KB`);
  }
  if (failed) process.exit(1);
}
