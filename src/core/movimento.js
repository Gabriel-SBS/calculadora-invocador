  // Movimento da interface. Arquivo igual nas três calculadoras (Curandeiro, Forjador e Cozinheiro).
  // Regra: o que se usa toda hora é imediato; só anima o que é de vez em quando e veio do mouse ou do toque.
  var MOV_REDUZIDO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var movUltimoToque = { el: null, t: 0 };

  // Lembra onde a pessoa tocou: abrir janela pelo teclado (Alt+F, Ctrl+K) não anima
  document.addEventListener('pointerdown', function (ev) {
    movUltimoToque = { el: ev.target, t: Date.now() };
  }, true);
  function movVeioDoToque() { return Date.now() - movUltimoToque.t < 800; }

  // 1) Salvou: o botão pulsa e fica verde por um instante. Só quando o clique gravou algo de verdade.
  var MOV_SALVAR = /^\s*\+?\s*(salvar|adicionar|anotar|registrar|lançar|guardar|somar|comprei|criar)/i;
  var movBotaoClicado = null;
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button');
    if (!b || !(b.hasAttribute('data-salva') || MOV_SALVAR.test(b.textContent || ''))) return;
    movBotaoClicado = b;
    setTimeout(function () { movBotaoClicado = null; }, 0);
  }, true);
  (function () {
    var orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      var r = orig.apply(this, arguments);
      if (movBotaoClicado) {
        var b = movBotaoClicado;
        movBotaoClicado = null;
        b.classList.remove('mov-salvo');
        void b.offsetWidth; // reinicia a animação se clicar de novo
        b.classList.add('mov-salvo');
        setTimeout(function () { b.classList.remove('mov-salvo'); }, 700);
      }
      return r;
    };
  })();

  // 2) Janela por cima: aberta por um botão ou cartão, ela cresce a partir dele
  (function () {
    if (typeof HTMLDialogElement === 'undefined') return;
    var orig = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () {
      var r = orig.apply(this, arguments);
      var dlg = this;
      var origem = movVeioDoToque() && movUltimoToque.el && movUltimoToque.el.closest && movUltimoToque.el.closest('button, a, summary, [role="button"], .card');
      dlg.classList.toggle('mov-teclado', !movVeioDoToque());
      if (MOV_REDUZIDO || !origem || dlg.contains(origem) || !dlg.animate) return r;
      var card = dlg.querySelector('.nov-card') || dlg;
      var de = origem.getBoundingClientRect(), para = card.getBoundingClientRect();
      if (!de.width || !para.width) return r;
      dlg.classList.add('mov-expande');
      var dx = de.left - para.left, dy = de.top - para.top;
      var sx = Math.max(0.05, de.width / para.width), sy = Math.max(0.05, de.height / para.height);
      var anim = card.animate([
        { transformOrigin: 'top left', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: 0.6, borderRadius: '24px' },
        { transformOrigin: 'top left', transform: 'none', opacity: 1, borderRadius: '16px' }
      ], { duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
      // o conteúdo aparece já no tamanho certo, sem texto esticado
      Array.prototype.forEach.call(card.children, function (filho) {
        filho.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
      });
      anim.onfinish = anim.oncancel = function () { dlg.classList.remove('mov-expande'); };
      return r;
    };
  })();

  // 3) Ícone que vira outro: troca com um desfoque curto em vez de pular
  function trocarIcone(el, html) {
    el.innerHTML = html;
    if (MOV_REDUZIDO) return;
    el.classList.remove('mov-icone');
    void el.offsetWidth;
    el.classList.add('mov-icone');
  }

  // 4) Rolagem elástica no fim da página e das janelas (mouse e touchpad; no toque o celular já faz)
  (function () {
    if (MOV_REDUZIDO) return;
    var alvo = null, desloc = 0, timer = 0;
    function rolador(el) {
      for (; el && el !== document.body; el = el.parentElement) {
        var oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
      }
      return null;
    }
    function soltar() {
      if (!alvo) return;
      var el = alvo;
      el.style.transition = 'transform 450ms cubic-bezier(0.34, 1.56, 0.64, 1)';
      el.style.transform = 'translateY(0)';
      setTimeout(function () { if (el !== alvo || !desloc) { el.style.transition = ''; el.style.transform = ''; } }, 470);
      desloc = 0;
      alvo = null;
    }
    window.addEventListener('wheel', function (ev) {
      if (ev.ctrlKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      var sc = rolador(ev.target);
      var dlgAberto = document.querySelector('dialog[open]');
      if (!sc && dlgAberto) return; // fora da área que rola da janela: nada a esticar
      var topo, fim, mover;
      if (sc) {
        topo = sc.scrollTop <= 0; fim = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 1; mover = sc;
      } else {
        var se = document.scrollingElement || document.documentElement;
        topo = se.scrollTop <= 0; fim = se.scrollTop + window.innerHeight >= se.scrollHeight - 1;
        mover = document.querySelector('.page');
      }
      if (!mover || !((ev.deltaY < 0 && topo) || (ev.deltaY > 0 && fim))) { soltar(); return; }
      if (alvo !== mover) { soltar(); alvo = mover; }
      // quanto mais estica, menos anda (como borracha), até 60 px
      var max = 60;
      desloc += -ev.deltaY * 0.25 * (1 - Math.abs(desloc) / max);
      desloc = Math.max(-max, Math.min(max, desloc));
      mover.style.transition = 'none';
      mover.style.transform = 'translateY(' + desloc.toFixed(1) + 'px)';
      clearTimeout(timer);
      timer = setTimeout(soltar, 90);
    }, { passive: true });
  })();

  // 5) Menu "Mais" (lei de Hick): só as ações principais à vista; fecha ao clicar fora ou com Esc
  document.addEventListener('click', function (ev) {
    document.querySelectorAll('details.mais-acoes[open]').forEach(function (d) {
      if (!d.contains(ev.target)) d.open = false;
    });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    var d = ev.target.closest && ev.target.closest('details.mais-acoes[open]');
    if (!d) return;
    d.open = false;
    d.querySelector('summary').focus();
  });
