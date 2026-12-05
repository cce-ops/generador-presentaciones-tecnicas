import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, storageStub } from './helpers.mjs';

test('createBlankSlide devuelve el modelo completo', () => {
  const s = loadCore().createBlankSlide();
  assert.equal(s.layout, 'titulo');
  assert.deepEqual(Array.from(s.bullets), []);
  assert.deepEqual(Array.from(s.images), []);
  assert.equal(s.included, true);
  assert.match(s.id, /^slide-/);
});

test('saveState guarda bajo la clave versionada', () => {
  const store = new Map();
  const ctx = loadCore(storageStub(store));
  ctx.initApp();
  ctx.appState.deckTitle = 'Prueba';
  ctx.saveState();
  assert.equal(JSON.parse(store.get(ctx.STORE_KEY)).deckTitle, 'Prueba');
  ctx.appState.deckTitle = 'Otro';
  ctx.initApp();
  assert.equal(ctx.appState.deckTitle, 'Prueba');
});

test('initApp tolera JSON corrupto y versión antigua', () => {
  const store = new Map([['generador-presentaciones-tecnicas-v1', '{no es json']]);
  const ctx = loadCore(storageStub(store));
  assert.doesNotThrow(() => ctx.initApp());
  assert.ok(ctx.appState.slides.length > 0);
});
