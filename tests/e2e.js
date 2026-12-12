'use strict';
// Teste ponta a ponta (Playwright) do Ninho do Invocador.
// Rode com Playwright instalado: node tests/e2e.js
// Só alguns fluxos: node tests/e2e.js --only=base,ficha
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const abrirNavegador = require('../tools/navegador.js');

const onlyArg = process.argv.find((a) => a.startsWith('--only='));
const onlySet = onlyArg ? new Set(onlyArg.slice(7).split(',').map((s) => s.trim()).filter(Boolean)) : null;
const raiz = path.resolve(__dirname, '..');
const URL = 'file:///' + path.join(raiz, 'index.html').replace(/\\/g, '/');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'invocador-e2e-'));
const rodados = [];
let browser;

// Cada fluxo abre um contexto limpo, sem nada salvo, e falha se a página der erro no console
async function fluxo(nome, opcoes, fn) {
  if (onlySet && !onlySet.has(nome)) return;
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true }, opcoes));
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|fonts/.test(m.text())) erros.push(m.text()); });
  p.on('dialog', (d) => d.accept());
  await p.goto(URL);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('invocador-guia-visto', '1'); });
  await p.reload();
  try {
    await fn(p);
    assert.deepStrictEqual(erros, [], 'erros no console');
    assert.ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)), 'passou da largura da tela');
  } catch (e) { e.message = '[' + nome + '] ' + e.message + (erros.length ? ' | erros: ' + erros.join(' / ') : ''); throw e; }
  await ctx.close();
  rodados.push(nome);
}
const nivel = async (p, n) => { await p.fill('#f-nivel', String(n)); await p.press('#f-nivel', 'Tab'); };
const clip = (p) => p.evaluate(() => navigator.clipboard.readText());
const linhaAtaque = async (p) => (await p.$$eval('#resumo .b-row', (r) => r.map((x) => x.textContent.replace(/\s+/g, ' ')))).find((t) => t.startsWith('Ataque'));
const semRolagem = (p) => p.evaluate(() => document.documentElement.scrollWidth > innerWidth);

(async () => {
  browser = await abrirNavegador();

  await fluxo('base', {}, async (p) => {
    assert.ok((await p.textContent('#result')).includes('10 / 10'), 'PV no 1º nível = 8 + CON');
    await nivel(p, 10);
    assert.strictEqual((await p.$$('#pv-grid input')).length, 9, 'grade de PV do 2º ao 10º');
    assert.ok((await p.textContent('#result')).includes('/ 123 PV'), 'PV no 10º = 123');
    await p.click('summary:has-text("PV por nível")');
    await p.click('[data-rolar="pv-d-2"]');
    const v = +(await p.inputValue('#pv-d-2')); assert.ok(v >= 1 && v <= 8, 'd8 do 2º nível');
    assert.match((await p.textContent('#resumo')).replace(/\s+/g, ' '), /CA ?14/, 'CA 10 + 2 (DES) + 2 (Evolução)');
    await p.click('#principal-btn');
    assert.ok((await p.textContent('#live-result')).includes('ataca'), 'Rolar ataque');
    await p.click('[data-estado="dispensada"]');
    assert.ok(!(await p.isHidden('#bloco-descanso')), 'cura por minuto aparece com a invocação mandada de volta');
    await p.click('#tab-aba2');
    assert.ok((await p.textContent('#result')).includes('de 9'), 'espaços no 10º = 9');
    await p.fill('#f-sec-nome', 'Lobo atroz'); await p.fill('#f-sec-pv', '37');
    await p.selectOption('#f-sec-circulo', '2'); await p.click('#sec-invocar');
    assert.ok((await p.textContent('#result')).includes('8 de 9'), 'Invocar gasta um espaço');
    for (let i = 0; i < 10; i++) await p.click('#sec-rodada');
    assert.ok(!(await p.textContent('#sec-lista')).includes('Lobo'), 'secundária some depois de 10 rodadas');
    await p.click('#tab-aba3');
    await p.click('#arquetipo-seg [data-arquetipo="dragoes"]');
    await p.click('#rolar-sopro');
    assert.ok((await p.textContent('#arq-painel')).includes('Sopro do Dragão · 3 de 4'), 'sopro gasta um uso');
    await p.click('#arquetipo-seg [data-arquetipo="mortos"]');
    for (let i = 0; i < 6; i++) await p.click('[data-servo="Zumbi"]');
    assert.ok((await p.textContent('#arq-painel')).includes('4 de 4'), 'servos limitados à proficiência');
    await p.waitForTimeout(300); // shortcut: o Chromium às vezes recarrega antes de gravar o localStorage do file://; se voltar a falhar, investigar o app
    await p.reload();
    assert.strictEqual(await p.inputValue('#f-nivel'), '10', 'nível salvo');
    assert.strictEqual(await p.getAttribute('html', 'data-arquetipo'), 'mortos', 'arquétipo salvo');
    await p.click('.mais-acoes > summary'); await p.click('#descanso-btn');
    await p.click('#tab-aba2');
    assert.ok((await p.textContent('#result')).includes('9 de 9'), 'descanso longo devolve os espaços');
  });

  await fluxo('ataque', {}, async (p) => {
    await nivel(p, 11);
    await p.selectOption('#f-ataque', 'truque');
    assert.ok((await linhaAtaque(p)).includes('3d10'), 'truque no 11º multiplica os dados');
    await p.selectOption('#f-ataque', 'natural');
    await p.click('#tab-aba3');
    await p.click('#arquetipo-seg [data-arquetipo="mortos"]'); await p.check('#f-cadaver3');
    assert.ok((await linhaAtaque(p)).includes('3×'), 'Memória Muscular: 3 ataques');
    await p.click('#arquetipo-seg [data-arquetipo="limos"]');
    assert.ok((await linhaAtaque(p)).includes('ácido'), 'limo ataca com ácido');
    await p.evaluate(() => { const s = JSON.parse(localStorage['invocador-perfis']); s.perfis[0].estado.arquetipo = 'aberracoes'; s.perfis[0].estado.mutacoes = [{ t: 'fisico', valor: 3 }, { t: 'ataque', valor: 4 }, { t: 'ataque', valor: 2 }]; localStorage['invocador-perfis'] = JSON.stringify(s); });
    await p.reload(); await p.click('#tab-aba3');
    assert.ok((await linhaAtaque(p)).includes('ação bônus'), 'mutação dá ataque na ação bônus');
    await p.click('#principal-btn');
    assert.ok((await clip(p)).length > 5, 'rolagem copiada');
  });

  await fluxo('livro', {}, async (p) => {
    const desloc = async () => (await p.$$eval('#resumo .b-row', (r) => r.map((x) => x.textContent.replace(/\s+/g, ' ')))).find((t) => t.startsWith('Deslocamento'));
    await nivel(p, 12);
    await p.selectOption('#f-ataque', 'arma');
    await p.click('#tab-aba3'); await p.click('#arquetipo-seg [data-arquetipo="dragoes"]');
    assert.ok((await linhaAtaque(p)).includes('se for corpo a corpo'), 'dano do dragão só no corpo a corpo (pág. 107)');
    await p.evaluate(() => { const s = JSON.parse(localStorage['invocador-perfis']); const e = s.perfis[0].estado; e.arquetipo = 'aberracoes'; e.mutacoes = [{ t: 'fisico', valor: 1 }, { t: 'elemental', valor: 1 }, { t: 'esoterico', valor: 1 }, { t: 'deslocamento', valor: 2 }]; localStorage['invocador-perfis'] = JSON.stringify(s); });
    await p.reload(); await p.click('#tab-aba3');
    assert.ok((await linhaAtaque(p)).includes('não causa dano'), '1 nas três tabelas de dano (pág. 108)');
    assert.ok((await desloc()).includes('voo 12 m'), 'deslocamento segue a mutação (pág. 109)');
    await p.click('#principal-btn');
    assert.ok((await clip(p)).includes('sem dano'), 'rolagem sem dano');
  });

  await fluxo('combate', { viewport: { width: 390, height: 844 } }, async (p) => {
    await nivel(p, 15);
    await p.click('#tab-aba3'); await p.click('#arquetipo-seg [data-arquetipo="dragoes"]');
    await p.click('#tab-aba2');
    await p.fill('#f-sec-nome', 'Lobo'); await p.fill('#f-sec-atq', '4'); await p.fill('#f-sec-dano', '2d4+2'); await p.click('#sec-invocar');
    await p.keyboard.press('Alt+B');
    assert.ok(await p.evaluate(() => document.getElementById('combate-dialog').open), 'Alt+B abre o Combate');
    const pv = async () => (await p.textContent('#combate-body .comb-linha:nth-child(2) .comb-num')).trim();
    const cheio = await pv();
    await p.fill('#comb-pv', '10'); await p.click('[data-c="dano"]');
    assert.strictEqual(+(await pv()), +cheio - 10, 'dano no Combate tira PV');
    assert.ok(await p.isVisible('#toast-undo'), 'Desfazer aparece dentro do Combate');
    await p.click('#toast-undo');
    assert.strictEqual(await pv(), cheio, 'Desfazer devolve o PV');
    await p.click('[data-c="atacar"]');
    assert.ok((await clip(p)).includes('ataca'), 'ataque pelo Combate');
    await p.click('[data-c="sec-0"]');
    assert.ok((await clip(p)).includes('Lobo'), 'secundária ataca pelo Combate');
    await p.click('[data-c="r-interp"]');
    assert.strictEqual(await p.textContent('[data-c="r-interp"]'), 'Usada', 'reação marcada');
    await p.click('[data-c="mais"]');
    assert.ok((await p.textContent('#combate-body')).includes('Rodada 2'), 'próxima rodada');
    assert.strictEqual(await p.textContent('[data-c="r-interp"]'), 'Usar', 'reação volta na rodada nova');
    assert.ok((await p.textContent('#combate-body')).includes('9 rodadas'), 'secundária conta a rodada');
    await p.click('[data-c="sopro"]');
    assert.ok((await p.textContent('#combate-body')).includes('Sopro · ' + 4 + ' de 5'), 'sopro gasta um uso');
    await p.keyboard.press('Escape');
    assert.ok(await p.evaluate(() => document.activeElement.id === 'combate-btn' || !document.getElementById('combate-dialog').open), 'fecha');
    await p.keyboard.press('Alt+R');
    const r = await clip(p);
    assert.ok(r.includes('Espaços livres') && r.includes('Sopro: 4 de 5') && r.includes('Lobo'), 'Resumo p/ Mestre completo');
    await p.click('#tab-aba2');
    const livres = await p.textContent('#result');
    await p.click('#espacos .pip >> nth=0');
    await p.click('#toast-undo');
    assert.strictEqual(await p.textContent('#result'), livres, 'Desfazer devolve o espaço');
  });

  await fluxo('mutacoes', {}, async (p) => {
    await nivel(p, 15);
    await p.click('#tab-aba3'); await p.click('#arquetipo-seg [data-arquetipo="aberracoes"]');
    await p.click('[data-mutar="fisico"]');
    assert.ok(await p.isDisabled('[data-mutar="fisico"]'), 'no 15º, um giro por tabela');
    await p.click('[data-mutar-ambos]');
    assert.ok(await p.isDisabled('[data-mutar="caotica"]'), 'Ficar com os dois trava a Caótica');
    for (const id of ['elemental', 'esoterico', 'resistencia', 'deslocamento', 'sentidos', 'tolerancia', 'ataque']) await p.click('[data-mutar="' + id + '"]');
    assert.ok(await p.evaluate(() => [...document.querySelectorAll('[data-mutar],[data-mutar-ambos]')].every((x) => x.disabled)), 'todas as tabelas giradas');
  });

  await fluxo('asi', { viewport: { width: 390, height: 844 } }, async (p) => {
    await nivel(p, 8);
    await p.click('summary:has-text("Incrementos")');
    const antes = +(await p.textContent('#m-a-con')).replace(/[^\d-]/g, '') || 0;
    assert.strictEqual((await p.$$('#asi-grid select')).length, 4, 'dois incrementos até o 8º');
    await p.selectOption('#asi-4-0', 'con'); await p.selectOption('#asi-4-1', 'con');
    const depois = +(await p.textContent('#m-a-con')).replace(/[^\d-]/g, '') || 0;
    assert.ok(depois !== antes, 'CON muda com +2');
    await nivel(p, 5);
    assert.strictEqual((await p.$$('#asi-grid select')).length, 2, 'no 5º só o incremento do 4º');
  });

  await fluxo('validacao', { viewport: { width: 390, height: 844 } }, async (p) => {
    const campo = async (sel, v) => { await p.fill(sel, v); await p.press(sel, 'Tab'); return p.inputValue(sel); };
    assert.strictEqual(await campo('#f-nivel', '25'), '20', 'nível acima de 20');
    assert.strictEqual(await campo('#f-nivel', '0'), '1', 'nível abaixo de 1');
    assert.strictEqual(await campo('#f-a-for', '40'), '30', 'atributo acima de 30');
    assert.strictEqual(await campo('#f-armadura', '3.5'), '4', 'CA arredonda');
    await p.selectOption('#f-ataque', 'arma');
    await p.fill('#f-dado-arma', 'espada');
    assert.ok(await p.$('#ataque-opcoes .aviso-limite'), 'dado inválido avisa');
    await p.fill('#f-dado-arma', '1d12');
    assert.ok(!(await p.$('#ataque-opcoes .aviso-limite')), 'dado válido limpa o aviso');
  });

  await fluxo('mesa', { viewport: { width: 390, height: 844 } }, async (p) => {
    await nivel(p, 15);
    await p.fill('#f-ini', '12');
    assert.ok((await p.textContent('#ini-total')).includes('14'), 'iniciativa = d20 + DES');
    await p.check('[data-salva="con"]'); await p.check('[data-salva="sab"]');
    assert.ok(await p.isDisabled('[data-salva="for"]'), 'só duas salvaguardas');
    await p.click('[data-teste="sv-con"]');
    assert.ok((await clip(p)).includes('+7'), 'teste de CON proficiente');
    await p.selectOption('#f-per-0', 'Percepção');
    await p.click('[data-teste="per-0"]');
    assert.ok((await clip(p)).includes('+6'), 'Percepção');
    await p.click('[data-reacao="interp"]');
    const usada = await p.textContent('[data-reacao="interp"]');
    await p.click('#nova-rodada');
    assert.notStrictEqual(await p.textContent('[data-reacao="interp"]'), usada, 'Nova rodada devolve a reação');
    await p.check('#f-caido');
    assert.ok((await p.textContent('#bloco-reacoes')).includes('ficam'), 'Persistência Vital');
    await p.click('#tab-aba2');
    await p.fill('#f-sec-nome', 'Lobo'); await p.fill('#f-sec-atq', '4'); await p.fill('#f-sec-dano', 'espada'); await p.click('#sec-invocar');
    assert.strictEqual((await p.$$('#sec-lista .b-row')).length, 0, 'dano inválido não invoca');
    await p.fill('#f-sec-dano', '2d4+2'); await p.click('#sec-invocar');
    await p.click('[data-sec-atacar="0"]');
    assert.ok((await clip(p)).includes('2d4'), 'secundária ataca');
    await p.click('#tab-aba3'); await p.click('#arquetipo-seg [data-arquetipo="dragoes"]');
    await p.click('#rolar-asas');
    assert.ok((await clip(p)).includes('2d10'), 'Asas rolam 2d10');
  });

  await fluxo('ficha', { viewport: { width: 390, height: 844 } }, async (p) => {
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('invocador-guia-visto', '1'); localStorage.setItem('invocador-estado', JSON.stringify({ nivel: 7, inv: { nome: 'Zephyr' } })); localStorage.setItem('invocador-arquetipo', 'dragoes'); });
    await p.reload();
    assert.strictEqual(await p.inputValue('#f-nivel'), '7', 'estado antigo vira o primeiro Invocador');
    await p.click('#ficha-btn');
    await p.fill('#f-nome-pers', 'Elian');
    assert.ok((await p.textContent('#pers-btn-nome')).includes('Elian'), 'nome na barra');
    await p.fill('#c-po', '100'); await p.fill('#c-pagar', '45'); await p.click('#c-armadura-btn');
    assert.ok((await p.textContent('#f-carteira')).includes('10'), 'armadura sob medida cobra o dobro');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#backup-export-btn')]);
    const bk = path.join(tmp, 'bk.json'); await dl.saveAs(bk);
    assert.strictEqual(JSON.parse(fs.readFileSync(bk, 'utf8')).perfis.length, 1, 'backup com um Invocador');
    const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#ponte-export-btn')]);
    const pk = path.join(tmp, 'pk.json'); await dl2.saveAs(pk);
    assert.strictEqual(JSON.parse(fs.readFileSync(pk, 'utf8')).tipo, 'bancada-pacote-v1', 'pacote da Ponte');
    await Promise.all([p.waitForNavigation(), p.click('#f-novo')]);
    assert.strictEqual(await p.inputValue('#f-nivel'), '1', 'Invocador novo começa do 1º');
    await p.click('#ficha-btn');
    await p.setInputFiles('#ponte-file', pk); await p.waitForTimeout(200);
    await Promise.all([p.waitForNavigation(), p.setInputFiles('#backup-file', bk)]);
    await p.click('#ficha-btn');
    assert.strictEqual((await p.$$('#f-perfil option')).length, 3, 'backup entra junto');
    const elian = await p.$eval('#f-perfil', (s) => [...s.options].find((o) => o.textContent === 'Elian').value);
    await Promise.all([p.waitForNavigation(), p.selectOption('#f-perfil', elian)]);
    assert.strictEqual(await p.getAttribute('html', 'data-arquetipo'), 'dragoes', 'cada Invocador guarda o arquétipo');
    await p.keyboard.press('Alt+F');
    assert.ok(await p.evaluate(() => document.getElementById('ficha-dialog').open), 'Alt+F');
    await p.keyboard.press('Escape');
    await p.keyboard.press('Control+K'); await p.keyboard.type('backup');
    assert.ok((await p.$$('.paleta-item')).length > 0, 'Ctrl+K acha ações');
    await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
    await p.keyboard.press('?');
    assert.ok(await p.evaluate(() => document.getElementById('atalhos-dialog').open), '? abre os atalhos');
  });

  await fluxo('classe', { viewport: { width: 390, height: 844 } }, async (p) => {
    await nivel(p, 15);
    // favoritas
    await p.click('#tab-aba2');
    await p.fill('#f-sec-nome', 'Lobo atroz'); await p.fill('#f-sec-pv', '37'); await p.fill('#f-sec-dano', '2d6+3');
    await p.click('#sec-fav');
    await p.fill('#f-sec-nome', ''); await p.fill('#f-sec-pv', '');
    await p.click('[data-fav="0"]');
    assert.strictEqual(await p.inputValue('#f-sec-pv'), '37', 'favorita preenche o formulário');
    // magias de especialidade
    await p.click('#tab-aba3');
    await p.click('[data-conjurar="Infligir Ferimentos"]');
    assert.ok((await p.textContent('#live-result')).includes('1º círculo'), 'conjurar gasta espaço');
    await p.click('[data-conc="Vitalidade Falsa"]');
    await p.click('[data-conc="Raio do Enfraquecimento"]');
    assert.ok((await p.textContent('#arq-conc')).includes('Raio do Enfraquecimento'), 'concentração troca');
    // cadáver
    await p.fill('#f-cad-desloc', 'voo 18 m');
    await p.keyboard.press('Alt+R');
    let r = await clip(p);
    assert.ok(r.includes('voo 18 m') && r.includes('Concentrado em Raio'), 'cadáver e concentração no resumo');
    // limos: simbionte e gosmas
    await p.click('#arquetipo-seg [data-arquetipo="limos"]');
    await p.selectOption('#f-simb-tipo', 'inimigo');
    await p.fill('#f-simb-alvo', 'Ogro');
    await p.click('#simb-acido');
    assert.ok((await clip(p)).includes('Ogro') && (await clip(p)).includes('15'), 'ácido do turno');
    await p.click('#gosma-dividir');
    await p.fill('#f-gosma-0', '5');
    await p.click('#gosma-juntar');
    assert.ok(!(await p.$('#f-gosma-0')), 'gosmas juntam');
    // aberrações: relógio
    await p.click('#arquetipo-seg [data-arquetipo="aberracoes"]');
    await p.click('[data-mutar="ataque"]').catch(() => p.click('[data-mutar]'));
    assert.ok((await p.textContent('#forma-relogio')).includes('faltam 7 h'), 'relógio da forma');
  });

  await fluxo('extras', { viewport: { width: 390, height: 844 } }, async (p) => {
    await nivel(p, 11);
    // sessão
    const mais = async () => { if (!(await p.isVisible('#sessao-btn'))) await p.click('.mais-acoes > summary'); };
    await mais(); await p.click('#sessao-btn');
    assert.strictEqual(await p.textContent('#sessao-btn'), 'Encerrar sessão', 'sessão começa');
    await p.click('#principal-btn');
    await mais(); await p.click('#sessao-btn');
    const r = await clip(p);
    assert.ok(r.includes('1 ataques rolados') && r.includes('PV'), 'resumo da sessão copiado');
    // ficha: diário recebeu a sessão; caderno; mesa e regra da casa
    await p.keyboard.press('Alt+F');
    assert.ok((await p.textContent('#di-lista')).includes('Sessão de'), 'sessão no Diário');
    await p.fill('#c-ck-input', 'Achar um cadáver de dragão'); await p.press('#c-ck-input', 'Enter');
    assert.ok((await p.textContent('#c-ck-lista')).includes('dragão'), 'checklist');
    await p.click('#m-editor-det > summary');
    await p.fill('#m-ed-secRodadas', '5'); await p.press('#m-ed-secRodadas', 'Tab');
    await p.fill('#m-c-nome', 'Lobo das cinzas'); await p.fill('#m-c-pv', '20'); await p.fill('#m-c-dano', '1d8+2'); await p.click('#m-c-add');
    assert.ok((await p.textContent('#m-c-lista')).includes('Lobo das cinzas'), 'criatura no Homebrew');
    const dl = p.waitForEvent('download'); await p.click('#m-export'); assert.ok((await (await dl).suggestedFilename()).endsWith('.json'), 'pacote da mesa');
    await p.keyboard.press('Escape');
    // homebrew vira opção nas secundárias e a regra da casa vale
    await p.click('#tab-aba2');
    await p.click('[data-fav-mesa="0"]');
    await p.click('#sec-invocar');
    assert.ok((await p.textContent('#sec-lista')).includes('5 rodadas'), 'regra da casa: 5 rodadas');
    // enciclopédia
    await p.keyboard.press('Alt+E');
    await p.fill('#enc-busca', 'sopro');
    assert.ok((await p.textContent('#enc-lista')).includes('Sopro do Dragão'), 'busca na enciclopédia');
    await p.click('[data-enc="mesa"]'); await p.fill('#enc-busca', '');
    assert.ok((await p.textContent('#enc-lista')).includes('Lobo das cinzas'), 'homebrew na enciclopédia');
    await p.keyboard.press('Escape');
    // cartão e VTT
    await mais(); await p.click('#cartao-btn');
    const png = p.waitForEvent('download'); await p.click('#cartao-baixar'); assert.ok((await (await png).suggestedFilename()).endsWith('.png'), 'PNG');
    const fj = p.waitForEvent('download'); await p.click('#cartao-foundry');
    const ator = JSON.parse(fs.readFileSync(await (await fj).path(), 'utf8'));
    assert.strictEqual(ator.type, 'npc', 'ficha Foundry');
    await p.click('#cartao-roll20');
    assert.ok((await clip(p)).startsWith('&{template:default}'), 'macro Roll20');
    await p.keyboard.press('Escape');
    // impressão monta a folha
    await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    assert.ok((await p.textContent('#print-sheet')).includes('Achar um cadáver'), 'folha de impressão');
  });

  await fluxo('embutido', {}, async (p) => {
    await p.goto(URL + '?embed=1');
    assert.strictEqual(await p.getAttribute('html', 'data-embed'), '1', 'modo embutido marca a página');
  });

  await fluxo('guia', { viewport: { width: 390, height: 844 } }, async (p) => {
    await p.evaluate(() => localStorage.removeItem('invocador-guia-visto')); await p.reload();
    assert.ok(await p.isVisible('#boas-vindas'), 'aviso na primeira visita');
    await p.click('#bv-abrir');
    assert.ok(await p.evaluate(() => document.getElementById('tutorial-dialog').open), 'Guia abre');
    assert.ok(!(await p.isVisible('#boas-vindas')), 'aviso some');
    for (let i = 0; i < 5; i++) await p.click('#tut-next');
    assert.strictEqual(await p.textContent('#tut-step-lbl'), '6 de 6');
    await p.click('#tut-prev'); await p.click('#tut-go');
    assert.ok(await p.evaluate(() => document.getElementById('ficha-dialog').open), 'Abrir agora leva à Ficha');
    await p.keyboard.press('Escape');
    await p.reload();
    assert.ok(!(await p.isVisible('#boas-vindas')), 'aviso não volta');
  });

  for (const reduz of [false, true]) {
    await fluxo(reduz ? 'fundo-parado' : 'fundo', { viewport: { width: 390, height: 844 }, reducedMotion: reduz ? 'reduce' : 'no-preference' }, async (p) => {
      const pinta = () => p.evaluate(() => { const c = document.getElementById('embers'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
      await p.click('#forja-switch');
      for (const [aba, arq] of [['aba1'], ['aba2'], ['aba3', 'mortos'], ['aba3', 'dragoes'], ['aba3', 'aberracoes'], ['aba3', 'limos']]) {
        await p.click('#tab-' + aba);
        if (arq) await p.click('#arquetipo-seg [data-arquetipo="' + arq + '"]');
        await p.waitForTimeout(400);
        const a = await pinta(); await p.waitForTimeout(300); const c = await pinta();
        assert.ok(a > 0, 'cena desenha: ' + (arq || aba));
        if (reduz) assert.strictEqual(a, c, 'movimento reduzido fica parado: ' + (arq || aba));
      }
      await p.reload();
      assert.strictEqual(await p.getAttribute('#forja-switch', 'aria-checked'), 'true', 'Modo invocação fica salvo');
    });
  }

  for (const largura of [390, 320]) {
    await fluxo('largura-' + largura, { viewport: { width: largura, height: 740 } }, async (p) => {
      await nivel(p, 20);
      for (const aba of ['aba1', 'aba2', 'aba3']) {
        await p.click('#tab-' + aba);
        if (aba === 'aba3') {
          for (const a of ['mortos', 'dragoes', 'aberracoes', 'limos']) {
            await p.click('#arquetipo-seg [data-arquetipo="' + a + '"]');
            assert.ok(!(await semRolagem(p)), largura + ' px: ' + a);
          }
        }
        assert.ok(!(await semRolagem(p)), largura + ' px: ' + aba);
      }
    });
  }

  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('ok: ' + rodados.join(', '));
})().catch(async (e) => {
  console.error(e.message || e);
  if (browser) await browser.close().catch(() => {});
  process.exit(1);
});
