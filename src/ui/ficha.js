  // Ficha (Alt+F): Invocadores, Carteira, backup, link, Ponte e diagnóstico. Atalhos e paleta (Ctrl+K).
  // O estado é o mesmo objeto que app.js usa (perfilAtivo().estado); trocar de Invocador recarrega a página.
  (function () {
    var $ = function (id) { return document.getElementById(id); };
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    function est() { return perfilAtivo().estado; }
    function msg(txt) { $('ficha-msg').textContent = txt; $('live-result').textContent = txt; }

    // Link ?s= vindo de outra pessoa: entra como Invocador novo, se a pessoa quiser
    (function () {
      var q = new URLSearchParams(location.search).get('s');
      if (!q) return;
      var vindo = lerLinkInv(decodeJsonB64(q));
      history.replaceState(null, '', location.pathname + location.hash);
      if (!vindo) { window.alert('Esse link não é de um Invocador ou veio quebrado.'); return; }
      var nome = vindo.nomePersonagem || vindo.inv.nome || 'Invocador sem nome';
      if (PERFIS.perfis.length >= MAX_PERFIS || !window.confirm('Abrir ' + nome + ' (nível ' + vindo.nivel + ') como um Invocador novo neste navegador?')) return;
      var p = { id: novoIdPerfil(), estado: vindo };
      PERFIS.perfis.push(p); PERFIS.ativo = p.id;
      salvarEstado(vindo); location.reload();
    })();

    // Janelas: o botão abre; o X, o Esc e o clique fora fecham e devolvem o foco
    function janela(dlg, fechar) {
      var antes = null;
      fechar.addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
      dlg.addEventListener('close', function () { if (antes && antes.focus) antes.focus(); });
      return function (secao) {
        if (!dlg.open) { antes = document.activeElement; if (dlg === $('ficha-dialog')) desenhar(); dlg.showModal(); }
        if (secao) { var s = $(secao); s.scrollIntoView({ block: 'nearest' }); var f = s.querySelector('input, select'); if (f) f.focus(); }
      };
    }
    var abrirFicha = janela($('ficha-dialog'), $('ficha-close'));
    var abrirAtalhos = janela($('atalhos-dialog'), $('atalhos-close'));
    var abrirPaletaDlg = janela($('paleta-dialog'), $('paleta-close'));

    function barra() {
      var e = est(), i = PERFIS.perfis.indexOf(perfilAtivo()), nome = nomePerfil(perfilAtivo(), i);
      $('f-dot').textContent = nome.charAt(0).toUpperCase();
      $('pers-btn-nome').textContent = nome;
      $('pers-btn-meta').textContent = 'Nv ' + nivelValido(e.nivel) + ' · ' + INV_ARQUETIPOS[e.arquetipo].nome;
      $('f-carteira').textContent = fmtMoeda(totalPcCarteira(e.carteira) / 100);
    }
    function desenhar() {
      var e = est();
      $('f-perfil').innerHTML = PERFIS.perfis.map(function (p, i) {
        return '<option value="' + p.id + '"' + (p.id === PERFIS.ativo ? ' selected' : '') + '>' + esc(nomePerfil(p, i)) + '</option>';
      }).join('');
      if (document.activeElement !== $('f-nome-pers')) $('f-nome-pers').value = e.nomePersonagem;
      $('f-excluir').disabled = PERFIS.perfis.length < 2;
      $('f-novo').disabled = PERFIS.perfis.length >= MAX_PERFIS;
      ['po', 'pp', 'pc'].forEach(function (m) { if (document.activeElement !== $('c-' + m)) $('c-' + m).value = e.carteira[m]; });
      var usado = 0;
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf(APP_ID) === 0) usado += (localStorage.getItem(k) || '').length; }); } catch (err) {}
      var linhas = [
        ['Versão', NOVIDADES_VERSAO],
        ['Invocadores salvos', PERFIS.perfis.length + ' de ' + MAX_PERFIS],
        ['Espaço usado no navegador', (usado / 1024).toFixed(1) + ' KB'],
        ['Funciona sem internet', 'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'sim' : 'ainda não (abra uma vez pelo site)'],
        ['Tema', document.documentElement.getAttribute('data-theme') || 'do sistema']
      ];
      $('diag-box').innerHTML = linhas.map(function (l) { return '<div class="diag-row"><span>' + l[0] + '</span><strong>' + esc(l[1]) + '</strong></div>'; }).join('');
      $('diag-box').setAttribute('data-txt', linhas.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n'));
      barra();
    }
    window.addEventListener('invocador-salvo', barra);
    // Outra aba salvou: recarrega para não gravar por cima do que ela fez
    window.addEventListener('storage', function (ev) { if (ev.key === CHAVE_PERFIS) location.reload(); });

    $('pers-btn').addEventListener('click', function () { abrirFicha('ficha-perfis'); });
    $('ficha-btn').addEventListener('click', function () { abrirFicha(); });
    $('f-perfil').addEventListener('change', function () { PERFIS.ativo = this.value; salvarPerfis(); location.reload(); });
    $('f-nome-pers').addEventListener('input', function () { est().nomePersonagem = this.value.slice(0, 40); salvarEstado(est()); desenharPerfisSoNome(); });
    function desenharPerfisSoNome() {
      var o = $('f-perfil').querySelector('option[value="' + PERFIS.ativo + '"]');
      if (o) o.textContent = nomePerfil(perfilAtivo(), PERFIS.perfis.indexOf(perfilAtivo()));
    }
    $('f-novo').addEventListener('click', function () {
      if (PERFIS.perfis.length >= MAX_PERFIS) return;
      var p = { id: novoIdPerfil(), estado: estadoPadrao() };
      PERFIS.perfis.push(p); PERFIS.ativo = p.id; salvarEstado(p.estado); location.reload();
    });
    $('f-excluir').addEventListener('click', function () {
      if (PERFIS.perfis.length < 2) return;
      var i = PERFIS.perfis.indexOf(perfilAtivo());
      if (!window.confirm('Excluir ' + nomePerfil(perfilAtivo(), i) + ' de vez? A invocação, a Carteira e o resto dele somem deste navegador.')) return;
      PERFIS.perfis.splice(i, 1); PERFIS.ativo = PERFIS.perfis[0].id; salvarPerfis(); location.reload();
    });

    // Carteira
    ['po', 'pp', 'pc'].forEach(function (m) {
      $('c-' + m).addEventListener('input', function () { est().carteira = sanitizarCarteiraInv(Object.assign({}, est().carteira, (function () { var o = {}; o[m] = $('c-' + m).value; return o; })())); salvarEstado(est()); });
    });
    function pagar(valor, oque) {
      var r = pagarCarteira(est().carteira, valor);
      $('c-msg').textContent = r.ok ? 'Pago: ' + fmtMoeda(valor) + (oque ? ' (' + oque + ')' : '') + '. Sobrou ' + fmtMoeda(totalPcCarteira(r.carteira) / 100) + '.' : r.erro;
      if (!r.ok) return;
      est().carteira = r.carteira; salvarEstado(est()); $('c-pagar').value = ''; desenhar();
    }
    $('c-pagar-btn').addEventListener('click', function () { pagar(Number($('c-pagar').value) || 0); });
    $('c-armadura-btn').addEventListener('click', function () {
      var preco = Number($('c-pagar').value) || 0;
      if (!preco) { $('c-msg').textContent = 'Digite o preço normal da armadura em Pagar.'; $('c-pagar').focus(); return; }
      pagar(custoArmaduraSobMedida(preco), 'armadura sob medida, o dobro de ' + fmtMoeda(preco));
    });

    // Link, backup e Ponte
    $('link-btn').addEventListener('click', function () {
      var url = location.origin + location.pathname + '?s=' + encodeJsonB64(montarLinkInv(est()));
      if (!/^https?:/.test(location.protocol)) { msg('O link só funciona com o app aberto pelo site.'); return; }
      navigator.clipboard.writeText(url).then(function () { msg('Link copiado. Quem abrir recebe uma cópia deste Invocador.'); }, function () { msg('Não deu para copiar o link.'); });
    });
    $('backup-export-btn').addEventListener('click', function () {
      var b = montarBackupInv(PERFIS);
      baixarArquivo(new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' }), 'ninho-do-invocador-' + b.exportadoEm.slice(0, 10) + '.json');
      msg('Backup baixado com ' + PERFIS.perfis.length + ' Invocador' + (PERFIS.perfis.length > 1 ? 'es' : '') + '.');
    });
    function lerArquivo(input, fn) {
      var f = input.files && input.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () { var d = null; try { d = JSON.parse(r.result); } catch (e) {} input.value = ''; fn(d); };
      r.readAsText(f);
    }
    $('backup-import-btn').addEventListener('click', function () { $('backup-file').click(); });
    $('backup-file').addEventListener('change', function () {
      lerArquivo(this, function (d) {
        var r = lerBackupInv(d);
        if (!r.ok) { msg(r.erro); return; }
        var subst = $('backup-substituir').checked;
        var aviso = (r.checksumOk ? '' : 'O arquivo foi mexido depois de exportado. ') + (subst ? 'Substituir os ' + PERFIS.perfis.length + ' Invocadores daqui pelos ' + r.dados.perfis.length + ' do backup?' : 'Juntar os ' + r.dados.perfis.length + ' Invocadores do backup aos daqui?');
        if (!window.confirm(aviso)) return;
        var novos = subst ? r.dados : juntarPerfis(PERFIS, r.dados);
        PERFIS.perfis = novos.perfis; PERFIS.ativo = novos.ativo; salvarPerfis(); location.reload();
      });
    });
    $('ponte-export-btn').addEventListener('click', function () {
      baixarArquivo(new Blob([JSON.stringify(montarPacoteInv(est().carteira), null, 2)], { type: 'application/json' }), 'bancada-carteira-invocador.json');
      msg('Carteira exportada. Importe o arquivo na Ponte da outra calculadora.');
    });
    $('ponte-import-btn').addEventListener('click', function () { $('ponte-file').click(); });
    $('ponte-file').addEventListener('change', function () {
      lerArquivo(this, function (d) {
        var r = lerPacoteInv(d);
        if (!r.ok) { msg(r.erro); return; }
        var somar = $('ponte-somar').checked, c = est().carteira;
        est().carteira = somar ? { po: c.po + r.carteira.po, pp: c.pp + r.carteira.pp, pc: c.pc + r.carteira.pc } : r.carteira;
        salvarEstado(est()); desenhar();
        msg('Carteira ' + (somar ? 'somada' : 'trocada') + ' com a do ' + r.origem + ': agora ' + fmtMoeda(totalPcCarteira(est().carteira) / 100) + '.');
      });
    });
    $('diag-copiar').addEventListener('click', function () {
      copiarRolagem(this, 'Ninho do Invocador\n' + $('diag-box').getAttribute('data-txt'), function () { return $('diag-copiar'); });
    });

    // Paleta de comandos
    var ACOES = [
      ['Ir para Invocação', '1', function () { $('tab-aba1').click(); }],
      ['Ir para Magias', '2', function () { $('tab-aba2').click(); }],
      ['Ir para Especialidade', '3', function () { $('tab-aba3').click(); }],
      ['Abrir a Ficha', 'Alt+F', function () { abrirFicha(); }],
      ['Trocar de Invocador', 'Alt+P', function () { abrirFicha('ficha-perfis'); }],
      ['Carteira', 'Alt+C', function () { abrirFicha('ficha-carteira'); }],
      ['Resumo p/ Mestre', 'Alt+R', function () { $('copiar-btn').click(); }],
      ['Combate', 'Alt+B', function () { $('combate-btn').click(); }],
      ['Enciclopédia', 'Alt+E', function () { $('enc-btn').click(); }],
      ['Cartão PNG e VTT', '', function () { $('cartao-btn').click(); }],
      ['Imprimir / PDF', '', function () { $('print-btn').click(); }],
      ['Modo Sessão', '', function () { $('sessao-btn').click(); }],
      ['Caderno e Diário', '', function () { abrirFicha('ficha-caderno'); }],
      ['Mesa, Regras da Casa e Homebrew', '', function () { abrirFicha('ficha-mesa'); }],
      ['Rolar ataque da invocação', '', function () { $('tab-aba1').click(); $('principal-btn').click(); }],
      ['Descanso longo', '', function () { $('descanso-btn').click(); }],
      ['Exportar backup (.json)', '', function () { $('backup-export-btn').click(); }],
      ['Copiar link deste Invocador', '', function () { $('link-btn').click(); }],
      ['Ponte: exportar Carteira', '', function () { $('ponte-export-btn').click(); }],
      ['Diagnóstico', '', function () { abrirFicha('diag-box'); }],
      ['Novidades', '', function () { $('novidades-btn').click(); }],
      ['Guia com prints', '', function () { $('tutorial-btn').click(); }],
      ['Atalhos de teclado', '?', function () { abrirAtalhos(); }],
      ['Mudar tema claro ou escuro', '', function () { $('theme-btn').click(); }]
    ];
    var sel = 0, vis = ACOES;
    function desenharPaleta() {
      var q = normalizeSearch($('paleta-input').value || '');
      vis = ACOES.filter(function (a) { return !q || normalizeSearch(a[0] + ' ' + a[1]).indexOf(q) >= 0; });
      if (sel >= vis.length) sel = 0;
      $('paleta-list').innerHTML = vis.length ? vis.map(function (a, i) {
        return '<button type="button" class="paleta-item' + (i === sel ? ' is-sel' : '') + '" role="option" aria-selected="' + (i === sel) + '" data-i="' + i + '"><span>' + esc(a[0]) + '</span>' + (a[1] ? '<kbd>' + a[1] + '</kbd>' : '') + '</button>';
      }).join('') : '<p class="field-hint">Nenhuma ação com esse nome.</p>';
    }
    function rodar(i) { var a = vis[i]; if (!a) return; $('paleta-dialog').close(); a[2](); }
    function abrirPaleta() { sel = 0; $('paleta-input').value = ''; desenharPaleta(); abrirPaletaDlg(); setTimeout(function () { $('paleta-input').focus(); }, 20); }
    $('paleta-input').addEventListener('input', function () { sel = 0; desenharPaleta(); });
    $('paleta-input').addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (vis.length) { sel = (sel + (ev.key === 'ArrowDown' ? 1 : vis.length - 1)) % vis.length; desenharPaleta(); } }
      else if (ev.key === 'Enter') { ev.preventDefault(); rodar(sel); }
    });
    $('paleta-list').addEventListener('click', function (ev) { var b = ev.target.closest('[data-i]'); if (b) rodar(+b.getAttribute('data-i')); });
    $('atalhos-foot-btn').addEventListener('click', function () { abrirAtalhos(); });

    document.addEventListener('keydown', function (ev) {
      var k = (ev.key || '').toLowerCase();
      if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && k === 'k') { ev.preventDefault(); if ($('paleta-dialog').open) $('paleta-dialog').close(); else abrirPaleta(); return; }
      if (ev.altKey && !ev.ctrlKey && !ev.metaKey) {
        if (k === 'f') { ev.preventDefault(); if ($('ficha-dialog').open) $('ficha-dialog').close(); else abrirFicha(); }
        else if (k === 'p') { ev.preventDefault(); abrirFicha('ficha-perfis'); }
        else if (k === 'c') { ev.preventDefault(); abrirFicha('ficha-carteira'); }
        else if (k === 'r') { ev.preventDefault(); $('copiar-btn').click(); }
        else if (k === 'b') { ev.preventDefault(); $('combate-btn').click(); }
        else if (k === 'e') { ev.preventDefault(); $('enc-btn').click(); }
        return;
      }
      if (ev.key === '?' && !document.querySelector('dialog[open]') && !(ev.target.closest && ev.target.closest('input, textarea, select'))) { ev.preventDefault(); abrirAtalhos(); }
    });

    barra();
  })();
