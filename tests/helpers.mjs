import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX = path.join(ROOT, 'index.html');

export function storageStub(map) {
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

export function loadCore(storage = null) {
  const html = fs.readFileSync(INDEX, 'utf8');
  const match = html.match(/<script id="core-logic">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('Falta el bloque <script id="core-logic"> en index.html');
  const ctx = {
    console,
    localStorage: storage || storageStub(new Map()),
    window: {},
    Math,
    JSON,
    Date,
    Number,
    String,
    Array,
    Object,
  };
  vm.createContext(ctx);
  vm.runInContext(match[1], ctx, { filename: 'core-logic' });
  return ctx;
}

export { INDEX };
