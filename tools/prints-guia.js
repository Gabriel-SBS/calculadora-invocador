// Refaz os prints do Guia (assets/tutorial/) com as marcações numeradas.
// Uso: node tools/prints-guia.js   (precisa do index.html montado: python build.py)
const fs = require('fs');
const path = require('path');
const marcar = require('./marcas.js');
const abrirNavegador = require('./navegador.js');
const raiz = path.join(__dirname, '..'), destino = path.join(raiz, 'assets', 'tutorial');
const url = 'file:///' + path.join(raiz, 'index.html').replace(/\\/g, '/');
const COR = '#e11d48';
(async () => {
  fs.mkdirSync(destino, { recursive: true });
  const b = await abrirNavegador();
  const page = await (await b.newContext({ viewport: { width: 1180, height: 740 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })).newPage();
  page.setDefaultTimeout(15000);
  const foto = async (n, marcas) => { await marcar(page, COR, marcas); await page.waitForTimeout(150); await page.screenshot({ path: path.join(destino, n), type: 'jpeg', quality: 80 }); await page.evaluate(() => document.querySelectorAll('.guia-marca').forEach((e) => e.remove())); };
  const topo = async (sel) => { await page.evaluate((s) => { document.querySelector(s).scrollIntoView({ block: 'start' }); window.scrollBy(0, -120); }, sel); await page.waitForTimeout(300); };
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('invocador-guia-visto', '1'); });
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(800);
  await page.fill('#f-nivel', '7'); await page.press('#f-nivel', 'Tab');
  await page.click('#ficha-btn'); await page.fill('#f-nome-pers', 'Ysolde do Ninho'); await page.press('#f-nome-pers', 'Tab');
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.addStyleTag({ content: 'canvas{display:none!important}' });

  await page.evaluate(() => window.scrollTo(0, 0));
  await foto('01-invocacao.jpg', [
    { sel: '#oficina-segmented', txt: '1 · Troque entre as 3 abas (teclas 1 a 3)' },
    { sel: '#f-nivel', perto: '.field-group', txt: '2 · Seu nível', lado: 'baixo' },
    { sel: '#result-card', txt: '3 · Resumo e Rolar ataque' }]);

  await page.fill('#f-ini', '14'); await page.press('#f-ini', 'Tab');
  await topo('#sec-mesa');
  await foto('02-mesa.jpg', [
    { sel: '#f-ini', perto: '.field-group', txt: '1 · Iniciativa: role ou digite' },
    { sel: '#lista-salvas', txt: '2 · Marque as duas salvaguardas' }]);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#tab-aba2'); await page.waitForTimeout(300);
  await page.fill('#f-sec-nome', 'Lobo atroz'); await page.fill('#f-sec-pv', '37');
  await page.fill('#f-sec-atq', '5'); await page.fill('#f-sec-dano', '2d6+3'); await page.press('#f-sec-dano', 'Tab');
  await page.click('#sec-invocar'); await page.waitForTimeout(300);
  await topo('#sec-espacos');
  await foto('03-magias.jpg', [
    { sel: '#espacos', txt: '1 · Espaços de magia: marque os gastos' },
    { sel: '#sec-form', txt: '2 · Invocar gasta o espaço' },
    { sel: '#sec-lista', txt: '3 · Ataque e rodadas de cada uma', lado: 'baixo' }]);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#tab-aba3'); await page.click('#arquetipo-seg [data-arquetipo="dragoes"]'); await page.waitForTimeout(400);
  await topo('#arquetipo-seg');
  await foto('04-especialidade.jpg', [
    { sel: '#arquetipo-seg', txt: '1 · Escolha o arquétipo' },
    { sel: '#arq-painel', txt: '2 · O que ele usa na mesa', lado: 'dentro' }]);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.click('#ficha-btn'); await page.waitForTimeout(500);
  await foto('05-ficha.jpg', [
    { sel: '#ficha-perfis', txt: '1 · Seus Invocadores' },
    { sel: '#ficha-carteira', txt: '2 · Carteira em PO, PP e PC', lado: 'baixo' }]);
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);

  await page.keyboard.press('Control+k'); await page.fill('#paleta-input', 'desc'); await page.waitForTimeout(400);
  await foto('06-atalhos.jpg', [
    { sel: '#paleta-input', txt: '1 · Ctrl+K: procure qualquer ação' }]);
  await page.context().close().catch(() => {});
  console.log('ok'); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
