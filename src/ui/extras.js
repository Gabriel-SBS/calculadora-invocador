  // Extras da Ficha e do menu Mais: Caderno, Diário, Mesa (Regras da Casa e Homebrew), Modo Sessão,
  // Imprimir, Cartão PNG com Foundry e Roll20, Enciclopédia (Alt+E) e Modo Embutido.
  (function () {
    var $ = function (id) { return document.getElementById(id); };
    function E() { return perfilAtivo().estado; }
    function gravar() { salvarEstado(E()); }
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
    function dataCurta(ts) { return ts ? new Date(ts).toLocaleDateString('pt-BR') : ''; }
    function semMarcas(t) { return String(t).replace(/\*\*/g, ''); }
    function janela(dlg, fechar) {
      var antes = null;
      fechar.addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
      dlg.addEventListener('close', function () { if (antes && antes.focus) antes.focus(); });
      return function () { if (!dlg.open) { antes = document.activeElement; dlg.showModal(); } };
    }
    function registrarDiario(titulo, notas) {
      E().diario = [{ ts: Date.now(), titulo: String(titulo).slice(0, 120), notas: String(notas || '').slice(0, 2000) }].concat(E().diario).slice(0, 200);
    }

    // ---------- Caderno ----------
    var elNotas = $('c-notas');
    ligarEditorNotas({ textarea: elNotas, toolbar: $('c-toolbar'), preview: $('c-preview'), toggleBtn: $('c-preview-btn') });
    elNotas.addEventListener('input', function () { E().caderno.notas = elNotas.value.slice(0, 20000); gravar(); });
    function desenharCaderno() {
      if (document.activeElement !== elNotas) elNotas.value = E().caderno.notas;
      var ck = E().caderno.checklist;
      $('c-count').textContent = '· ' + plural(ck.length, 'item', 'itens');
      $('c-ck-lista').innerHTML = ck.map(function (c, i) {
        return '<li class="cad-ck-item' + (c.ok ? ' is-done' : '') + '"><label><input type="checkbox" data-ck="' + i + '"' + (c.ok ? ' checked' : '') + '> ' + esc(c.t) + '</label>' +
          '<button type="button" class="btn-remove" data-ck-rm="' + i + '" aria-label="Apagar ' + esc(c.t) + '" title="Apagar">' + ICON_X + '</button></li>';
      }).join('');
    }
    function addCk() {
      var t = $('c-ck-input').value.trim(); if (!t) return;
      if (E().caderno.checklist.length >= 100) return;
      E().caderno.checklist.push({ t: t.slice(0, 120), ok: false });
      $('c-ck-input').value = ''; gravar(); desenharCaderno();
    }
    $('c-ck-add').addEventListener('click', addCk);
    $('c-ck-input').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addCk(); } });
    $('c-ck-lista').addEventListener('change', function (ev) {
      var i = ev.target.getAttribute('data-ck'); if (i == null || !E().caderno.checklist[i]) return;
      E().caderno.checklist[i].ok = ev.target.checked; gravar(); desenharCaderno();
    });
    $('c-ck-lista').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-ck-rm]'); if (!b) return;
      E().caderno.checklist.splice(+b.getAttribute('data-ck-rm'), 1); gravar(); desenharCaderno(); $('c-ck-input').focus();
    });

    // ---------- Diário ----------
    function desenharDiario() {
      $('di-count').textContent = '· ' + plural(E().diario.length, 'registro', 'registros');
      $('di-lista').innerHTML = E().diario.map(function (d, i) {
        return '<li class="cad-ck-item"><span><strong>' + esc(d.titulo) + '</strong> <span class="field-hint">' + dataCurta(d.ts) + '</span>' +
          (d.notas ? '<br>' + esc(d.notas).replace(/\n/g, '<br>') : '') + '</span>' +
          '<button type="button" class="btn-remove" data-d-rm="' + i + '" aria-label="Apagar o registro ' + esc(d.titulo) + '" title="Apagar">' + ICON_X + '</button></li>';
      }).join('');
    }
    function addDiario() {
      var t = $('di-titulo').value.trim(); if (!t) { $('di-titulo').focus(); return; }
      registrarDiario(t, $('di-notas').value.trim());
      $('di-titulo').value = ''; $('di-notas').value = ''; gravar(); desenharDiario();
    }
    $('di-add').addEventListener('click', addDiario);
    ['di-titulo', 'di-notas'].forEach(function (id) { $(id).addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addDiario(); } }); });
    $('di-lista').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-d-rm]'); if (!b) return;
      E().diario.splice(+b.getAttribute('data-d-rm'), 1); gravar(); desenharDiario(); $('di-titulo').focus();
    });

    // ---------- Mesa: Regras da Casa (Modo Editor) e Homebrew ----------
    function msgMesa(t) { $('m-msg').textContent = t; }
    function mudouMesa() { salvarMesas(); desenharMesaFicha(); INV_API.redesenhar(); }
    function desenharMesaFicha() {
      var m = mesaAtiva();
      $('m-sel').innerHTML = MESAS.mesas.map(function (x) { return '<option value="' + x.id + '"' + (x.id === m.id ? ' selected' : '') + '>' + esc(x.nome) + '</option>'; }).join('');
      if (document.activeElement !== $('m-nome')) $('m-nome').value = m.nome;
      $('m-excluir').disabled = MESAS.mesas.length < 2;
      $('m-editor').innerHTML = Object.keys(EDITOR_PADRAO).map(function (k) {
        var r = EDITOR_ROTULOS[k];
        return '<div class="field-group"><label for="m-ed-' + k + '">' + esc(r[0]) + '</label><input id="m-ed-' + k + '" type="number" min="' + r[1] + '" max="' + r[2] + '" step="' + (k === 'curaDado' ? 2 : 1) + '" inputmode="numeric" data-ed="' + k + '" value="' + m.editor[k] + '" /></div>';
      }).join('');
      var mudadas = Object.keys(EDITOR_PADRAO).filter(function (k) { return m.editor[k] !== EDITOR_PADRAO[k]; }).length;
      $('m-editor-det').querySelector('summary').textContent = 'Modo Editor (regras da casa)' + (mudadas ? ' · ' + plural(mudadas, 'mudança', 'mudanças') : '');
      $('m-count').textContent = '· ' + m.criaturas.length;
      $('m-c-lista').innerHTML = m.criaturas.map(function (c, i) {
        return '<li class="cad-ck-item"><span><strong>' + esc(c.nome) + '</strong> <span class="field-hint">' + [c.nd ? 'ND ' + c.nd : '', c.pv ? c.pv + ' PV' : '', c.atq !== '' && c.atq != null ? 'ataque ' + sinal(+c.atq) : '', c.dano].filter(Boolean).map(esc).join(' · ') + '</span></span>' +
          '<button type="button" class="btn-remove" data-mc-rm="' + i + '" aria-label="Apagar ' + esc(c.nome) + '" title="Apagar">' + ICON_X + '</button></li>';
      }).join('');
    }
    $('m-sel').addEventListener('change', function () { MESAS.ativa = this.value; mudouMesa(); msgMesa('Mesa trocada.'); });
    $('m-nome').addEventListener('input', function () { mesaAtiva().nome = this.value.replace(/[<>]/g, '').slice(0, 40) || 'Mesa'; salvarMesas(); });
    $('m-nome').addEventListener('change', desenharMesaFicha);
    $('m-nova').addEventListener('click', function () {
      if (MESAS.mesas.length >= MAX_MESAS) { msgMesa('Limite de ' + MAX_MESAS + ' mesas.'); return; }
      var m = mesaVazia('Mesa ' + (MESAS.mesas.length + 1)); MESAS.mesas.push(m); MESAS.ativa = m.id; mudouMesa(); $('m-nome').focus(); $('m-nome').select();
    });
    $('m-excluir').addEventListener('click', function () {
      if (MESAS.mesas.length < 2 || !window.confirm('Excluir a mesa "' + mesaAtiva().nome + '" com as regras e as criaturas dela?')) return;
      MESAS.mesas = MESAS.mesas.filter(function (m) { return m.id !== MESAS.ativa; }); MESAS.ativa = MESAS.mesas[0].id; mudouMesa(); msgMesa('Mesa excluída.');
    });
    $('m-editor').addEventListener('change', function (ev) {
      var k = ev.target.getAttribute('data-ed'); if (!k) return;
      var ed = {}; ed[k] = ev.target.value;
      mesaAtiva().editor = sanitizarEditor(Object.assign({}, mesaAtiva().editor, ed));
      mudouMesa(); var f = $('m-ed-' + k); if (f) f.focus();
      msgMesa(mesaAtiva().editor[k] === Number(ev.target.value) ? 'Regra da casa salva.' : 'Valor fora do permitido: ficou ' + mesaAtiva().editor[k] + '.');
    });
    $('m-editor-padrao').addEventListener('click', function () { mesaAtiva().editor = sanitizarEditor({}); mudouMesa(); msgMesa('De volta às regras do livro.'); });
    var CAMPOS_C = ['nome', 'nd', 'pv', 'atq', 'dano', 'des'];
    $('m-c-add').addEventListener('click', function () {
      var bruto = {}; CAMPOS_C.forEach(function (k) { bruto[k] = $('m-c-' + k).value; });
      var c = sanitizarCriatura(bruto);
      if (!c) { $('m-c-nome').focus(); msgMesa('Dê um nome à criatura.'); return; }
      if (bruto.dano.trim() && !danoValido(c.dano)) { $('m-c-dano').focus(); msgMesa('Escreva o dano como 1d8+2.'); return; }
      if (mesaAtiva().criaturas.length >= MAX_CRIATURAS) { msgMesa('Limite de ' + MAX_CRIATURAS + ' criaturas.'); return; }
      mesaAtiva().criaturas.push(c); CAMPOS_C.forEach(function (k) { $('m-c-' + k).value = ''; });
      mudouMesa(); $('m-c-nome').focus(); msgMesa(c.nome + ' entrou no Homebrew. Já aparece nas Invocações Secundárias.');
    });
    $('m-c-lista').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-mc-rm]'); if (!b) return;
      mesaAtiva().criaturas.splice(+b.getAttribute('data-mc-rm'), 1); mudouMesa(); $('m-c-nome').focus();
    });
    $('m-export').addEventListener('click', function () {
      var m = mesaAtiva();
      baixarArquivo(new Blob([JSON.stringify(montarPacoteMesa(m), null, 2)], { type: 'application/json' }), 'mesa-invocador-' + m.nome.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.json');
      msgMesa('Pacote baixado. Mande para os outros jogadores da mesa.');
    });
    $('m-import').addEventListener('click', function () { $('m-file').click(); });
    $('m-file').addEventListener('change', function () {
      var f = this.files && this.files[0]; this.value = ''; if (!f) return;
      f.text().then(function (txt) {
        var m = null; try { m = lerPacoteMesa(JSON.parse(txt)); } catch (e) {}
        if (!m) { msgMesa('Esse arquivo não é um pacote de mesa do Ninho.'); return; }
        if (MESAS.mesas.length >= MAX_MESAS) { msgMesa('Limite de ' + MAX_MESAS + ' mesas. Exclua uma antes.'); return; }
        MESAS.mesas.push(m); MESAS.ativa = m.id; mudouMesa(); msgMesa('Mesa "' + m.nome + '" importada e ativa.');
      });
    });

    // ---------- Modo Sessão: anota o que passou pelo aviso da tela e resume no fim ----------
    function desenharSessao() { $('sessao-btn').textContent = E().sessao ? 'Encerrar sessão' : 'Iniciar sessão'; }
    new MutationObserver(function () {
      var s = E().sessao, t = $('live-result').textContent.trim();
      if (!s || !t || s.log.length && s.log[s.log.length - 1].t === t) return;
      s.log.push({ ts: Date.now(), t: t.slice(0, 200) }); if (s.log.length > 300) s.log.shift();
      gravar();
    }).observe($('live-result'), { childList: true, characterData: true, subtree: true });
    $('sessao-btn').addEventListener('click', function () {
      var e = E();
      if (!e.sessao) {
        e.sessao = { inicio: Date.now(), usados: e.usados.reduce(function (a, b) { return a + b; }, 0), log: [] };
        gravar(); desenharSessao();
        $('live-result').textContent = 'Sessão iniciada. O que acontecer na tela vai para o resumo do fim.';
        return;
      }
      var s = e.sessao, min = Math.max(1, Math.round((Date.now() - s.inicio) / 60000));
      var ataques = s.log.filter(function (l) { return /ataca/.test(l.t); }).length;
      var invoc = s.log.filter(function (l) { return /aparece no fim da rodada/.test(l.t); }).length;
      var linhas = ['**Sessão de ' + (e.nomePersonagem || 'Invocador') + '** · ' + dataCurta(s.inicio) + ' · ' + (min >= 60 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min'),
        ataques + ' ataques rolados · ' + invoc + ' secundárias invocadas · ' + s.log.length + ' coisas anotadas'];
      s.log.slice(-12).forEach(function (l) { linhas.push('- ' + semMarcas(l.t)); });
      linhas.push('', INV_API.resumo());
      var txt = linhas.join('\n');
      registrarDiario('Sessão de ' + dataCurta(s.inicio), semMarcas(linhas.slice(1, -2).join('\n')));
      e.sessao = null; gravar(); desenharSessao(); desenharDiario();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(function () {});
      $('live-result').textContent = 'Sessão encerrada: resumo copiado e guardado no Diário.';
    });

    // ---------- Imprimir / PDF ----------
    function lista(itens, vazio) { return itens.length ? '<ul>' + itens.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<p>' + vazio + '</p>'; }
    function montarFolha() {
      var e = E(), linhas = INV_API.resumo().split('\n');
      $('print-sheet').innerHTML = '<h1>' + esc(semMarcas(linhas[0])) + '</h1><div class="print-cols"><div><h2>Invocação</h2>' + lista(linhas.slice(1).map(function (l) { return esc(semMarcas(l)); }), '') +
        '<h2>Secundárias favoritas</h2>' + lista(e.favoritas.map(function (f) { return esc(f.nome) + (f.pv ? ' · ' + f.pv + ' PV' : '') + (f.dano ? ' · ' + esc(f.dano) : ''); }), 'Nenhuma.') +
        '</div><div><h2>Caderno</h2><p>' + (e.caderno.notas ? esc(e.caderno.notas).replace(/\n/g, '<br>') : 'Sem anotações.') + '</p>' +
        lista(e.caderno.checklist.map(function (c) { return '[' + (c.ok ? 'x' : ' ') + '] ' + esc(c.t); }), '') +
        '<h2>Diário</h2>' + lista(e.diario.slice(0, 5).map(function (d) { return '<strong>' + esc(d.titulo) + '</strong> ' + dataCurta(d.ts) + (d.notas ? ': ' + esc(d.notas) : ''); }), 'Nenhum registro.') +
        '</div></div>';
    }
    $('print-btn').addEventListener('click', function () { montarFolha(); setTimeout(function () { window.print(); }, 60); });
    window.addEventListener('beforeprint', montarFolha);

    // ---------- Cartão PNG, ficha Foundry e macro Roll20 ----------
    var abrirCartao = janela($('cartao-dialog'), $('cartao-close')), corCartao = '';
    function cor(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
    function desenharCartao() {
      var d = INV_API.cartao(), cv = $('cartao-canvas'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
      var ac = corCartao || cor('--accent') || '#6a8f3a', fundo = '#16141a', txt = '#f1ece4', dim = '#b9b1a6';
      g.fillStyle = fundo; g.fillRect(0, 0, W, H);
      g.fillStyle = ac; g.fillRect(0, 0, W, 18); g.fillRect(0, H - 18, W, 18);
      g.strokeStyle = ac; g.lineWidth = 4; g.strokeRect(40, 58, W - 80, H - 116);
      var y = 150;
      g.fillStyle = dim; g.font = '600 34px "Work Sans", sans-serif'; g.fillText((d.dono ? 'Invocação de ' + d.dono : 'Ninho do Invocador').slice(0, 44), 90, y);
      y += 86; g.fillStyle = txt; g.font = '800 76px "Work Sans", sans-serif'; g.fillText(d.nome.slice(0, 22), 90, y);
      y += 60; g.fillStyle = ac; g.font = '700 38px "Work Sans", sans-serif'; g.fillText('Invocador ' + d.nivel + 'º · ' + d.arquetipo, 90, y);
      y += 110;
      [['PV', d.pv + '/' + d.pvMax], ['CA', d.ca], ['Prof.', '+' + d.prof]].forEach(function (k, i) {
        var x = 90 + i * 300;
        g.fillStyle = dim; g.font = '600 30px "Work Sans", sans-serif'; g.fillText(k[0], x, y);
        g.fillStyle = txt; g.font = '800 64px "Work Sans", sans-serif'; g.fillText(String(k[1]), x, y + 70);
      });
      y += 170;
      d.mods.forEach(function (m, i) {
        var x = 90 + (i % 3) * 300, yy = y + Math.floor(i / 3) * 120;
        g.fillStyle = dim; g.font = '600 30px "Work Sans", sans-serif'; g.fillText(m[0], x, yy);
        g.fillStyle = txt; g.font = '700 50px "Work Sans", sans-serif'; g.fillText(m[1] + ' (' + sinal(m[2]) + ')', x, yy + 56);
      });
      y += 280;
      g.fillStyle = dim; g.font = '600 30px "Work Sans", sans-serif'; g.fillText('Ataque', 90, y);
      g.fillStyle = txt; g.font = '700 44px "Work Sans", sans-serif';
      g.fillText(d.ataque ? (sinal(d.ataque.acerto) + (d.ataque.dano ? ' · ' + d.ataque.dano : '') + (d.ataque.vezes > 1 ? ' · ' + d.ataque.vezes + '×' : '')).slice(0, 40) : 'não pode atacar', 90, y + 56);
      y += 130;
      g.fillStyle = dim; g.font = '600 30px "Work Sans", sans-serif'; g.fillText('Deslocamento', 90, y);
      g.fillStyle = txt; g.font = '700 44px "Work Sans", sans-serif'; g.fillText(d.desloc.slice(0, 40), 90, y + 56);
      g.fillStyle = dim; g.font = '500 28px "Work Sans", sans-serif';
      g.fillText(($('cartao-sub').value.trim() || 'Ninho do Invocador · Segredos do Multiverso').slice(0, 50), 90, H - 90);
    }
    function avisoCartao(t) { $('cartao-aviso').textContent = t; }
    $('cartao-btn').addEventListener('click', function () { avisoCartao(''); desenharCartao(); abrirCartao(); });
    $('cartao-cores').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-cartao-cor]'); if (!b) return;
      corCartao = b.getAttribute('data-cartao-cor');
      $('cartao-cores').querySelectorAll('[data-cartao-cor]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); x.classList.toggle('active', x === b); });
      desenharCartao();
    });
    $('cartao-sub').addEventListener('input', desenharCartao);
    function nomeArquivo(ext) { return 'invocacao-' + INV_API.cartao().nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + ext; }
    $('cartao-baixar').addEventListener('click', function () {
      $('cartao-canvas').toBlob(function (b) { if (b) { baixarArquivo(b, nomeArquivo('.png')); avisoCartao('PNG baixado.'); } });
    });
    $('cartao-copiar').addEventListener('click', function () {
      if (!window.ClipboardItem || !navigator.clipboard || !navigator.clipboard.write) { avisoCartao('Este navegador não copia imagem. Use Baixar PNG.'); return; }
      $('cartao-canvas').toBlob(function (b) {
        navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]).then(function () { avisoCartao('Imagem copiada. Cole no Discord.'); }, function () { avisoCartao('Não deu para copiar. Use Baixar PNG.'); });
      });
    });
    // Ficha no formato de ator NPC do dnd5e (Foundry): Importar Dados no ator criado
    function fichaFoundry() {
      var d = INV_API.cartao(), ab = {};
      ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k, i) { ab[k] = { value: d.mods[i][1] }; });
      return {
        name: d.nome, type: 'npc',
        system: { abilities: ab, attributes: { hp: { value: d.pv, max: d.pvMax }, ac: { flat: d.ca, calc: 'flat' }, prof: d.prof },
          details: { biography: { value: '<p>' + esc(d.dono ? 'Invocação de ' + d.dono : 'Ninho do Invocador') + ' · Invocador ' + d.nivel + 'º · ' + esc(d.arquetipo) + '</p><p>Deslocamento: ' + esc(d.desloc) + '</p>' } } },
        items: d.ataque ? [{ name: 'Ataque Natural', type: 'weapon', system: { attack: { bonus: String(d.ataque.acerto - d.prof) }, damage: { base: { custom: { enabled: true, formula: d.ataque.dano || '0' } } } } }] : [],
        flags: { 'ninho-do-invocador': { resumo: semMarcas(INV_API.resumo()) } }
      };
    }
    $('cartao-foundry').addEventListener('click', function () {
      baixarArquivo(new Blob([JSON.stringify(fichaFoundry(), null, 2)], { type: 'application/json' }), nomeArquivo('-foundry.json'));
      avisoCartao('JSON baixado. No Foundry: crie um ator NPC, clique com o botão direito nele e use Importar Dados.');
    });
    $('cartao-roll20').addEventListener('click', function () {
      var d = INV_API.cartao(), at = d.ataque;
      var m = '&{template:default} {{name=' + d.nome + '}} {{PV=' + d.pv + '/' + d.pvMax + '}} {{CA=' + d.ca + '}} {{Deslocamento=' + d.desloc + '}}' +
        (at ? ' {{Ataque=[[1d20+' + at.acerto + ']]}}' + (at.dano ? ' {{Dano=[[' + at.dano + ']]' + (at.tipo ? ' ' + at.tipo : '') + '}}' : '') : '');
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(m).then(function () { avisoCartao('Macro copiada. No Roll20: Coleção › Macros › Nova, e cole.'); });
    });

    // ---------- Enciclopédia (Alt+E) ----------
    var abrirEnc = janela($('enc-dialog'), $('enc-close')), filtroEnc = 'todas';
    function itensEnc() {
      var out = [];
      Object.keys(INV_ARQUETIPOS).forEach(function (a) {
        var A = INV_ARQUETIPOS[a];
        Object.keys(A.carac).forEach(function (n) { out.push({ cat: 'carac', t: A.carac[n][0], meta: A.nome + ' · ' + n + 'º', d: A.carac[n][1] }); });
        Object.keys(A.magias).forEach(function (n, i) { A.magias[n].forEach(function (m) { out.push({ cat: 'magia', t: m, meta: A.nome + ' · ' + (i + 1) + 'º círculo', d: 'Magia de especialidade a partir do ' + n + 'º nível. Sempre preparada.' }); }); });
      });
      Object.keys(INV_CARAC_INVOCADOR).forEach(function (n) { INV_CARAC_INVOCADOR[n].forEach(function (c) { out.push({ cat: 'carac', t: c, meta: 'Invocador · ' + n + 'º', d: '' }); }); });
      INV_MUTACOES.forEach(function (t) { out.push({ cat: 'mutacao', t: t.nome, meta: t.grupo + (t.dado ? ' · d' + t.dado : ''), d: (t.itens || []).map(function (x, i) { return (i + 1) + ': ' + x; }).join(' · ') }); });
      INV_DRAGOES.forEach(function (d) { out.push({ cat: 'carac', t: 'Dragão ' + d[0], meta: 'Dragões', d: 'Dano e resistência: ' + d[1] + '.' }); });
      mesaAtiva().criaturas.forEach(function (c) { out.push({ cat: 'mesa', t: c.nome, meta: 'Homebrew · ' + mesaAtiva().nome, d: [c.nd ? 'ND ' + c.nd : '', c.pv ? c.pv + ' PV' : '', c.atq !== '' && c.atq != null ? 'ataque ' + sinal(+c.atq) : '', c.dano].filter(Boolean).join(' · ') }); });
      return out;
    }
    function desenharEnc() {
      var q = normalizeSearch($('enc-busca').value.trim());
      var lst = itensEnc().filter(function (x) { return (filtroEnc === 'todas' || x.cat === filtroEnc) && (!q || normalizeSearch(x.t + ' ' + x.meta + ' ' + x.d).indexOf(q) >= 0); });
      $('enc-count').textContent = plural(lst.length, 'resultado', 'resultados');
      $('enc-lista').innerHTML = lst.slice(0, 120).map(function (x) {
        return '<li class="enc-item"><h3>' + esc(x.t) + ' <span class="enc-meta">' + esc(x.meta) + '</span></h3>' + (x.d ? '<p>' + esc(x.d) + '</p>' : '') + '</li>';
      }).join('');
    }
    $('enc-btn').addEventListener('click', function () { desenharEnc(); abrirEnc(); $('enc-busca').focus(); });
    $('enc-busca').addEventListener('input', desenharEnc);
    $('enc-filtro').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-enc]'); if (!b) return;
      filtroEnc = b.getAttribute('data-enc');
      $('enc-filtro').querySelectorAll('[data-enc]').forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-checked', on ? 'true' : 'false'); });
      desenharEnc();
    });

    // ---------- Modo Embutido (?embed=1): dentro do site da Bancada, no protocolo bancada:* das irmãs ----------
    (function () {
      var embutido = /[?&]embed=1(?:&|$)/.test(window.location.search || '');
      if (!embutido) return;
      document.documentElement.setAttribute('data-embed', '1');
      function abaAtual() { var t = document.querySelector('[data-oficina][aria-selected="true"]'); return t ? t.getAttribute('data-oficina') : 'aba1'; }
      function resumo() { var d = INV_API.cartao(); return { nome: d.nome, nivel: d.nivel, arquetipo: d.arquetipo, pv: d.pv, pvMax: d.pvMax, ca: d.ca, carteira: E().carteira, texto: semMarcas(INV_API.resumo()) }; }
      function emitir(tipo, dados) {
        if (!window.parent || window.parent === window) return;
        try { window.parent.postMessage({ fonte: 'bancada-invocador', app: APP_ID, tipo: tipo, dados: dados || {}, ts: new Date().toISOString() }, '*'); } catch (e) {}
      }
      window.addEventListener('message', function (ev) {
        var msg = ev && ev.data; if (!msg || typeof msg !== 'object') return;
        if (msg.tipo === 'bancada:tema' && (msg.tema === 'light' || msg.tema === 'dark')) document.documentElement.setAttribute('data-theme', msg.tema);
        else if (msg.tipo === 'bancada:abrir-aba' && ['aba1', 'aba2', 'aba3'].indexOf(msg.aba) >= 0) $('tab-' + msg.aba).click();
        else if (msg.tipo === 'bancada:pedir-resumo') emitir('bancada:resumo', Object.assign({ aba: abaAtual() }, resumo()));
      });
      emitir('bancada:pronto', Object.assign({ versao: NOVIDADES_VERSAO, aba: abaAtual(), tema: document.documentElement.getAttribute('data-theme') || 'dark' }, resumo()));
    })();

    function desenhar() { desenharCaderno(); desenharDiario(); desenharMesaFicha(); desenharSessao(); }
    window.addEventListener('invocador-salvo', function () { if ($('ficha-dialog').open) { desenharCaderno(); desenharDiario(); } desenharSessao(); });
    desenhar();
  })();
