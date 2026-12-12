// Igual nas três calculadoras. Abre o Chrome ou o Edge que já estiver instalado, sem janela.
const { chromium } = require('playwright');
module.exports = async function abrirNavegador() {
  for (const channel of ['chrome', 'msedge']) {
    try { return await chromium.launch({ channel, headless: true }); } catch (e) { /* tenta o próximo */ }
  }
  return chromium.launch({ headless: true });
};
