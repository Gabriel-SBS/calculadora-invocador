'use strict';
// Igual nas três calculadoras. Tudo o que está em src/core/ é o núcleo da família:
// não cita nenhuma classe e, com as pastas irmãs ao lado, é idêntico nelas.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const CORE = path.join(RAIZ, 'src', 'core');
const ESTE = path.basename(RAIZ);
const ler = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const arquivos = fs.readdirSync(CORE).filter((f) => /\.(js|css)$/.test(f)).sort();
const irmas = fs.readdirSync(path.join(RAIZ, '..'))
  .filter((d) => /^calculadora-/.test(d) && d !== ESTE && fs.existsSync(path.join(RAIZ, '..', d, 'src', 'core')));

test('O núcleo não cita nenhuma classe no código', () => {
  for (const f of arquivos) {
    const codigo = ler(path.join(CORE, f)).replace(/\/\*[\s\S]*?\*\/|(^|[^:'"])\/\/.*$/gm, '$1');
    const achado = codigo.match(/curandeiro|forjador|cozinheiro/i);
    assert.equal(achado, null, `core/${f} cita "${achado && achado[0]}"`);
  }
});

test('O núcleo é igual ao das calculadoras irmãs (quando estão na pasta ao lado)', { skip: irmas.length ? false : 'sem pastas irmãs' }, () => {
  for (const irma of irmas) {
    const outro = path.join(RAIZ, '..', irma, 'src', 'core');
    const deLa = fs.readdirSync(outro).filter((f) => /\.(js|css)$/.test(f)).sort();
    assert.deepEqual(arquivos, deLa, `a lista de core/ difere de ${irma}`);
    for (const f of arquivos) {
      assert.ok(ler(path.join(CORE, f)) === ler(path.join(outro, f)), `core/${f} divergiu de ${irma}. Rode python tools/sincronizar.py`);
    }
  }
});
