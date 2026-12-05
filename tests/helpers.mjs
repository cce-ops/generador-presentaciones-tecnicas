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
  const engine = html.match(/<script id="pptx-engine">([\s\S]*?)<\/script>/);
  const code = match[1] + '\n' + (engine ? engine[1] : '');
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
    TextEncoder,
    TextDecoder,
    atob,
    Uint8Array,
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'core+pptx' });
  return ctx;
}

export const DATA_URI_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function zipEntryNames(bytes) {
  const out = [];
  for (let i = 0; i + 30 <= bytes.length; i++) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x03 && bytes[i + 3] === 0x04) {
      const len = bytes[i + 26] | (bytes[i + 27] << 8);
      out.push(new TextDecoder().decode(bytes.slice(i + 30, i + 30 + len)));
    }
  }
  return out;
}

export function zipEntryText(bytes, name) {
  for (let i = 0; i + 30 <= bytes.length; i++) {
    if (bytes[i] === 0x50 && bytes[i + 1] === 0x4b && bytes[i + 2] === 0x03 && bytes[i + 3] === 0x04) {
      const len = bytes[i + 26] | (bytes[i + 27] << 8);
      const n = new TextDecoder().decode(bytes.slice(i + 30, i + 30 + len));
      if (n === name) {
        const extra = bytes[i + 28] | (bytes[i + 29] << 8);
        const start = i + 30 + len + extra;
        return new TextDecoder().decode(bytes.slice(start, start + (bytes.length - start)));
      }
    }
  }
  return '';
}

function fakeEl(id) {
  return {
    id, innerHTML: '', textContent: '', value: '', style: {}, dataset: {},
    classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    addEventListener() {}, appendChild() {}, removeChild() {}, click() {},
    querySelectorAll() { return []; }, focus() {},
  };
}

export function loadUI(storage = null) {
  const html = fs.readFileSync(INDEX, 'utf8');
  const ids = ['core-logic', 'pptx-engine', 'ui-logic'];
  const code = ids.map((id) => {
    const m = html.match(new RegExp('<script id="' + id + '">([\\s\\S]*?)<\\/script>'));
    return m ? m[1] : '';
  }).join('\n');
  const elements = new Map();
  const doc = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, fakeEl(id));
      return elements.get(id);
    },
    querySelectorAll() { return []; },
    createElement() { return fakeEl('nuevo'); },
    addEventListener() {},
    body: fakeEl('body'),
  };
  const ctx = {
    console, localStorage: storage || storageStub(new Map()), window: { setTimeout() { return 0; }, clearTimeout() {} },
    document: doc, Math, JSON, Date, Number, String, Array, Object,
    TextEncoder, TextDecoder, atob, Uint8Array, Blob: class {}, URL: { createObjectURL() { return ''; }, revokeObjectURL() {} },
    Image: class {}, setTimeout() { return 0; }, clearTimeout() {}, Promise,
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'ui' });
  ctx.initApp();
  return ctx;
}

export { INDEX };
