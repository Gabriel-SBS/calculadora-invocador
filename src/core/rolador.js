  // Dados: rola no app ou você digita o que saiu na mesa. O campo de digitar sempre vale.
  // Arquivo igual nas três calculadoras (Curandeiro, Forjador e Cozinheiro).
  function rolarDado(lados) {
    var a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return 1 + (a[0] % lados);
  }

  // "3d100" -> { total, dados: [..] }; null se não for nesse formato
  function rolarFormula(f) {
    var m = /^(\d+)d(\d+)$/.exec(String(f || '').trim());
    if (!m) return null;
    var dados = [];
    for (var i = 0; i < +m[1]; i++) dados.push(rolarDado(+m[2]));
    return { total: dados.reduce(function (t, x) { return t + x; }, 0), dados: dados };
  }

  function rotuloCampo(inp) {
    var l = (document.querySelector('label[for="' + inp.id + '"]') || {}).textContent || inp.getAttribute('aria-label') || 'Rolagem';
    return l.replace(/\s+/g, ' ').trim();
  }

  // Botão [data-rolar="id id2"] preenche cada campo: soma os dados de data-dados="2d8"
  // se o campo tiver, senão 1 até o max dele. Dispara input e change, como quem digitou,
  // e copia o resultado num texto pronto para colar no Discord.
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-rolar]');
    if (!b) return;
    var ids = b.getAttribute('data-rolar'), nome = b.getAttribute('data-rotulo');
    var lista = ids.split(' '), partes = [];
    lista.forEach(function (id) {
      var inp = document.getElementById(id);
      if (!inp) return;
      var f = inp.getAttribute('data-dados') || ('1d' + (Number(inp.max) || 20));
      var r = rolarFormula(f);
      inp.value = r.total;
      partes.push((nome && lista.length === 1 ? '' : rotuloCampo(inp) + ': ') + f + (r.dados.length > 1 ? ' (' + r.dados.join(' + ') + ')' : '') + ' = **' + r.total + '**');
      inp.removeAttribute('data-resultado');
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      // quem trata o campo pode dizer o que o número significa (cor do ramo, tempero...)
      if (inp.getAttribute('data-resultado')) partes[partes.length - 1] += ' → ' + inp.getAttribute('data-resultado');
    });
    if (!partes.length) return;
    copiarRolagem(b, '🎲 ' + (nome ? '**' + nome + '**' + (lista.length === 1 ? ': ' : ' · ') : '') + partes.join(' · '),
      function () { return document.querySelector('[data-rolar="' + ids + '"]'); });
  });

  // Copia o texto da rolagem e mostra "Copiado" no botão. achar(): o botão de novo, se a tela redesenhou.
  function copiarRolagem(b, txt, achar) {
    if (!navigator.clipboard || !navigator.clipboard.writeText) return;
    var html = b.innerHTML, aria = b.getAttribute('aria-label');
    navigator.clipboard.writeText(txt).then(function () {
      if (!b.isConnected && achar) b = achar();
      if (!b) return;
      trocarIcone(b, ICO_DADO + ' Copiado');
      b.setAttribute('aria-label', 'Rolagem copiada para colar no Discord');
      setTimeout(function () { trocarIcone(b, html); if (aria) b.setAttribute('aria-label', aria); else b.removeAttribute('aria-label'); }, 1500);
    }, function () {});
  }

  function ramoDoD20(n) {
    for (var i = 0; i < RAMOS_DB.length; i++) {
      if (n >= RAMOS_DB[i].min && n <= RAMOS_DB[i].max) return RAMOS_DB[i];
    }
    return null;
  }

  var ICO_DADO = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></svg>';

  // nome: como a rolagem aparece no texto copiado para o Discord
  function botaoDado(ids, rotulo, aria, nome) {
    return '<button type="button" class="btn-ghost btn-dado" data-rolar="' + ids + '" aria-label="' + aria + '"' + (nome ? ' data-rotulo="' + nome + '"' : '') + '>' + ICO_DADO + ' ' + rotulo + '</button>';
  }

  // Tabela dos 8 Ramos (p. 148): faixa do d20, preço e venda.
  function desenharTabelaRamos(el) {
    el.innerHTML = RAMOS_DB.map(function (r) {
      return '<div class="ramo-row"><div class="ramo-row-top"><span class="ramo-row-name"><span class="ramo-dot ramo-' + r.id + '"></span>Ramo ' + r.nome + '</span>' +
        '<span class="ramo-row-meta">d20: ' + (r.min === r.max ? r.min : r.min + '–' + r.max) + ' · ' + fmtMoeda(r.preco) + ' (venda ' + fmtMoeda(r.preco / 2) + ')</span></div>' +
        '<p class="ramo-row-desc">' + r.desc + '</p></div>';
    }).join('');
  }

  // Forragear e Herbolário do dia (p. 148).
  // somar([{ id, qtd }], texto, forrageio) guarda no estoque do app e cuida do Desfazer;
  // se devolver um texto, ele entra no fim do aviso do forrageio (a Raiz do Curandeiro usa isso).
  // op.qtd: ramos por forrageio (2 no Guia, 4 no Curandeiro, p. 45); op.teste: perícias do teste.
  function montarRamosMesa(raiz, somar, op) {
    op = op || {};
    var qtd = op.qtd || 2;
    var teste = op.teste || 'Natureza ou Sobrevivência';
    var loja = {}; // id -> quantidade à venda hoje
    raiz.innerHTML =
      '<div class="ramos-mesa">' +
        '<div class="ramos-mesa-bloco">' +
          '<p class="ramos-mesa-tit">Forragear <span class="magicos-sub">1 hora fora da cidade, teste de ' + teste + ' contra CD 14 (ou a do Mestre) · deu certo: ' + qtd + ' ramos da cor do d20' + (op.pagina ? ' (p. ' + op.pagina + ')' : ' (p. 148)') + '</span></p>' +
          (op.qtd ? '' : '<p class="magicos-note">Só forrageia quem tem proficiência em Kit de Herbalismo, Natureza ou Sobrevivência.</p>') +
          '<div class="ramos-mesa-linha">' +
            '<label class="sr-only" for="rm-forr">Resultado do d20 do forrageamento</label>' +
            '<input type="number" id="rm-forr" min="1" max="20" step="1" inputmode="numeric" placeholder="d20">' +
            botaoDado('rm-forr', 'Rolar', 'Rolar 1d20 no app', 'Forragear') +
            '<button type="button" class="btn-ghost btn-strong" id="rm-forr-ok" disabled>Somar ' + qtd + ' ramos</button>' +
          '</div>' +
          '<p class="ramos-mesa-res" id="rm-forr-res" aria-live="polite">Role o d20 na mesa e digite, ou role aqui.</p>' +
        '</div>' +
        '<div class="ramos-mesa-bloco">' +
          '<p class="ramos-mesa-tit">Herbolário do dia</p>' +
          '<p class="magicos-note">O Guia diz que o Mestre rola 1d20 para as cores disponíveis e 1d4 para a quantidade de cada, e que o estoque se renova todo dia (p. 148). Ele não diz quantas vezes rolar, então aqui cada lote é um d20 na Tabela para a cor e um d4 para a quantidade. Amarelo e Verde saem fácil, Branco e Preto só no 19 e no 20, cor repetida soma e cor que não saiu fica fora da loja. Combine com o Mestre quantos lotes usar. Compra pelo preço da Tabela, venda pela metade.</p>' +
          '<div class="ramos-mesa-linha">' +
            '<label for="rm-lotes">Lotes</label>' +
            '<input type="number" id="rm-lotes" min="1" max="20" step="1" inputmode="numeric" value="4">' +
            '<button type="button" class="btn-ghost btn-dado" id="rm-loja-rolar">' + ICO_DADO + ' Rolar a loja</button>' +
          '</div>' +
          '<div class="ramos-mesa-linha">' +
            '<label for="rm-herb-cor">Cor (d20)</label>' +
            '<input type="number" id="rm-herb-cor" min="1" max="20" step="1" inputmode="numeric">' +
            '<label for="rm-herb-qtd">Qtd. (d4)</label>' +
            '<input type="number" id="rm-herb-qtd" min="1" max="4" step="1" inputmode="numeric">' +
            botaoDado('rm-herb-cor rm-herb-qtd', 'Rolar', 'Rolar 1d20 e 1d4 no app', 'Herbolário') +
            '<button type="button" class="btn-ghost" id="rm-herb-ok">Anotar lote</button>' +
          '</div>' +
          '<ul class="ramos-loja" id="rm-loja" aria-live="polite"></ul>' +
        '</div>' +
      '</div>';

    var forr = raiz.querySelector('#rm-forr');
    var forrOk = raiz.querySelector('#rm-forr-ok');
    var forrRes = raiz.querySelector('#rm-forr-res');
    var elLoja = raiz.querySelector('#rm-loja');

    function lerD(inp, lados) {
      var n = Math.round(Number(inp.value));
      return n >= 1 && n <= lados ? n : 0;
    }

    forr.addEventListener('input', function () {
      var n = lerD(forr, 20);
      var r = n && ramoDoD20(n);
      forrOk.disabled = !r;
      if (r) forr.setAttribute('data-resultado', 'Ramo ' + r.nome);
      forrRes.innerHTML = r ? 'Saiu ' + n + ': <span class="ramo-dot ramo-' + r.id + '"></span> <strong>Ramo ' + r.nome + '</strong>.' : 'Digite um número de 1 a 20.';
    });
    var herbCorEl = raiz.querySelector('#rm-herb-cor');
    herbCorEl.addEventListener('input', function () {
      var r = ramoDoD20(lerD(herbCorEl, 20));
      if (r) herbCorEl.setAttribute('data-resultado', 'Ramo ' + r.nome);
    });
    forrOk.addEventListener('click', function () {
      var r = ramoDoD20(lerD(forr, 20));
      if (!r) return;
      var extra = somar([{ id: r.id, qtd: qtd }], 'Forrageou ' + qtd + ' Ramo ' + r.nome, true);
      forr.value = '';
      forrOk.disabled = true;
      forrRes.textContent = qtd + ' Ramo ' + r.nome + ' foram para o estoque.' + (extra || '');
    });

    function desenharLoja() {
      var ids = RAMOS_DB.filter(function (r) { return loja[r.id]; });
      elLoja.innerHTML = ids.length ? ids.map(function (r) {
        return '<li><span><span class="ramo-dot ramo-' + r.id + '"></span>' + loja[r.id] + '× Ramo ' + r.nome + ' <span class="magicos-sub">' + fmtMoeda(r.preco) + ' cada</span></span>' +
          '<button type="button" class="btn-ghost li-open-btn" data-loja="' + r.id + '">Comprei</button></li>';
      }).join('') + '<li><button type="button" class="btn-reset" data-loja-limpar>limpar a loja</button></li>' : '';
    }
    function anotar(cor, qtd) {
      var r = ramoDoD20(cor);
      if (r) loja[r.id] = (loja[r.id] || 0) + qtd;
    }
    raiz.querySelector('#rm-loja-rolar').addEventListener('click', function () {
      var n = Math.max(1, Math.min(20, Math.round(Number(raiz.querySelector('#rm-lotes').value)) || 4));
      loja = {};
      var lotes = [];
      for (var i = 0; i < n; i++) {
        var c = rolarDado(20), q = rolarDado(4);
        anotar(c, q);
        lotes.push('d20 ' + c + ' → ' + ramoDoD20(c).nome + ' ×' + q);
      }
      desenharLoja();
      copiarRolagem(this, '🎲 **Herbolário do dia** (' + n + ' lotes): ' + lotes.join(' · '));
    });
    raiz.querySelector('#rm-herb-ok').addEventListener('click', function () {
      var c = raiz.querySelector('#rm-herb-cor'), q = raiz.querySelector('#rm-herb-qtd');
      var cor = lerD(c, 20), qtd = lerD(q, 4);
      if (!cor || !qtd) { (cor ? q : c).focus(); return; }
      anotar(cor, qtd);
      c.value = ''; q.value = '';
      desenharLoja();
    });
    elLoja.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-loja]');
      if (b) {
        var id = b.getAttribute('data-loja'), r = RAMOS_DB.filter(function (x) { return x.id === id; })[0];
        somar([{ id: id, qtd: loja[id] }], 'Comprou ' + loja[id] + ' Ramo ' + r.nome + ' no herbolário');
        delete loja[id];
        desenharLoja();
      } else if (ev.target.closest('[data-loja-limpar]')) {
        loja = {};
        desenharLoja();
      }
    });
  }
