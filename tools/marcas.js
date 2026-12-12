// Igual nas três calculadoras (tools/sincronizar.py copia). Contorno e etiqueta numerada por cima da página,
// no padrão dos prints do Guia. Uso: await marcar(page, cor, [{ sel, txt, lado: 'baixo'|'dentro', perto, pad }])
module.exports = async function marcar(page, cor, marcas) {
  await page.evaluate(({ cor, marcas }) => {
    document.querySelectorAll('.guia-marca').forEach((e) => e.remove());
    const dlg = [...document.querySelectorAll('dialog[open]')].pop();
    const raiz = dlg || document.body;
    const vh = innerHeight, vw = innerWidth;
    for (const m of marcas) {
      let el = document.querySelector(m.sel); if (el && m.perto) el = el.closest(m.perto);
      if (!el) { console.warn('sem', m.sel); continue; }
      const r = el.getBoundingClientRect(), p = m.pad ?? 6;
      const caixa = document.createElement('div');
      caixa.className = 'guia-marca';
      Object.assign(caixa.style, { position: 'fixed', left: (r.left - p) + 'px', top: (r.top - p) + 'px', width: (r.width + 2 * p) + 'px', height: (Math.min(r.bottom, vh - 4) - r.top + 2 * p) + 'px',
        border: '3px solid ' + cor, borderRadius: '12px', boxShadow: '0 0 0 3px #fff, 0 0 22px ' + cor + '66', zIndex: 2147483647, pointerEvents: 'none' });
      raiz.appendChild(caixa);
      const et = document.createElement('div');
      et.className = 'guia-marca'; et.textContent = m.txt;
      Object.assign(et.style, { position: 'fixed', zIndex: 2147483647, pointerEvents: 'none', background: cor, color: '#fff', font: '700 14px/1 system-ui, "Segoe UI", sans-serif',
        padding: '7px 12px', borderRadius: '999px', boxShadow: '0 0 0 3px #fff, 0 4px 14px rgba(0,0,0,.25)', whiteSpace: 'nowrap' });
      raiz.appendChild(et);
      const eh = et.offsetHeight, ew = et.offsetWidth;
      let top = m.lado === 'baixo' || r.top - p - eh - 4 < 4 ? r.bottom + p + 4 : r.top - p - eh / 2 - 2;
      if (m.lado === 'dentro') top = r.top + 6;
      et.style.top = Math.min(top, vh - eh - 6) + 'px';
      et.style.left = Math.max(6, Math.min(r.left + 4, vw - ew - 6)) + 'px';
    }
  }, { cor, marcas });
};
