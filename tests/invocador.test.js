'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = path.join(__dirname, '..', 'src');
const app = {};
vm.createContext(app);
for (const f of ['data/invocador.js', 'regras/invocador.js']) {
  vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), app, { filename: f });
}
// Listas vêm de outro contexto do vm; o JSON as traz para este, senão o deepEqual estrito falha
const r = (src) => { const v = vm.runInContext(src, app); return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; };

test('proficiência e espaços seguem a tabela da classe', () => {
  assert.deepEqual([1, 4, 5, 9, 13, 17, 20].map((n) => r(`proficiencia(${n})`)), [2, 2, 3, 4, 5, 6, 6]);
  assert.deepEqual(r('espacosMagia(1)'), [2]);
  assert.deepEqual(r('espacosMagia(9)'), [4, 3, 2]);
  assert.deepEqual(r('espacosMagia(13)'), [4, 3, 3, 1]);
  assert.deepEqual(r('espacosMagia(20)'), [4, 3, 3, 3, 2]);
  assert.deepEqual([1, 4, 10].map((n) => r(`truquesConhecidos(${n})`)), [3, 4, 5]);
});

test('CD, ataque e magias preparadas', () => {
  assert.equal(r('cdMagia(5, 3)'), 14);
  assert.equal(r('ataqueMagia(5, 3)'), 6);
  assert.equal(r('magiasPreparadas(1, -1)'), 1); // mínimo de uma
});

test('PV da invocação: 8 + CON, depois d8 ou média 5, e +50 no 10º', () => {
  assert.equal(r('pvInvocacao(1, 2, [])'), 10);
  assert.equal(r('pvInvocacao(3, 2, [8, ""])'), 10 + 10 + 7);
  assert.equal(r('pvInvocacao(10, 0, [])'), 8 + 9 * 5 + 50);
  assert.equal(r('pvInvocacao(2, -5, [1])'), 1); // nunca abaixo de 1
});

test('CA e ataque da invocação', () => {
  assert.equal(r('caInvocacao(1, 3, 0)'), 13);
  assert.equal(r('caInvocacao(10, 3, 12)'), 17);
  const a = r("ataqueInvocacao({ nivel: 10, tipo: 'natural', vezes: 2, mod: 4 })");
  assert.equal(a.acerto, 8);
  assert.equal(a.dano, '1d8 + 4 + 1d10');
  assert.equal(a.ataques, 2);
  assert.equal(r("ataqueInvocacao({ nivel: 3, tipo: 'truque', mod: 3 }).dano"), null);
});

test('ND máximo da invocação secundária pelo espaço', () => {
  assert.deepEqual([1, 2, 3, 5].map((c) => r(`ndMaximo(${c})`)), ['1/2', '1', '2', '4']);
});

test('arquétipos: magias e características liberadas por nível', () => {
  assert.equal(r("magiasEspecialidade('dragoes', 5).length"), 4);
  assert.deepEqual(r("caracArquetipo('limos', 11).map(c => c[0])"), [1, 6, 11]);
});

test('Dragões: sopro e ações lendárias', () => {
  assert.deepEqual([5, 6, 11, 15].map((n) => r(`soproDados(${n})`)), [null, '2d10', '3d10', '4d10']);
  assert.equal(r('soproCD(6, 3)'), 14);
  assert.equal(r('acoesLendarias(14)') + r('acoesLendarias(15)'), 4);
});

test('Aberrações: mutações por nível', () => {
  assert.deepEqual([1, 6, 11, 15].map((n) => r(`mutacoesMax(${n})`)), [2, 4, 6, 9]);
});

test('incrementos de atributo respeitam o nível e o teto de 20', () => {
  const base = "{ for: 18, des: 14, con: 14, int: 10, sab: 12, car: 8 }";
  const asi = "{ 4: ['for', 'for'], 8: ['for', 'des'], 12: ['con', ''] }";
  assert.deepEqual(r(`atributosFinais(${base}, ${asi}, 3)`).for, 18);
  assert.deepEqual(r(`atributosFinais(${base}, ${asi}, 8)`), { for: 20, des: 15, con: 14, int: 10, sab: 12, car: 8 });
  assert.equal(r(`atributosFinais(${base}, ${asi}, 20)`).con, 15);
});

test('testes e dano digitado das criaturas', () => {
  assert.equal(r('testeInvocacao(5, 2, true)'), 5);
  assert.equal(r('testeInvocacao(5, 2, false)'), 2);
  assert.deepEqual(['1d6', '1d6+2', '2d8 - 1', 'espada', '3'].map((s) => r(`danoValido(${JSON.stringify(s)})`)), [true, true, true, false, false]);
});

test('truque escala com o nível e não ganha Ataque Extra', () => {
  const t = (n) => r(`ataqueInvocacao({ nivel: ${n}, tipo: 'truque', mod: 3, dadoTruque: '1d10' })`);
  assert.deepEqual([1, 5, 11, 17].map((n) => t(n).dano), ['1d10', '2d10', '3d10', '4d10']);
  assert.equal(t(10).ataques, 1);
  assert.equal(t(10).magico, false);
});

test('extras do arquétipo entram no ataque', () => {
  const a = r("ataqueInvocacao({ nivel: 10, tipo: 'natural', vezes: 1, mod: 3, bonusDano: 2, extraD10: 1, tresAtaques: true })");
  assert.equal(a.dano, '1d6 + 5 + 2d10');
  assert.equal(a.ataques, 3);
  assert.equal(r("ataqueInvocacao({ nivel: 10, tipo: 'natural', mod: 3, semAtaque: true })").ataques, 0);
  // 4 no Ataque extra depois de um negativo: só o de depois vale
  assert.deepEqual(r(`mutacoesAtivas([{t:'ataque',valor:4},{t:'sentidos',valor:1},{t:'ataque',valor:4}])`).length, 2);
});

test('Aberrações: o 1 do dano e o ímpar caótico não anulam tudo', () => {
  assert.equal(r(`mutacaoNegativa({ t: 'sentidos', valor: 1 })`), true);
  assert.equal(r(`mutacaoNegativa({ t: 'fisico', valor: 1 })`), false);
  assert.equal(r(`mutacaoNegativa({ t: 'caotica', valor: 1 })`), false);
  // físico 3 e 5 (+2), elemental 2 depois 1 (zera a tabela), esotérico 4 (+1)
  assert.equal(r(`danoVersatil([{t:'fisico',valor:3},{t:'fisico',valor:5},{t:'elemental',valor:2},{t:'elemental',valor:1},{t:'elemental',valor:4},{t:'esoterico',valor:4}])`), 3);
  // um negativo de outra tabela zera o bônus tirado antes, mas não o de depois
  assert.equal(r(`danoVersatil([{t:'fisico',valor:3},{t:'sentidos',valor:1},{t:'fisico',valor:2}])`), 1);
});

test('Limos: armadura simbionte e divisão', () => {
  assert.deepEqual([6, 9, 13].map((n) => r(`simbionteCA(${n})`)), [13, 14, 15]);
  assert.deepEqual([6, 9, 13].map((n) => r(`simbionteBonus(${n})`)), [1, 2, 3]);
  assert.deepEqual(r('dividirGosma(21)'), [10, 10]);
  assert.equal(r('dividirGosma(9)'), null);
});

test('Mortos-vivos: o servo mais antigo cai ao passar do limite', () => {
  const l = r("adicionarServo(adicionarServo(adicionarServo([], 'a', 1), 'b', 1), 'c', 1)");
  assert.deepEqual(l, ['b', 'c']);
});

test('1 nas três tabelas de dano: sem dano (pág. 108)', () => {
  assert.equal(r(`semDanoMutacao([{t:'fisico',valor:1},{t:'elemental',valor:1}])`), false);
  assert.equal(r(`semDanoMutacao([{t:'fisico',valor:1},{t:'elemental',valor:1},{t:'esoterico',valor:1}])`), true);
  const a = r(`ataqueInvocacao({nivel:12,tipo:'natural',vezes:1,mod:3,semDano:true})`);
  assert.equal(a.dano, null); assert.equal(a.semDano, true); assert.equal(a.ataques, 2);
});
