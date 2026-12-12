  // Veste um <select> nativo com um menu no tema do site (vestirSelect) ou com
  // botões lado a lado (vestirSegmentado). O select continua no DOM, escondido,
  // e segue sendo a fonte da verdade: quem escolhe no menu muda o select e
  // dispara "change"; quem muda o select por código (sel.value = x) atualiza
  // o menu, porque o setter de value e selectedIndex é observado.
  var MSEL_DESC_VALUE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  var MSEL_DESC_INDEX = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');
  var mselAberto = null;

  function mselEl(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  // Embrulha o select e liga o "sync" a toda mudança dele
  function mselPreparar(sel, wrap, sync) {
    if (!wrap.contains(sel)) {
      if (sel.parentNode) sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
    }
    sel.classList.add('msel-nativo');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');
    Object.defineProperty(sel, 'value', {
      configurable: true,
      get: function () { return MSEL_DESC_VALUE.get.call(sel); },
      set: function (v) { MSEL_DESC_VALUE.set.call(sel, v); sync(); }
    });
    Object.defineProperty(sel, 'selectedIndex', {
      configurable: true,
      get: function () { return MSEL_DESC_INDEX.get.call(sel); },
      set: function (v) { MSEL_DESC_INDEX.set.call(sel, v); sync(); }
    });
    sel.addEventListener('change', sync);
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(sync).observe(sel, { attributes: true, attributeFilter: ['disabled', 'hidden', 'title'], childList: true, subtree: true });
    }
    // Clicar no <label> do select leva o foco para o controle visível
    Array.prototype.forEach.call(sel.labels || [], function (lb) {
      lb.addEventListener('click', function (ev) {
        ev.preventDefault();
        var alvo = wrap.querySelector('.msel-btn, .msel-seg-btn[aria-checked="true"], .msel-seg-btn');
        if (alvo) alvo.focus();
      });
    });
    sync();
  }

  function mselEscolher(sel, valor) {
    if (sel.value === valor) return;
    sel.value = valor;
    sel.dispatchEvent(new Event('input', { bubbles: true }));
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function mselRotulo(sel) {
    if (sel.getAttribute('aria-label')) return sel.getAttribute('aria-label');
    var lb = sel.labels && sel.labels[0];
    return lb ? lb.textContent.trim() : '';
  }

  function fecharMselAberto(devolverFoco) {
    if (!mselAberto) return;
    var m = mselAberto;
    mselAberto = null;
    m.menu.hidden = true;
    m.wrap.classList.remove('is-aberto');
    m.btn.setAttribute('aria-expanded', 'false');
    if (devolverFoco) m.btn.focus();
  }

  // opts: classe (do wrap), wrap e botao (já existentes no HTML, que então
  // cuidam do próprio texto), classeMenu e desenharOp(op, botaoDaOpcao).
  function vestirSelect(sel, opts) {
    var o = opts || {};
    var wrap = o.wrap || mselEl('div', 'msel' + (o.classe ? ' ' + o.classe : ''));
    var btn = o.botao;
    var txt = null;
    if (!btn) {
      btn = mselEl('button', 'msel-btn');
      btn.type = 'button';
      txt = mselEl('span', 'msel-txt');
      var seta = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      seta.setAttribute('class', 'msel-seta');
      seta.setAttribute('viewBox', '0 0 24 24');
      seta.setAttribute('aria-hidden', 'true');
      seta.innerHTML = '<path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
      btn.appendChild(txt);
      btn.appendChild(seta);
      wrap.appendChild(btn);
    }
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    var menu = mselEl('div', 'msel-menu' + (o.classeMenu ? ' ' + o.classeMenu : ''));
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;
    wrap.appendChild(menu);

    function sync() {
      btn.disabled = sel.disabled;
      wrap.hidden = sel.hidden;
      if (mselAberto && mselAberto.sel === sel) renderMenu();
      if (!txt) return;
      var op = sel.options[MSEL_DESC_INDEX.get.call(sel)];
      txt.textContent = op ? op.textContent : '';
      btn.title = sel.title || '';
      var r = mselRotulo(sel);
      btn.setAttribute('aria-label', r ? r + ': ' + txt.textContent : txt.textContent);
    }

    function itens() {
      return Array.prototype.slice.call(menu.querySelectorAll('.msel-op:not([disabled])'));
    }

    function renderMenu() {
      menu.innerHTML = '';
      menu.setAttribute('aria-label', mselRotulo(sel) || 'Opções');
      Array.prototype.forEach.call(sel.children, function (filho) {
        if (filho.tagName === 'OPTGROUP') {
          menu.appendChild(mselEl('div', 'msel-grupo', filho.label));
          Array.prototype.forEach.call(filho.children, addOp);
        } else addOp(filho);
      });
    }

    function addOp(op) {
      if (op.hidden) return;
      var b = mselEl('button', 'msel-op', op.textContent);
      b.type = 'button';
      b.tabIndex = -1;
      b.setAttribute('role', 'option');
      b.setAttribute('data-valor', op.value);
      var marcado = op.value === sel.value;
      b.setAttribute('aria-selected', marcado ? 'true' : 'false');
      if (op.disabled) b.disabled = true;
      if (o.desenharOp) o.desenharOp(op, b);
      b.addEventListener('click', function () {
        fecharMselAberto(true);
        mselEscolher(sel, op.value);
      });
      menu.appendChild(b);
    }

    function abrir() {
      if (btn.disabled) return;
      if (mselAberto) fecharMselAberto(false);
      renderMenu();
      menu.hidden = false;
      wrap.classList.add('is-aberto');
      btn.setAttribute('aria-expanded', 'true');
      mselAberto = { sel: sel, wrap: wrap, btn: btn, menu: menu };
      // Abre para cima quando não cabe embaixo
      menu.classList.remove('para-cima', 'para-esquerda');
      // Dentro de um diálogo, o limite é a área que rola, não a janela
      var area = btn.closest('.nov-body');
      var lim = area ? area.getBoundingClientRect() : { top: 0, bottom: window.innerHeight, right: document.documentElement.clientWidth };
      var r = menu.getBoundingClientRect();
      if (r.bottom > lim.bottom - 8 && btn.getBoundingClientRect().top - lim.top > r.height + 16) menu.classList.add('para-cima');
      if (r.right > lim.right - 8) menu.classList.add('para-esquerda');
      var alvo = menu.querySelector('[aria-selected="true"]') || itens()[0];
      if (alvo) { alvo.focus(); alvo.scrollIntoView({ block: 'nearest' }); }
    }

    btn.addEventListener('click', function () {
      if (mselAberto && mselAberto.sel === sel) fecharMselAberto(true); else abrir();
    });
    btn.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); abrir(); }
    });
    menu.addEventListener('keydown', function (ev) {
      var lista = itens();
      var i = lista.indexOf(document.activeElement);
      var prox = null;
      if (ev.key === 'ArrowDown') prox = lista[(i + 1) % lista.length];
      else if (ev.key === 'ArrowUp') prox = lista[(i - 1 + lista.length) % lista.length];
      else if (ev.key === 'Home') prox = lista[0];
      else if (ev.key === 'End') prox = lista[lista.length - 1];
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fecharMselAberto(true); return; }
      else if (ev.key === 'Tab') { fecharMselAberto(false); return; }
      else if (ev.key.length === 1) {
        // Digitar uma letra pula para a próxima opção que começa com ela
        var k = ev.key.toLowerCase();
        for (var n = 1; n <= lista.length; n++) {
          var c = lista[(i + n) % lista.length];
          if (c.textContent.trim().toLowerCase().indexOf(k) === 0) { prox = c; break; }
        }
      }
      if (prox) { ev.preventDefault(); prox.focus(); }
    });

    mselPreparar(sel, wrap, sync);
    return wrap;
  }

  // Poucas opções curtas (PO / PP / PC): botões lado a lado em vez de lista
  function vestirSegmentado(sel, opts) {
    var o = opts || {};
    var wrap = mselEl('div', 'msel-seg' + (o.classe ? ' ' + o.classe : ''));
    wrap.setAttribute('role', 'radiogroup');
    var botoes = [];

    function sync() {
      if (botoes.length !== sel.options.length) montar();
      var atual = sel.value;
      botoes.forEach(function (b) {
        var on = b.getAttribute('data-valor') === atual;
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.classList.toggle('active', on);
        b.tabIndex = on ? 0 : -1;
        b.disabled = sel.disabled;
      });
      wrap.hidden = sel.hidden;
      wrap.setAttribute('aria-label', mselRotulo(sel) || 'Opções');
    }

    function montar() {
      botoes.forEach(function (b) { b.remove(); });
      botoes = Array.prototype.map.call(sel.options, function (op) {
        var b = mselEl('button', 'msel-seg-btn', op.textContent);
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('data-valor', op.value);
        b.addEventListener('click', function () { mselEscolher(sel, op.value); });
        wrap.insertBefore(b, sel.parentNode === wrap ? sel : null);
        return b;
      });
    }

    wrap.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      var i = botoes.indexOf(document.activeElement);
      if (i < 0) return;
      ev.preventDefault();
      var prox = botoes[(i + (ev.key === 'ArrowRight' ? 1 : botoes.length - 1)) % botoes.length];
      prox.focus();
      prox.click();
    });

    montar();
    mselPreparar(sel, wrap, sync);
    return wrap;
  }

  document.addEventListener('pointerdown', function (ev) {
    if (mselAberto && !mselAberto.wrap.contains(ev.target)) fecharMselAberto(false);
  });
  window.addEventListener('resize', function () { fecharMselAberto(false); });
