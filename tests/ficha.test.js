'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = path.join(__dirname, '..', 'src');
const app = { btoa, atob };
vm.createContext(app);
for (const f of ['core/util.js', 'regras/estado.js', 'regras/ficha.js']) {
  vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), app, { filename: f });
}
const r = (src) => { const v = vm.runInContext(src, app); return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; };

test('carteira paga com troco e recusa sem dinheiro', () => {
  assert.equal(r('totalPcCarteira({ po: 3, pp: 2, pc: 5 })'), 325);
  assert.deepEqual(r('pagarCarteira({ po: 3, pp: 0, pc: 0 }, 1.25).carteira'), { po: 1, pp: 7, pc: 5 });
  assert.equal(r('pagarCarteira({ po: 1 }, 2).ok'), false);
  assert.equal(r('custoArmaduraSobMedida(45)'), 90);
});

test('backup volta igual e acusa arquivo mexido', () => {
  const b = r(`montarBackupInv({ ativo: 'a1', perfis: [{ id: 'a1', estado: normalizarEstado({ nivel: 7, nomePersonagem: 'Elian' }) }] }, 'x')`);
  app.__b = b;
  const lido = r('lerBackupInv(__b)');
  assert.equal(lido.ok, true);
  assert.equal(lido.checksumOk, true);
  assert.equal(lido.dados.perfis[0].estado.nivel, 7);
  app.__b.perfis[0].estado.nivel = 20;
  assert.equal(r('lerBackupInv(__b)').checksumOk, false);
  assert.equal(r("lerBackupInv({ tipo: 'outro' }).ok"), false);
});

test('juntar backup não repete id', () => {
  const j = r(`juntarPerfis({ ativo: 'a', perfis: [{ id: 'a', estado: {} }] }, { perfis: [{ id: 'a', estado: {} }, { id: 'b', estado: {} }] })`);
  assert.equal(j.perfis.length, 3);
  assert.equal(new Set(j.perfis.map((p) => p.id)).size, 3);
});

test('link e ponte', () => {
  const e = r(`lerLinkInv(decodeJsonB64(encodeJsonB64(montarLinkInv(normalizarEstado({ nivel: 9 })))))`);
  assert.equal(e.nivel, 9);
  assert.equal(r("lerLinkInv({ app: 'forjador', e: {} })"), null);
  const pk = r(`montarPacoteInv({ po: 5, pp: 1 })`);
  assert.equal(pk.tipo, 'bancada-pacote-v1');
  app.__pk = { tipo: 'bancada-pacote-v1', origem: 'forjador', carteira: { po: 12.7, pp: -3, pc: 4, historico: [] } };
  assert.deepEqual(r('lerPacoteInv(__pk).carteira'), { po: 12, pp: 0, pc: 4 });
});

test('estado antigo ganha os campos novos', () => {
  const e = r(`normalizarEstado({ nivel: 3, inv: { nome: 'Zephyr' }, arquetipo: 'xyz' })`);
  assert.equal(e.inv.nome, 'Zephyr');
  assert.equal(e.inv.attrs.con, 14);
  assert.equal(e.arquetipo, 'mortos');
  assert.deepEqual(e.carteira, { po: 0, pp: 0, pc: 0 });
});
