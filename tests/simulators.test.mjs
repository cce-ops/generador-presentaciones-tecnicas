import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from './helpers.mjs';

test('PHD/PHT y tarifa con IVA', () => {
  const r = loadCore().calcPhdTarifa({ S: 30000, ssPct: 23.6, ocd: 1200, h: 1800,
    alfa: 1.2, delta: 0.15, m: 12, tis: 25, iva: 21 });
  assert.equal(r.phd, Math.round(((30000 + 7080 + 1200) / 1800) * 100) / 100);
  assert.ok(r.tarifaConIva > r.tarifaSinIva);
});

test('TAE = (1 + TIN/m)^m - 1', () => {
  const r = loadCore().calcTae({ tin: 6, m: 12 });
  assert.equal(r.tae, Math.round((Math.pow(1 + 0.06 / 12, 12) - 1) * 1e6) / 1e6);
});

test('punto de equilibrio con margen nulo devuelve null', () => {
  const r = loadCore().calcPuntoEquilibrio({ cf: 1000, p: 10, cv: 10, bo: 0 });
  assert.equal(r.pe, null);
  assert.equal(r.noAlcanzable, true);
});

test('AMFE = S*O*D', () => {
  assert.equal(loadCore().calcAmfe({ s: 8, o: 4, d: 5 }).npr, 160);
});

test('VAN con tmar=0 no lanza y TIR es null sin flujos', () => {
  const ctx = loadCore();
  const r = ctx.calcVanTirPr({ i0: 1000, tmar: 0, flujos: [] });
  assert.equal(r.van, -1000);
  assert.equal(r.tir, null);
  assert.equal(r.pr, null);
});
