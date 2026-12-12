  // Janela "O que tem de novo": histórico de versões. Cada app guarda o que já viu na chave do seu APP_ID
  (function initNovidades() {
    var KEY_VISTO = APP_ID + '-novidades-visto';
    var dialog = document.getElementById('novidades-dialog');
    var body = document.getElementById('novidades-body');
    var btnTop = document.getElementById('novidades-btn');
    var btnFoot = document.getElementById('novidades-foot-btn');
    var btnClose = document.getElementById('novidades-close');
    var verTop = document.getElementById('novidades-ver');
    if (!dialog || !body || typeof NOVIDADES === 'undefined' || !NOVIDADES.length) return;

    function getVisto() {
      try { return localStorage.getItem(KEY_VISTO) || ''; } catch (e) { return ''; }
    }
    function marcarVisto() {
      safeStorageSet(KEY_VISTO, NOVIDADES_VERSAO);
      if (btnTop) btnTop.classList.remove('has-unread');
    }

    if (verTop) verTop.textContent = NOVIDADES_VERSAO;
    if (btnTop && getVisto() !== NOVIDADES_VERSAO) {
      btnTop.classList.add('has-unread');
    }

    function criarBlocoLista(titulo, itens, classeTag) {
      if (!itens || !itens.length) return null;
      var sec = document.createElement('div');
      sec.className = 'nov-group';

      var tag = document.createElement('span');
      tag.className = 'nov-tag ' + classeTag;
      tag.textContent = titulo;
      sec.appendChild(tag);

      var ul = document.createElement('ul');
      ul.className = 'nov-list';
      for (var i = 0; i < itens.length; i++) {
        var li = document.createElement('li');
        li.textContent = itens[i];
        ul.appendChild(li);
      }
      sec.appendChild(ul);
      return sec;
    }

    function renderConteudo() {
      body.textContent = '';
      for (var i = 0; i < NOVIDADES.length; i++) {
        var rel = NOVIDADES[i];
        var isAtual = i === 0;

        if (isAtual) {
          var card = document.createElement('article');
          card.className = 'nov-release is-latest';

          var head = document.createElement('div');
          head.className = 'nov-rel-head';

          var badge = document.createElement('span');
          badge.className = 'nov-ver-badge';
          badge.textContent = rel.versao;
          head.appendChild(badge);

          var h3 = document.createElement('h3');
          h3.className = 'nov-rel-title';
          h3.textContent = rel.titulo;
          head.appendChild(h3);

          var pill = document.createElement('span');
          pill.className = 'nov-latest-pill';
          pill.textContent = 'Atual';
          head.appendChild(pill);

          card.appendChild(head);

          var blNovo = criarBlocoLista('O que chegou de novo', rel.novo, 'is-novo');
          if (blNovo) card.appendChild(blNovo);

          var blAlt = criarBlocoLista('O que foi alterado', rel.alterado, 'is-alt');
          if (blAlt) card.appendChild(blAlt);

          body.appendChild(card);
        } else {
          var det = document.createElement('details');
          det.className = 'nov-old';

          var sum = document.createElement('summary');
          sum.className = 'nov-old-summary';

          var b = document.createElement('span');
          b.className = 'nov-ver-badge is-dim';
          b.textContent = rel.versao;
          sum.appendChild(b);

          var t = document.createElement('span');
          t.className = 'nov-old-title';
          t.textContent = rel.titulo;
          sum.appendChild(t);

          det.appendChild(sum);

          var inner = document.createElement('div');
          inner.className = 'nov-old-body';

          var blN = criarBlocoLista('O que chegou de novo', rel.novo, 'is-novo');
          if (blN) inner.appendChild(blN);

          var blA = criarBlocoLista('O que foi alterado', rel.alterado, 'is-alt');
          if (blA) inner.appendChild(blA);

          det.appendChild(inner);
          body.appendChild(det);
        }
      }
    }

    var renderizado = false;
    function abrir() {
      if (!renderizado) {
        renderConteudo();
        renderizado = true;
      }
      marcarVisto();
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute('open', '');
      }
    }
    function fechar() {
      if (typeof dialog.close === 'function') {
        if (dialog.open) dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }

    if (btnTop) btnTop.addEventListener('click', abrir);
    if (btnFoot) btnFoot.addEventListener('click', abrir);
    if (btnClose) btnClose.addEventListener('click', fechar);

    dialog.addEventListener('click', function (ev) {
      if (ev.target === dialog) fechar();
    });
  })();
