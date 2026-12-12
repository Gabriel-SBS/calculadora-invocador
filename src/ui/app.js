  // Telas do Ninho: Invocação, Magias e Especialidade. Tudo salva sozinho no navegador.
  var INV_API = {}; // o que as telas extras (extras.js) leem do app
  (function () {
    var est = carregarEstado();
    var root = document.documentElement;
    var $ = function (id) { return document.getElementById(id); };
    var ATTRS = [['for', 'FOR'], ['des', 'DES'], ['con', 'CON'], ['int', 'INT'], ['sab', 'SAB'], ['car', 'CAR']];

    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
    function salvar() { salvarEstado(est); }
    function nv() { return nivelValido(est.nivel); }
    function arq() { return est.arquetipo; }
    root.setAttribute('data-arquetipo', est.arquetipo);
    function attrsInv() { return atributosFinais(est.inv.attrs, est.inv.asi, nv()); }
    function modInv(a) { return modAtributo(attrsInv()[a]); }
    function modConj() { return modAtributo(est.conjValor); }
    function pvMax() { return pvInvocacao(nv(), modInv('con'), est.inv.dadosPV); }
    function pvAtual() { var p = est.inv.pv; return p == null || p === '' ? pvMax() : Math.min(pvMax(), Math.max(0, +p)); }
    function nomeInv() { return est.inv.nome.trim() || 'Invocação Principal'; }
    function avisar(msg) { $('live-result').textContent = msg; }

    // Desfazer: a última ação que gastou algo volta com um toque (o aviso fica 8 s)
    var DESFAZER = null, desfTimer = 0;
    function guardarDesfazer(rotulo, antes) {
      DESFAZER = { json: antes || JSON.stringify(est), rotulo: rotulo };
      $('toast-msg').textContent = rotulo + '.';
      // janela modal aberta deixa o resto da página inerte: o aviso vai junto para dentro dela
      var aberta = document.querySelector('dialog[open]');
      (aberta || document.body).appendChild($('toast'));
      $('toast').classList.add('show');
      clearTimeout(desfTimer);
      desfTimer = setTimeout(function () { $('toast').classList.remove('show'); }, 8000);
    }
    $('toast-undo').addEventListener('click', function () {
      $('toast').classList.remove('show');
      if (!DESFAZER) return;
      var r = DESFAZER.rotulo;
      est = JSON.parse(DESFAZER.json); DESFAZER = null;
      salvar(); desenharTudo();
      if ($('combate-dialog').open) desenharCombate();
      avisar('Desfeito: ' + r + '.');
    });

    // Aviso embaixo do campo (o núcleo só confere o mínimo enquanto digita)
    function avisoCampo(input, msg) {
      var g = input.closest('.field-group'); if (!g) return;
      var p = g.querySelector('.aviso-limite');
      if (!msg) { if (p) p.remove(); if (input.getAttribute('aria-invalid') === 'true' && !g.querySelector('.field-error:not(.aviso-limite)')) input.setAttribute('aria-invalid', 'false'); return; }
      if (!p) { p = document.createElement('p'); p.className = 'field-error aviso-limite'; p.setAttribute('role', 'status'); g.appendChild(p); }
      p.textContent = msg;
    }
    // Ao sair do campo, número fora da faixa volta para o limite e o campo explica
    document.addEventListener('change', function (e) {
      var x = e.target;
      if (!x.matches || !x.matches('input[type="number"]') || x.value === '') return;
      var v = Number(x.value), mn = parseFloat(x.min), mx = parseFloat(x.max), novo = Math.round(v);
      if (isFinite(mx) && novo > mx) novo = mx;
      if (isFinite(mn) && novo < mn) novo = mn;
      if (novo === v) { avisoCampo(x, ''); return; }
      x.value = novo;
      x.dispatchEvent(new Event('input', { bubbles: true }));
      avisoCampo(x, (isFinite(mx) ? 'Vai de ' + mn + ' a ' + mx : 'Mínimo ' + mn) + '. Ficou ' + novo + '.');
    }, true);
    // Dado digitado (arma, truque): formato 1d8
    function conferirDado(input) {
      var ok = input.value.trim() === '' || /^\d+d\d+$/i.test(input.value.replace(/\s/g, ''));
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      avisoCampo(input, ok ? '' : 'Escreva o dado como 1d8 ou 2d6.');
    }
    function linha(label, valor, extra) {
      return '<div class="b-row' + (extra || '') + '"><span class="b-label">' + label + '</span><span class="b-value">' + valor + '</span></div>';
    }
    function segAtivo(sel, attr, valor) {
      document.querySelectorAll(sel + ' [' + attr + ']').forEach(function (b) {
        var on = b.getAttribute(attr) === valor;
        b.classList.toggle('active', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }

    // "1d8 + 4 + 1d10" -> total e o detalhe de cada dado
    function rolarExpr(expr) {
      var total = 0, partes = [];
      (String(expr).replace(/\s/g, '').replace(/−/g, '-').match(/[+-]?[^+-]+/g) || []).forEach(function (p) {
        var neg = p[0] === '-', s = p.replace(/^[+-]/, ''), r = rolarFormula(s);
        var v = r ? r.total : Number(s) || 0;
        total += neg ? -v : v;
        partes.push((neg ? '− ' : partes.length ? '+ ' : '') + (r ? s + (r.dados.length > 1 ? ' (' + r.dados.join('+') + ')' : ' (' + v + ')') : s));
      });
      return { total: total, texto: partes.join(' ') };
    }

    // ---------- Abas ----------
    var abas = document.querySelectorAll('#oficina-segmented [data-oficina]');
    function abrirAba(id) {
      est.aba = id;
      root.setAttribute('data-oficina', id);
      window.dispatchEvent(new CustomEvent('oficina-change', { detail: { oficina: root.getAttribute('data-oficina') } }));
      abas.forEach(function (b) {
        var ativa = b.getAttribute('data-oficina') === id;
        b.classList.toggle('active', ativa);
        b.setAttribute('aria-selected', ativa ? 'true' : 'false');
        var painel = document.getElementById(b.getAttribute('aria-controls'));
        if (painel) painel.hidden = !ativa;
      });
      safeStorageSet(APP_ID + '-oficina', id);
      salvar();
      desenharResumo();
    }
    abas.forEach(function (b) { b.addEventListener('click', function () { abrirAba(b.getAttribute('data-oficina')); }); });
    // Teclas 1 a 3 trocam de aba, como nas outras calculadoras
    document.addEventListener('keydown', function (ev) {
      if (ev.target.closest && ev.target.closest('input, textarea, select')) return;
      var b = abas[Number(ev.key) - 1];
      if (b && !ev.ctrlKey && !ev.altKey && !ev.metaKey) b.click();
    });

    // Arquétipo: a aba 3 assume a cor dele (tema.css, data-arquetipo)
    function escolherArquetipo(id) {
      root.setAttribute('data-arquetipo', id);
      window.dispatchEvent(new CustomEvent('oficina-change', { detail: { oficina: root.getAttribute('data-oficina') } }));
      segAtivo('#arquetipo-seg', 'data-arquetipo', id);
      est.arquetipo = id; salvar();
      desenharEspecialidade();
      desenharResumo();
    }
    document.querySelectorAll('#arquetipo-seg [data-arquetipo]').forEach(function (b) {
      b.addEventListener('click', function () { escolherArquetipo(b.getAttribute('data-arquetipo')); });
    });

    // ---------- Aba 1: Invocador e Invocação Principal ----------
    $('f-nivel').value = est.nivel;
    $('f-nivel').addEventListener('change', function () {
      est.nivel = nivelValido(this.value);
      this.value = est.nivel;
      salvar(); desenharTudo();
    });
    document.querySelectorAll('#conj-seg [data-conj]').forEach(function (b) {
      b.addEventListener('click', function () { est.conj = b.getAttribute('data-conj'); salvar(); desenharTudo(); });
    });
    $('f-conj-valor').value = est.conjValor;
    $('f-conj-valor').addEventListener('input', function () { est.conjValor = Number(this.value) || 10; salvar(); desenharMagias(); desenharResumo(); });

    $('attr-grid').innerHTML = ATTRS.map(function (a) {
      return '<div class="field-group"><label for="f-a-' + a[0] + '">' + a[1] + '</label>' +
        '<input id="f-a-' + a[0] + '" type="number" min="1" max="30" step="1" inputmode="numeric" data-attr="' + a[0] + '" value="' + est.inv.attrs[a[0]] + '" />' +
        '<span class="attr-mod" id="m-a-' + a[0] + '"></span></div>';
    }).join('');
    $('attr-grid').addEventListener('input', function (ev) {
      var a = ev.target.getAttribute('data-attr');
      if (!a) return;
      est.inv.attrs[a] = Number(ev.target.value) || 10;
      salvar(); desenharInvocacao(); desenharEspecialidade(); desenharResumo();
    });

    $('asi-grid').addEventListener('change', function (ev) {
      var l = ev.target.getAttribute('data-asi'); if (!l) return;
      var par = (est.inv.asi[l] || ['', '']).slice();
      par[+ev.target.getAttribute('data-i')] = ev.target.value;
      est.inv.asi[l] = par;
      salvar(); desenharInvocacao(); desenharEspecialidade(); desenharResumo();
    });
    $('f-talento').value = est.inv.talento;
    $('f-talento').addEventListener('input', function () { est.inv.talento = this.value; salvar(); });
    function desenharAsi() {
      var opc = [['', '—']].concat(ATTRS), h = '';
      INV_NIVEIS_ASI.forEach(function (l) {
        if (l > nv()) return;
        var par = est.inv.asi[l] || ['', ''];
        h += '<div class="field-group"><label for="asi-' + l + '-0">' + l + 'º nível</label><div class="ramos-mesa-linha">' + [0, 1].map(function (i) {
          return '<select id="asi-' + l + '-' + i + '" data-asi="' + l + '" data-i="' + i + '" aria-label="' + l + 'º nível, ' + (i + 1) + 'º ponto">' +
            opc.map(function (a) { return '<option value="' + a[0] + '"' + (par[i] === a[0] ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select>';
        }).join('') + '</div></div>';
      });
      $('asi-grid').innerHTML = h || '<p class="field-hint">O primeiro incremento chega no 4º nível.</p>';
    }

    $('f-inv-nome').value = est.inv.nome;
    $('f-inv-nome').addEventListener('input', function () { est.inv.nome = this.value; salvar(); desenharResumo(); });
    $('f-armadura').value = est.inv.armadura;
    $('f-armadura').addEventListener('input', function () { est.inv.armadura = this.value; salvar(); desenharResumo(); });
    $('f-ataque').value = est.inv.ataque;
    $('f-ataque').addEventListener('change', function () {
      est.inv.ataque = this.value;
      if (this.value === 'truque' && ['int', 'sab', 'car'].indexOf(est.inv.attrAtaque) < 0) est.inv.attrAtaque = 'car';
      if (this.value !== 'truque' && ['for', 'des'].indexOf(est.inv.attrAtaque) < 0) est.inv.attrAtaque = 'for';
      salvar(); desenharAtaque(); desenharResumo();
    });

    function desenharAtaque() {
      var t = est.inv.ataque, h = '';
      var attrsOk = t === 'truque' ? [['sab', 'SAB'], ['int', 'INT'], ['car', 'CAR']] : [['for', 'FOR'], ['des', 'DES']];
      if (t === 'natural') {
        h += '<div class="field-group"><label for="f-vezes">Vezes que escolheu</label><select id="f-vezes">' +
          [[1, '1 vez · 1d6'], [2, '2 vezes · 1d8'], [3, '3 vezes · 1d10']].map(function (o) {
            return '<option value="' + o[0] + '"' + (+est.inv.vezes === o[0] ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') + '</select></div>';
      } else if (t === 'arma') {
        h += '<div class="field-group"><label for="f-dado-arma">Dano da arma</label><input id="f-dado-arma" type="text" value="' + esc(est.inv.dadoArma) + '" placeholder="1d8" autocomplete="off" /></div>';
      } else {
        h += '<div class="field-group"><label for="f-truque">Truque</label><input id="f-truque" type="text" value="' + esc(est.inv.truque) + '" placeholder="Raio de Fogo" autocomplete="off" /></div>' +
          '<div class="field-group"><label for="f-dado-truque">Dano do truque no 1º nível</label><input id="f-dado-truque" type="text" value="' + esc(est.inv.dadoTruque) + '" placeholder="1d10" autocomplete="off" /><p class="field-hint">Sobe no 5º, 11º e 17º nível do Invocador. Hoje: ×' + truqueMult(nv()) + '</p></div>';
      }
      h += '<div class="field-group"><label for="f-attr-ataque">Atributo do ataque</label><select id="f-attr-ataque">' +
        attrsOk.map(function (a) { return '<option value="' + a[0] + '"' + (est.inv.attrAtaque === a[0] ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select></div>';
      $('ataque-opcoes').innerHTML = h;
    }
    $('ataque-opcoes').addEventListener('input', function (ev) {
      var id = ev.target.id;
      if (id === 'f-vezes') est.inv.vezes = +ev.target.value;
      if (id === 'f-dado-arma') est.inv.dadoArma = ev.target.value;
      if (id === 'f-truque') est.inv.truque = ev.target.value;
      if (id === 'f-dado-truque') est.inv.dadoTruque = ev.target.value;
      if (id === 'f-dado-arma' || id === 'f-dado-truque') conferirDado(ev.target);
      if (id === 'f-attr-ataque') est.inv.attrAtaque = ev.target.value;
      salvar(); desenharResumo();
    });

    function ataqueAtual() {
      var n = nv(), a = arq(), o = { nivel: n, tipo: est.inv.ataque, vezes: est.inv.vezes, mod: modInv(est.inv.attrAtaque), dadoArma: /^\d+d\d+$/i.test(String(est.inv.dadoArma).replace(/\s/g, '')) ? String(est.inv.dadoArma).replace(/\s/g, '').toLowerCase() : '1d8', dadoTruque: est.inv.dadoTruque };
      if (a === 'mortos' && n >= 11 && est.inv.cadaver3) o.tresAtaques = true;
      if (a === 'limos' && est.inv.ataque === 'natural') o.tipoDano = 'ácido';
      if (a === 'dragoes' && est.inv.ataque !== 'truque') o.tipoDano = 'ou ' + ((INV_DRAGOES.filter(function (d) { return d[0] === est.dragao; })[0] || INV_DRAGOES[9])[1]).toLowerCase() + (est.inv.ataque === 'arma' ? ' se for corpo a corpo' : '');
      var bonus = false;
      if (a === 'aberracoes') {
        o.bonusDano = danoVersatil(est.mutacoes);
        o.semDano = semDanoMutacao(est.mutacoes);
        mutacoesAtivas(est.mutacoes).forEach(function (m) {
          if (m.t !== 'ataque') return;
          if (m.valor === 1) o.semAtaque = true;
          else if (m.valor === 2) bonus = true;
          else if (m.valor === 3) o.tresAtaques = true;
          else o.extraD10 = (o.extraD10 || 0) + 1;
        });
      }
      var r = ataqueInvocacao(o);
      r.acaoBonus = bonus && !o.semAtaque;
      return r;
    }

    // Estado e PV
    document.querySelectorAll('#estado-seg [data-estado]').forEach(function (b) {
      b.addEventListener('click', function () {
        est.inv.estado = b.getAttribute('data-estado');
        if (est.inv.estado === 'caida') est.inv.pv = 0;
        salvar(); desenharInvocacao(); desenharResumo();
      });
    });
    $('f-pv').addEventListener('input', function () { est.inv.pv = this.value === '' ? null : Number(this.value); salvar(); desenharResumo(); });
    $('pv-cheio').addEventListener('click', function () { est.inv.pv = null; salvar(); desenharInvocacao(); desenharResumo(); });
    function mexerPv(delta) {
      if (!delta) return;
      guardarDesfazer((delta < 0 ? 'Dano de ' + (-delta) : 'Cura de ' + delta) + ' em ' + nomeInv());
      var novo = Math.min(pvMax(), Math.max(0, pvAtual() + delta));
      est.inv.pv = novo;
      if (novo === 0 && est.inv.estado === 'ativa') {
        est.inv.estado = 'caida';
        avisar(nomeInv() + ' caiu a 0 PV e voltou para o lugar de onde veio.');
      }
      salvar(); desenharInvocacao(); desenharResumo();
    }
    $('pv-dano').addEventListener('click', function () { mexerPv(-(Number($('f-dano').value) || 0)); });
    $('pv-cura').addEventListener('click', function () { mexerPv(Number($('f-dano').value) || 0); });
    $('f-cura-min').addEventListener('input', function () {
      $('f-cura-rol').setAttribute('data-dados', Math.max(1, Math.min(60, Number(this.value) || 1)) + 'd' + regraCasa('curaDado'));
    });
    function soproUsos(n) { return regraCasa('soproUsos') || proficiencia(n); }
    $('cura-aplicar').addEventListener('click', function () { mexerPv(Number($('f-cura-rol').value) || 0); $('f-cura-rol').value = ''; });

    $('pv-grid').addEventListener('input', function (ev) {
      var i = ev.target.getAttribute('data-pvn');
      if (i == null) return;
      est.inv.dadosPV[+i] = ev.target.value;
      salvar(); desenharInvocacao(); desenharResumo();
    });

    function desenharPvGrid() {
      var h = '';
      for (var l = 2; l <= nv(); l++) {
        var id = 'pv-d-' + l, v = est.inv.dadosPV[l - 2];
        h += '<div class="field-group"><label for="' + id + '">' + l + 'º nível</label><div class="ramos-mesa-linha">' +
          '<input id="' + id + '" type="number" min="1" max="8" step="1" inputmode="numeric" placeholder="5" data-dados="1d8" data-pvn="' + (l - 2) + '" value="' + esc(v == null ? '' : v) + '" />' +
          '<button type="button" class="btn-ghost btn-dado" data-rolar="' + id + '" data-rotulo="PV do ' + l + 'º nível" aria-label="Rolar 1d8 do ' + l + 'º nível">Rolar</button></div></div>';
      }
      $('pv-grid').innerHTML = h || '<p class="field-hint">No 1º nível a invocação tem 8 + CON. O d8 começa no 2º.</p>';
    }

    function desenharInvocacao() {
      var fin = attrsInv();
      ATTRS.forEach(function (a) { $('m-a-' + a[0]).textContent = (fin[a[0]] !== (Number(est.inv.attrs[a[0]]) || 10) ? '→ ' + fin[a[0]] + ' · ' : '') + sinal(modInv(a[0])); });
      desenharAsi();
      if ($('lista-salvas').childElementCount) desenharMesa();
      segAtivo('#estado-seg', 'data-estado', est.inv.estado);
      if (document.activeElement !== $('f-pv')) $('f-pv').value = pvAtual();
      $('f-pv').max = pvMax();
      $('bloco-descanso').hidden = est.inv.estado !== 'dispensada';
      $('aviso-caida').hidden = est.inv.estado !== 'caida';
    }

    function desenharCaracteristicas() {
      var inv = caracteristicasAte(INV_CARAC_INVOCADOR, nv()), pri = caracteristicasAte(INV_CARAC_INVOCACAO, nv());
      var nomesInv = inv.map(function (c) { return c[1]; });
      // as da invocação que o Invocador não tem (Ataque Extra, Evolução Arcana) entram marcadas
      var todas = inv.map(function (c) { return [c[0], c[1], '']; });
      pri.forEach(function (c) { if (nomesInv.indexOf(c[1]) < 0) todas.push([c[0], c[1], ' · só a invocação']); });
      todas.sort(function (a, b) { return a[0] - b[0]; });
      var vistos = {};
      $('lista-carac').innerHTML = todas.filter(function (c) {
        var k = c[0] + c[1]; if (vistos[k]) return false; vistos[k] = 1; return true;
      }).map(function (c) {
        return '<div class="b-row"><span class="b-label">' + esc(c[1]) + c[2] + '<span class="b-desc">' + esc(INV_RESUMO[c[1]] || '') + '</span></span><span class="b-value">' + c[0] + 'º</span></div>';
      }).join('');
    }


    // ---------- Na mesa: iniciativa, testes e reações ----------
    // Rolagem de criatura com acerto e dano digitados (secundárias, servos)
    function rolarCriatura(b, nome, acerto, dano, achar) {
      var d20 = rolarDado(20), a = Number(acerto) || 0;
      var txt = '🎲 **' + nome + '** ataca: 1d20 (' + d20 + ') ' + sinal(a) + ' = **' + (d20 + a) + '**' + (d20 === 20 ? ' · crítico!' : '');
      if (danoValido(dano)) { var r = rolarExpr(String(dano).replace(/\s/g, '')); txt += ' · dano ' + r.texto + ' = **' + r.total + '**'; }
      copiarRolagem(b, txt, achar); avisar(txt.replace(/\*\*/g, ''));
    }
    function rolarTeste(b, rotulo, mod) {
      var d20 = rolarDado(20), txt = '🎲 **' + nomeInv() + '** · ' + rotulo + ': 1d20 (' + d20 + ') ' + sinal(mod) + ' = **' + (d20 + mod) + '**';
      copiarRolagem(b, txt, function () { return document.querySelector('[data-teste="' + b.getAttribute('data-teste') + '"]'); });
      avisar(txt.replace(/\*\*/g, ''));
    }
    $('f-ini').value = est.inv.ini;
    $('f-ini').addEventListener('input', function () { est.inv.ini = this.value; salvar(); desenharMesa(); });
    [0, 1].forEach(function (i) {
      $('f-per-' + i).addEventListener('change', function () { est.inv.pericias[i] = this.value; salvar(); desenharMesa(); });
    });
    function desenharMesa() {
      var n = nv(), des = modInv('des'), ini = Number(est.inv.ini);
      if (document.activeElement !== $('f-ini')) $('f-ini').value = est.inv.ini;
      $('ini-total').textContent = 'd20 ' + sinal(des) + ' (DES)' + (est.inv.ini !== '' && ini ? ' = ' + (ini + des) : '');
      var sv = est.inv.salvaguardas, cheio = sv.length >= 2;
      $('lista-salvas').innerHTML = ATTRS.map(function (a) {
        var pro = sv.indexOf(a[0]) >= 0, m = testeInvocacao(n, modInv(a[0]), pro);
        return '<div class="b-row"><label class="b-label check-linha"><input type="checkbox" data-salva="' + a[0] + '"' + (pro ? ' checked' : '') + (cheio && !pro ? ' disabled' : '') + ' /> ' + a[1] + '</label>' +
          '<span class="b-acoes"><span class="b-value">' + sinal(m) + '</span><button type="button" class="btn-ghost btn-dado" data-teste="sv-' + a[0] + '" data-mod="' + m + '" data-rot="resistência de ' + a[1] + '" aria-label="Rolar resistência de ' + a[1] + '">Rolar</button></span></div>';
      }).join('');
      [0, 1].forEach(function (i) {
        $('f-per-' + i).innerHTML = '<option value="">—</option>' + INV_PERICIAS.map(function (p) {
          return '<option value="' + p[0] + '"' + (est.inv.pericias[i] === p[0] ? ' selected' : '') + '>' + p[0] + ' (' + p[1].toUpperCase() + ')</option>';
        }).join('');
      });
      $('lista-pericias').innerHTML = est.inv.pericias.filter(Boolean).map(function (nome, i) {
        var p = INV_PERICIAS.filter(function (x) { return x[0] === nome; })[0]; if (!p) return '';
        var m = testeInvocacao(n, modInv(p[1]), true);
        return '<div class="b-row"><span class="b-label">' + esc(nome) + '</span><span class="b-acoes"><span class="b-value">' + sinal(m) + '</span><button type="button" class="btn-ghost btn-dado" data-teste="per-' + i + '" data-mod="' + m + '" data-rot="' + esc(nome) + '" aria-label="Rolar ' + esc(nome) + '">Rolar</button></span></div>';
      }).join('');
      var h = '';
      if (n >= 5) {
        h += '<h3 class="sub-titulo">Reações</h3><div class="breakdown">' +
          reacao('interp', 'Interposição Instintiva', 'A até 3 m: um pula na frente do ataque e é acertado no lugar. Não vale em crítico.') +
          (n >= 7 ? reacao('sinc', 'Sincronia Vital', 'A até 3 m: um assume o teste de resistência do outro e conta como falha. Decide antes de rolar.') : '') +
          '</div><div class="ramos-mesa-linha"><button type="button" class="btn-ghost" id="nova-rodada">Nova rodada</button></div>';
      }
      if (n >= 14) {
        h += '<h3 class="sub-titulo">Persistência Vital</h3><label class="check-linha"><input type="checkbox" id="f-caido"' + (est.caido ? ' checked' : '') + ' /> Você (o Invocador) caiu a 0 PV</label>' +
          (est.caido ? '<p class="field-error">Você caiu, mas suas invocações ficam: a principal, os servos e as secundárias continuam agindo até você morrer. Só somem as que dependem de concentração.</p>' : '');
      }
      if (n >= 20) h += '<p class="field-hint">Escudo Invocado: se a invocação não estiver em campo e alguém te acertar, ela surge a até 3 m e leva o dano no seu lugar, sem ação.</p>';
      $('bloco-reacoes').innerHTML = h;
    }
    function reacao(id, nome, desc) {
      var usada = est.reacoes[id];
      return '<div class="b-row"><span class="b-label">' + nome + '<span class="b-desc">' + desc + '</span></span><span class="b-acoes"><button type="button" class="btn-ghost" data-reacao="' + id + '" aria-pressed="' + (usada ? 'true' : 'false') + '">' + (usada ? 'Usada' : 'Usar') + '</button></span></div>';
    }
    document.querySelector('[aria-labelledby="sec-mesa"]').addEventListener('change', function (ev) {
      var a = ev.target.getAttribute('data-salva');
      if (a) {
        est.inv.salvaguardas = est.inv.salvaguardas.filter(function (x) { return x !== a; });
        if (ev.target.checked) est.inv.salvaguardas.push(a);
        salvar(); desenharMesa();
      } else if (ev.target.id === 'f-caido') { est.caido = ev.target.checked; salvar(); desenharMesa(); }
    });
    document.querySelector('[aria-labelledby="sec-mesa"]').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-teste')) rolarTeste(b, b.getAttribute('data-rot'), +b.getAttribute('data-mod'));
      else if (b.hasAttribute('data-reacao')) { var id = b.getAttribute('data-reacao'); est.reacoes[id] = !est.reacoes[id]; salvar(); desenharMesa(); }
      else if (b.id === 'nova-rodada') { est.reacoes = { interp: false, sinc: false }; salvar(); desenharMesa(); avisar('Reações de volta.'); }
    });

    // ---------- Aba 2: Magias e Invocações Secundárias ----------
    function livres(c) { var e = espacosMagia(nv()); return (e[c - 1] || 0) - (est.usados[c - 1] || 0); }
    function ajustarUsados() {
      var e = espacosMagia(nv());
      est.usados = [0, 1, 2, 3, 4].map(function (i) { return Math.min(e[i] || 0, Math.max(0, est.usados[i] || 0)); });
    }

    function desenharMagias() {
      ajustarUsados();
      var n = nv(), m = modConj(), lista = est.conj === 'car' ? 'Feiticeiro' : 'Mago';
      $('conj-sub').textContent = 'Lista do ' + lista + ' (' + est.conj.toUpperCase() + ' ' + sinal(m) + '), até o 5º círculo';
      $('conj-numeros').innerHTML = [
        ['CD das magias', cdMagia(n, m)], ['Ataque de magia', sinal(ataqueMagia(n, m))],
        ['Magias preparadas', magiasPreparadas(n, m)], ['Truques conhecidos', truquesConhecidos(n)]
      ].map(function (c) { return '<div class="cm-card"><span class="cm-name">' + c[0] + '</span><strong class="cm-price">' + c[1] + '</strong></div>'; }).join('');

      var e = espacosMagia(n);
      $('espacos').innerHTML = e.map(function (total, i) {
        var pips = '';
        for (var k = 0; k < total; k++) {
          var gasto = k >= total - est.usados[i];
          pips += '<button type="button" class="pip' + (gasto ? ' gasto' : '') + '" data-circ="' + i + '" data-gasto="' + (gasto ? 1 : 0) + '" aria-label="' + (i + 1) + 'º círculo, espaço ' + (gasto ? 'gasto' : 'livre') + '"></button>';
        }
        return '<div class="b-row"><span class="b-label">' + (i + 1) + 'º círculo · ' + (total - est.usados[i]) + ' de ' + total + '</span><span class="pips">' + pips + '</span></div>';
      }).join('');

      var pode = n >= 3;
      $('sec-form').hidden = !pode;
      desenharFavs();
      $('sec-sub').textContent = pode ? 'Ação + espaço de magia: ND menor que o círculo, por 1 minuto' : 'Chegam no 3º nível do Invocador';
      var sel = $('f-sec-circulo'), antes = sel.value;
      sel.innerHTML = e.map(function (t, i) {
        var c = i + 1;
        return '<option value="' + c + '"' + (livres(c) > 0 ? '' : ' disabled') + '>' + c + 'º círculo · ND até ' + ndMaximo(c) + ' (' + livres(c) + ' livre' + (livres(c) === 1 ? '' : 's') + ')</option>';
      }).join('');
      if (antes && livres(+antes) > 0) sel.value = antes;
      else { var prim = e.findIndex(function (t, i) { return livres(i + 1) > 0; }); if (prim >= 0) sel.value = prim + 1; }
      $('sec-nd').textContent = livres(+sel.value) > 0 ? 'ND máximo: ' + ndMaximo(+sel.value) : 'Sem espaços livres. Descanse.';

      $('sec-lista').innerHTML = est.secundarias.map(function (s, i) {
        var atk = s.atq !== '' && s.atq != null ? sinal(+s.atq) + (danoValido(s.dano) ? ', ' + s.dano : '') : '';
        return '<div class="b-row sec-row"><span class="b-label">' + esc(s.nome) + '<span class="b-desc">ND até ' + s.nd + ' · ' + s.rodadas + ' rodada' + (s.rodadas === 1 ? '' : 's') + ' restante' + (s.rodadas === 1 ? '' : 's') + (atk ? ' · ataque ' + esc(atk) : '') + '</span></span>' +
          '<span class="b-acoes"><label class="mini-campo">PV <input type="number" min="0" step="1" inputmode="numeric" value="' + esc(s.pv) + '" data-sec-pv="' + i + '" aria-label="PV de ' + esc(s.nome) + '" /></label>' +
          '<label class="mini-campo">Ini <input type="number" min="-5" max="40" step="1" inputmode="numeric" value="' + esc(s.ini == null ? '' : s.ini) + '" data-sec-ini="' + i + '" aria-label="Iniciativa de ' + esc(s.nome) + '" /></label>' +
          (atk ? '<button type="button" class="btn-ghost btn-dado" data-sec-atacar="' + i + '">Atacar</button>' : '') +
          '<button type="button" class="btn-ghost" data-sec-tirar="' + i + '">Dispensar</button></span></div>';
      }).join('');
    }
    $('espacos').addEventListener('click', function (ev) {
      var b = ev.target.closest('.pip'); if (!b) return;
      var i = +b.getAttribute('data-circ');
      guardarDesfazer('Espaço de ' + (i + 1) + 'º círculo ' + (b.getAttribute('data-gasto') === '1' ? 'devolvido' : 'gasto'));
      est.usados[i] += b.getAttribute('data-gasto') === '1' ? -1 : 1;
      salvar(); desenharMagias(); desenharMagiasArq(); desenharResumo();
    });
    $('f-sec-circulo').addEventListener('change', function () { desenharMagias(); });
    var SEC_CAMPOS = [['nome', 'f-sec-nome'], ['pv', 'f-sec-pv'], ['atq', 'f-sec-atq'], ['dano', 'f-sec-dano'], ['des', 'f-sec-des']];
    function desenharFavs() {
      var mesa = mesaAtiva().criaturas, h = '';
      est.favoritas.forEach(function (f, i) {
        h += '<span class="fav-chip"><button type="button" class="btn-ghost" data-fav="' + i + '">' + esc(f.nome) + '</button><button type="button" class="btn-ghost fav-x" data-fav-tirar="' + i + '" aria-label="Tirar ' + esc(f.nome) + ' das favoritas">×</button></span>';
      });
      mesa.forEach(function (c, i) { h += '<button type="button" class="btn-ghost" data-fav-mesa="' + i + '" title="Criatura da mesa">' + esc(c.nome) + (c.nd ? ' · ND ' + esc(c.nd) : '') + '</button>'; });
      $('sec-favs').innerHTML = h ? '<span class="field-hint">Favoritas' + (mesa.length ? ' e criaturas da mesa' : '') + ':</span>' + h : '';
    }
    $('sec-favs').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-fav-tirar')) {
        guardarDesfazer(est.favoritas[+b.getAttribute('data-fav-tirar')].nome + ' saiu das favoritas');
        est.favoritas.splice(+b.getAttribute('data-fav-tirar'), 1); salvar(); desenharFavs(); $('sec-fav').focus(); return;
      }
      var f = b.hasAttribute('data-fav') ? est.favoritas[+b.getAttribute('data-fav')] : mesaAtiva().criaturas[+b.getAttribute('data-fav-mesa')];
      if (!f) return;
      SEC_CAMPOS.forEach(function (c) { $(c[1]).value = f[c[0]] == null ? '' : f[c[0]]; });
      avisar(f.nome + ' pronto para invocar. Escolha o espaço e toque em Invocar.');
    });
    $('sec-fav').addEventListener('click', function () {
      var c = sanitizarCriatura({ nome: $('f-sec-nome').value, pv: $('f-sec-pv').value, atq: $('f-sec-atq').value, dano: $('f-sec-dano').value, des: $('f-sec-des').value });
      if (!c) { $('f-sec-nome').focus(); avisoCampo($('f-sec-nome'), 'Escreva o nome da criatura para guardar.'); return; }
      avisoCampo($('f-sec-nome'), '');
      est.favoritas = est.favoritas.filter(function (f) { return f.nome.toLowerCase() !== c.nome.toLowerCase(); }).concat([c]).slice(-12);
      salvar(); desenharFavs(); avisar(c.nome + ' guardado nas favoritas.');
    });
    $('sec-invocar').addEventListener('click', function () {
      var c = +$('f-sec-circulo').value, nome = $('f-sec-nome').value.trim();
      if (!(livres(c) > 0)) { avisar('Não há espaço livre desse círculo.'); return; }
      if (!nome) { $('f-sec-nome').focus(); avisoCampo($('f-sec-nome'), 'Diga qual criatura vai aparecer.'); return; }
      avisoCampo($('f-sec-nome'), '');
      var dano = $('f-sec-dano').value.trim();
      if (dano && !danoValido(dano)) { $('f-sec-dano').focus(); avisoCampo($('f-sec-dano'), 'Escreva o dano como 1d6+2.'); return; }
      avisoCampo($('f-sec-dano'), '');
      guardarDesfazer(nome + ' invocado com um espaço de ' + c + 'º círculo');
      est.usados[c - 1]++;
      var ini = rolarDado(20) + (Number($('f-sec-des').value) || 0);
      est.secundarias.push({ nome: nome, nd: ndMaximo(c), pv: $('f-sec-pv').value, rodadas: regraCasa('secRodadas'), atq: $('f-sec-atq').value, dano: dano, ini: ini });
      ['f-sec-nome', 'f-sec-pv', 'f-sec-atq', 'f-sec-dano', 'f-sec-des'].forEach(function (id) { $(id).value = ''; });
      avisar(nome + ' aparece no fim da rodada, a até 18 metros. Iniciativa ' + ini + '.');
      salvar(); desenharMagias(); desenharResumo();
    });
    $('sec-rodada').addEventListener('click', function () {
      guardarDesfazer('Rodada passada');
      est.secundarias.forEach(function (s) { s.rodadas--; });
      est.reacoes = { interp: false, sinc: false }; desenharMesa();
      var foram = est.secundarias.filter(function (s) { return s.rodadas <= 0; }).map(function (s) { return s.nome; });
      est.secundarias = est.secundarias.filter(function (s) { return s.rodadas > 0; });
      if (foram.length) avisar(foram.join(', ') + ' desapareceu: passou 1 minuto.');
      salvar(); desenharMagias(); desenharResumo();
    });
    $('sec-lista').addEventListener('input', function (ev) {
      var i = ev.target.getAttribute('data-sec-pv'), j = ev.target.getAttribute('data-sec-ini');
      if (i != null) { est.secundarias[+i].pv = ev.target.value; salvar(); }
      if (j != null) { est.secundarias[+j].ini = ev.target.value; salvar(); }
    });
    $('sec-lista').addEventListener('click', function (ev) {
      var at = ev.target.closest('[data-sec-atacar]');
      if (at) { var s = est.secundarias[+at.getAttribute('data-sec-atacar')]; rolarCriatura(at, s.nome, s.atq, s.dano); return; }
      var b = ev.target.closest('[data-sec-tirar]'); if (!b) return;
      guardarDesfazer(est.secundarias[+b.getAttribute('data-sec-tirar')].nome + ' dispensado');
      est.secundarias.splice(+b.getAttribute('data-sec-tirar'), 1);
      salvar(); desenharMagias(); desenharResumo();
    });

    // ---------- Aba 3: Especialidade ----------
    // Círculo de cada magia de especialidade: as ganhas no 1º, 5º, 9º, 13º e 17º nível são de 1º a 5º círculo
    function magiasComCirculo(a, n) {
      var m = INV_ARQUETIPOS[a].magias, out = [];
      Object.keys(m).forEach(function (k, i) { if (+k <= n) m[k].forEach(function (nome) { out.push([nome, i + 1]); }); });
      return out;
    }
    function desenharMagiasArq() {
      var e = espacosMagia(nv());
      $('arq-magias').innerHTML = magiasComCirculo(arq(), nv()).map(function (m) {
        var livre = e.some(function (t, i) { return i + 1 >= m[1] && livres(i + 1) > 0; }), conc = est.concentracao === m[0];
        return '<div class="b-row"><span class="b-label">' + esc(m[0]) + '<span class="b-desc">' + m[1] + 'º círculo</span></span><span class="b-acoes">' +
          '<button type="button" class="btn-ghost" data-conjurar="' + esc(m[0]) + '" data-circ-min="' + m[1] + '"' + (livre ? '' : ' disabled') + '>Conjurar</button>' +
          '<button type="button" class="btn-ghost" data-conc="' + esc(m[0]) + '" aria-pressed="' + conc + '">' + (conc ? 'Concentrando' : 'Concentrar') + '</button></span></div>';
      }).join('');
      $('arq-conc').textContent = est.concentracao ? 'Concentrado em ' + est.concentracao + '. Outra magia de concentração encerra esta.' : '';
    }
    $('arq-magias').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-conjurar')) {
        var nome = b.getAttribute('data-conjurar'), min = +b.getAttribute('data-circ-min'), c = 0;
        for (var i = min; i <= 5; i++) if (livres(i) > 0) { c = i; break; }
        if (!c) { avisar('Sem espaço livre de ' + min + 'º círculo ou maior.'); return; }
        guardarDesfazer(nome + ' conjurada com um espaço de ' + c + 'º círculo');
        est.usados[c - 1]++;
        avisar(nome + ' conjurada (espaço de ' + c + 'º círculo).');
      } else if (b.hasAttribute('data-conc')) {
        var nc = b.getAttribute('data-conc'), velha = est.concentracao;
        est.concentracao = velha === nc ? '' : nc;
        avisar(est.concentracao ? (velha ? velha + ' acabou. ' : '') + 'Concentrado em ' + nc + '.' : 'Concentração encerrada.');
      } else return;
      var sel = b.hasAttribute('data-conc') ? '[data-conc="' + b.getAttribute('data-conc') + '"]' : '[data-conjurar="' + b.getAttribute('data-conjurar') + '"]';
      salvar(); desenharMagias(); desenharMagiasArq(); desenharResumo();
      var f = $('arq-magias').querySelector(sel); if (f && !f.disabled) f.focus();
    });
    function pipsHtml(total, usados, attr) {
      var h = '';
      for (var k = 0; k < total; k++) {
        var gasto = k >= total - usados;
        h += '<button type="button" class="pip' + (gasto ? ' gasto' : '') + '" ' + attr + '="' + (gasto ? 1 : 0) + '" aria-label="Uso ' + (k + 1) + (gasto ? ', gasto' : ', livre') + '"></button>';
      }
      return '<span class="pips">' + h + '</span>';
    }

    function mutacaoTexto(m) {
      var t = INV_MUTACOES.filter(function (x) { return x.id === m.t; })[0];
      if (m.imune) return m.valor === 1 ? 'Vulnerabilidade a todos os danos' : 'Imunidade a ' + t.itens[m.valor - 1].toLowerCase();
      return t.itens[m.valor - 1];
    }
    function desenharEspecialidade() {
      var a = arq(), n = nv(), p = '', sub = '';
      $('arq-carac').innerHTML = caracArquetipo(a, n).map(function (c) {
        return '<div class="b-row"><span class="b-label">' + esc(c[1]) + '<span class="b-desc">' + esc(c[2]) + '</span></span><span class="b-value">' + c[0] + 'º</span></div>';
      }).join('');
      desenharMagiasArq();

      if (a === 'mortos') {
        sub = 'Cadáver Pequeno, Médio ou Grande a até 9 m para chamar a invocação';
        if (n < 6) p = '<p class="field-hint">Os Servos Reanimados chegam no 6º nível.</p>';
        else {
          var max = servosMax(n);
          p = '<div class="arq-bloco"><h3>Servos Reanimados · ' + est.servos.length + ' de ' + max + '</h3>' +
            '<p class="field-hint">1 PV, duram 1 minuto e agem logo antes ou depois de você. Passou do limite, o mais antigo cai.</p>' +
            '<div class="ramos-mesa-linha"><button type="button" class="btn-ghost" data-servo="Esqueleto">Animar esqueleto</button><button type="button" class="btn-ghost" data-servo="Zumbi">Animar zumbi</button></div>' +
            '<div class="inv-linha"><div class="field-group"><label for="f-servo-atq">Ataque dos servos</label><input id="f-servo-atq" type="number" min="-5" max="20" step="1" inputmode="numeric" placeholder="+4" value="' + esc(est.servoAtaque.acerto) + '" /></div>' +
            '<div class="field-group"><label for="f-servo-dano">Dano</label><input id="f-servo-dano" type="text" placeholder="1d6+2" autocomplete="off" value="' + esc(est.servoAtaque.dano) + '" /></div></div>' +
            '<div class="breakdown">' + est.servos.map(function (s, i) {
              return '<div class="b-row"><span class="b-label">' + (i + 1) + '. ' + esc(s) + ' · 1 PV</span><span class="b-acoes">' +
                '<button type="button" class="btn-ghost btn-dado" data-servo-atacar="' + i + '">Atacar</button>' +
                '<button type="button" class="btn-ghost" data-servo-tirar="' + i + '">Destruído</button></span></div>';
            }).join('') + '</div></div>';
        }
        if (n >= 11) p += '<div class="arq-bloco"><h3>Memória Muscular</h3><label class="check-linha"><input type="checkbox" id="f-cadaver3"' + (est.inv.cadaver3 ? ' checked' : '') + ' /> O cadáver de agora tinha 3 ataques ou mais</label><p class="field-hint">Marcado, a invocação ataca 3 vezes com a ação de Ataque. O que o cadáver tinha vai para o resumo e o Combate.</p>' +
          '<div class="inv-linha">' + [['desloc', 'Deslocamentos', 'voo 18 m'], ['sentidos', 'Sentidos', 'visão no escuro 18 m'], ['resist', 'Resistências', 'frio, fogo'], ['danos', 'Tipos de dano', 'perfurante, veneno']].map(function (c) {
            return '<div class="field-group"><label for="f-cad-' + c[0] + '">' + c[1] + '</label><input id="f-cad-' + c[0] + '" type="text" maxlength="80" autocomplete="off" placeholder="' + c[2] + '" value="' + esc(est.cadaver[c[0]]) + '" /></div>';
          }).join('') + '</div></div>';
      } else if (a === 'dragoes') {
        var tipo = INV_DRAGOES.filter(function (d) { return d[0] === est.dragao; })[0] || INV_DRAGOES[9];
        sub = 'Dragão ' + tipo[0] + ' · dano ' + tipo[1].toLowerCase();
        p = '<div class="arq-bloco"><div class="field-group"><label for="f-dragao">Tipo de dragão</label><select id="f-dragao">' +
          INV_DRAGOES.map(function (d) { return '<option value="' + d[0] + '"' + (d[0] === tipo[0] ? ' selected' : '') + '>' + d[0] + ' · ' + d[1] + '</option>'; }).join('') +
          '</select><p class="field-hint">Resiste a ' + tipo[1].toLowerCase() + (n >= 11 ? ' (imune desde o 11º)' : '') + ' e pode trocar o dano corpo a corpo por ele.</p></div></div>';
        var dados = soproDados(n);
        if (dados) {
          var cd = soproCD(n, modInv('con')), usos = soproUsos(n);
          est.sopros = Math.min(est.sopros, usos);
          p += '<div class="arq-bloco"><h3>Sopro do Dragão · ' + (usos - est.sopros) + ' de ' + usos + '</h3>' +
            '<p class="field-hint">Cone de 4,5 m ou linha de 9 × 1,5 m. Teste de DES CD ' + cd + ' (8 + CON da invocação + proficiência). ' + dados + ' de ' + tipo[1].toLowerCase() + ', metade no sucesso.</p>' +
            '<div class="ramos-mesa-linha">' + pipsHtml(usos, est.sopros, 'data-sopro') + '<button type="button" class="btn-ghost btn-strong" id="rolar-sopro">Soprar (' + dados + ')</button></div></div>';
        } else p += '<p class="field-hint">O Sopro do Dragão chega no 6º nível.</p>';
        if (n >= 11) {
          p += '<div class="arq-bloco"><h3>Tamanho Dracônico · medo</h3>' +
            '<p class="field-hint">Ação bônus: quem a invocação escolher a até 24 m faz SAB CD ' + (8 + proficiencia(n) + modInv('car')) + ' (8 + proficiência + CAR da invocação) ou fica amedrontado por até 1 minuto. Repete o teste no fim de cada turno.</p></div>';
        }
        if (acoesLendarias(n)) {
          est.lendarias = Math.min(est.lendarias, 4);
          p += '<div class="arq-bloco"><h3>Força Lendária · ' + (4 - est.lendarias) + ' de 4</h3>' +
            '<p class="field-hint">Uma por rodada, no turno de outra criatura. Voltam ao amanhecer. Asas: quem estiver a 3 m faz DES CD ' + soproCD(n, modInv('con')) + ' ou sofre 2d10 de concussão e cai.</p>' +
            '<div class="ramos-mesa-linha">' + pipsHtml(4, est.lendarias, 'data-lendaria') + '<button type="button" class="btn-ghost btn-strong" id="rolar-asas"' + (est.lendarias >= 4 ? ' disabled' : '') + '>Asas (2d10)</button></div></div>';
        }
      } else if (a === 'aberracoes') {
        var mx = mutacoesMax(n), neg = est.mutacoes.some(mutacaoNegativa), cheio = est.mutacoes.length >= mx, dv = danoVersatil(est.mutacoes);
        var usada = function (id) { return n >= 15 && est.mutacoes.some(function (m) { return m.t === id; }); };
        var hf = regraCasa('formaHoras'), resta = est.formaInicio ? est.formaInicio + hf * 3600000 - Date.now() : 0;
        sub = 'Mutações: ' + est.mutacoes.length + ' de ' + mx + ' · a mesma forma dura ' + hf + ' horas';
        p = '<p class="field-hint forma-relogio" id="forma-relogio">' + (!est.formaInicio ? 'O relógio da forma começa na primeira mutação.' :
          resta > 0 ? 'Forma atual: faltam ' + Math.floor(resta / 3600000) + ' h ' + Math.floor(resta % 3600000 / 60000) + ' min.' :
          'Passaram ' + hf + ' horas desde a primeira mutação. A forma pode mudar: toque em Nova forma e role de novo.') + '</p>';
        p += '<div class="arq-bloco"><h3>Rolar uma mutação</h3><p class="field-hint">' +
          (n >= 15 ? 'No 15º nível: um giro em cada tabela.' : 'Escolha a tabela. Pode repetir tabela, desde que não passe de ' + mx + ' mutações.') +
          ' Tirar 1 é negativo e anula os efeitos bons tirados antes. Nas tabelas de dano o 1 apaga só aquela tabela.</p>' +
          '<div class="breakdown">' + INV_MUTACOES.map(function (t) {
            var off = cheio || usada(t.id) ? ' disabled' : '';
            return '<div class="b-row"><span class="b-label">' + esc(t.nome) + '<span class="b-desc">' + esc(t.grupo) + ' · ' + (t.id === 'caotica' ? 'qualquer dado: par ou ímpar' : 'd' + t.dado) + '</span></span><span class="b-acoes">' +
              (t.id === 'caotica' ? '<button type="button" class="btn-ghost" data-mutar-ambos' + off + '>Ficar com os dois</button>' : '') +
              '<button type="button" class="btn-ghost btn-dado" data-mutar="' + t.id + '"' + off + '>Rolar</button></span></div>';
          }).join('') + '</div></div>' +
          '<div class="arq-bloco"><h3>Mutações ativas' + (dv ? ' · +' + dv + ' de dano' : '') + '</h3>' + (neg ? '<p class="field-error">Saiu um 1: o efeito negativo vale e anula os efeitos bons tirados antes.</p>' : '') +
          '<div class="breakdown">' + (est.mutacoes.map(function (m, i) {
            var t = INV_MUTACOES.filter(function (x) { return x.id === m.t; })[0];
            return '<div class="b-row' + (m.valor === 1 && t.id !== 'caotica' ? ' negativa' : '') + '"><span class="b-label">' + esc(mutacaoTexto(m)) + '<span class="b-desc">' + esc(t.nome) + (m.t === 'caotica' && m.valor === 3 ? '' : ' · saiu ' + (m.imune ? '15+, depois ' : '') + m.valor) + '</span></span><span class="b-value">' + (i + 1) + '</span></div>';
          }).join('') || '<p class="field-hint">Nenhuma ainda.</p>') + '</div>' +
          '<div class="ramos-mesa-linha" style="margin-top:8px"><button type="button" class="btn-ghost" id="mut-limpar">Nova forma (passaram ' + hf + ' horas)</button></div></div>';
      } else {
        sub = 'Ataque Natural sempre ácido; você e aliados são imunes a ele';
        if (n < 6) p = '<p class="field-hint">A Armadura Simbionte chega no 6º nível.</p>';
        else {
          p = '<div class="arq-bloco"><h3>Armadura Simbionte</h3><div class="breakdown">' +
            linha('CA do limo e do aliado engolfado', simbionteCA(n)) +
            linha('Armas projetadas', '+' + simbionteBonus(n)) +
            linha('Ácido no inimigo engolfado, por turno', nv()) +
            linha('CD para escapar', '8 + FOR ou DES ' + sinal(Math.max(modInv('for'), modInv('des'))) + ' + ' + proficiencia(n) + ' = ' + (8 + Math.max(modInv('for'), modInv('des')) + proficiencia(n))) +
            '</div><div class="field-group" style="margin-top:8px"><label for="f-municao">Munições projetadas (1d10)</label><div class="ramos-mesa-linha">' +
            '<input id="f-municao" type="number" min="1" max="10" step="1" inputmode="numeric" data-dados="1d10" /><button type="button" class="btn-ghost btn-dado" data-rolar="f-municao" data-rotulo="Munições do limo">Rolar</button></div></div>' +
            '<div class="inv-linha" style="margin-top:8px"><div class="field-group"><label for="f-simb-tipo">Engolfando agora</label><select id="f-simb-tipo">' +
            [['', 'Ninguém'], ['aliado', 'Um aliado'], ['inimigo', 'Um inimigo']].map(function (o) { return '<option value="' + o[0] + '"' + (est.simbionte.tipo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
            (est.simbionte.tipo ? '<div class="field-group"><label for="f-simb-alvo">Quem</label><input id="f-simb-alvo" type="text" maxlength="40" autocomplete="off" placeholder="' + (est.simbionte.tipo === 'aliado' ? 'Thorin' : 'Ogro') + '" value="' + esc(est.simbionte.alvo) + '" /></div>' : '') + '</div>' +
            (est.simbionte.tipo === 'inimigo' ? '<div class="ramos-mesa-linha"><button type="button" class="btn-ghost btn-strong" id="simb-acido">Ácido do turno (' + n + ')</button><button type="button" class="btn-ghost" id="simb-soltar">Soltar</button></div>' :
              est.simbionte.tipo === 'aliado' ? '<p class="field-hint">' + esc(est.simbionte.alvo || 'O aliado') + ' fica com CA ' + simbionteCA(n) + ' e armas projetadas +' + simbionteBonus(n) + '.</p><div class="ramos-mesa-linha"><button type="button" class="btn-ghost" id="simb-soltar">Soltar</button></div>' : '') + '</div>';
          if (n >= 15) {
            var g = dividirGosma(pvAtual());
            p += '<div class="arq-bloco"><h3>Forma Estranha</h3><p class="field-hint">' +
              (est.gosmas.length ? 'Dividido em duas gosmas, um tamanho menor cada. Juntar soma o que sobrou nas duas.' : g ? 'Com ' + pvAtual() + ' PV, vira duas gosmas de ' + g[0] + ' PV, um tamanho menor cada.' : 'Precisa de pelo menos 10 PV para se dividir (agora: ' + pvAtual() + ').') + '</p>' +
              (est.gosmas.length ? '<div class="inv-linha">' + est.gosmas.map(function (gm, i) { return '<div class="field-group"><label for="f-gosma-' + i + '">Gosma ' + (i + 1) + ' (PV)</label><input id="f-gosma-' + i + '" type="number" min="0" step="1" inputmode="numeric" data-gosma="' + i + '" value="' + gm.pv + '" /></div>'; }).join('') + '</div><div class="ramos-mesa-linha"><button type="button" class="btn-ghost" id="gosma-juntar">Juntar as gosmas</button></div>' :
                g ? '<div class="ramos-mesa-linha"><button type="button" class="btn-ghost btn-strong" id="gosma-dividir">Dividir</button></div>' : '') + '</div>';
          }
        }
      }
      $('arq-painel-sub').textContent = sub;
      $('arq-painel').innerHTML = p;
    }
    $('arq-painel').addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      var n = nv(), antes = JSON.stringify(est);
      if (b.hasAttribute('data-servo')) {
        est.servos = adicionarServo(est.servos, b.getAttribute('data-servo'), n);
      } else if (b.hasAttribute('data-servo-atacar')) {
        var si = +b.getAttribute('data-servo-atacar');
        rolarCriatura(b, est.servos[si] + ' ' + (si + 1), est.servoAtaque.acerto, est.servoAtaque.dano);
        return;
      } else if (b.hasAttribute('data-servo-tirar')) {
        est.servos.splice(+b.getAttribute('data-servo-tirar'), 1);
      } else if (b.hasAttribute('data-sopro')) {
        est.sopros += b.getAttribute('data-sopro') === '1' ? -1 : 1;
      } else if (b.hasAttribute('data-lendaria')) {
        est.lendarias += b.getAttribute('data-lendaria') === '1' ? -1 : 1;
      } else if (b.id === 'rolar-sopro') {
        var r = rolarExpr(soproDados(n)), tipo = (INV_DRAGOES.filter(function (d) { return d[0] === est.dragao; })[0] || INV_DRAGOES[9])[1];
        if (est.sopros < soproUsos(n)) est.sopros++;
        copiarRolagem(b, '🐉 **' + nomeInv() + '** sopra: ' + r.texto + ' = **' + r.total + '** de ' + tipo.toLowerCase() + ' (DES CD ' + soproCD(n, modInv('con')) + ', metade no sucesso)', function () { return $('rolar-sopro'); });
      } else if (b.id === 'rolar-asas') {
        var ra = rolarExpr('2d10');
        est.lendarias = Math.min(4, est.lendarias + 1);
        copiarRolagem(b, '🐉 **' + nomeInv() + '** bate as asas: ' + ra.texto + ' = **' + ra.total + '** de concussão e cai (DES CD ' + soproCD(n, modInv('con')) + ' evita). Voa até metade do deslocamento.', function () { return $('rolar-asas'); });
      } else if (b.hasAttribute('data-mutar')) {
        var t = INV_MUTACOES.filter(function (x) { return x.id === b.getAttribute('data-mutar'); })[0];
        var v = rolarDado(t.dado), mu = { t: t.id, valor: v };
        // Resistências 15-20: gira de novo e o resultado vira imunidade (ou vulnerável a tudo no 1)
        if (t.id === 'resistencia' && v >= 15) { while (v >= 15) v = rolarDado(20); mu = { t: t.id, valor: v, imune: true }; }
        est.mutacoes.push(mu);
        copiarRolagem(b, '🧬 **Mutação** (' + t.nome + '): ' + mutacaoTexto(mu), function () { return document.querySelector('[data-mutar="' + t.id + '"]'); });
      } else if (b.hasAttribute('data-mutar-ambos')) {
        est.mutacoes.push({ t: 'caotica', valor: 3 });
      } else if (b.id === 'mut-limpar') {
        est.mutacoes = []; est.formaInicio = 0;
      } else if (b.id === 'gosma-dividir') {
        var gd = dividirGosma(pvAtual()); if (!gd) return;
        est.gosmas = [{ pv: gd[0] }, { pv: gd[1] }];
      } else if (b.id === 'gosma-juntar') {
        est.inv.pv = Math.min(pvMax(), est.gosmas.reduce(function (s, g) { return s + (Number(g.pv) || 0); }, 0)); est.gosmas = [];
      } else if (b.id === 'simb-acido') {
        copiarRolagem(b, '🟢 **' + nomeInv() + '** digere ' + (est.simbionte.alvo || 'o inimigo engolfado') + ': **' + n + '** de ácido', function () { return $('simb-acido'); });
        return;
      } else if (b.id === 'simb-soltar') {
        est.simbionte = { alvo: '', tipo: '' };
      } else return;
      if (b.hasAttribute('data-mutar') && !est.formaInicio) est.formaInicio = Date.now();
      guardarDesfazer(b.hasAttribute('data-mutar') ? 'Mutação rolada' : b.hasAttribute('data-servo-tirar') ? 'Servo destruído' : b.hasAttribute('data-sopro') || b.hasAttribute('data-lendaria') ? 'Uso marcado' : b.textContent.trim(), antes);
      salvar(); desenharEspecialidade(); desenharResumo();
    });
    $('arq-painel').addEventListener('input', function (ev) {
      var m = /^f-cad-(\w+)$/.exec(ev.target.id), gi = ev.target.getAttribute('data-gosma');
      if (ev.target.id === 'f-servo-atq') est.servoAtaque.acerto = ev.target.value;
      else if (ev.target.id === 'f-servo-dano') est.servoAtaque.dano = ev.target.value;
      else if (m) est.cadaver[m[1]] = ev.target.value.slice(0, 80);
      else if (ev.target.id === 'f-simb-alvo') est.simbionte.alvo = ev.target.value.slice(0, 40);
      else if (gi != null) est.gosmas[+gi].pv = Math.max(0, Number(ev.target.value) || 0);
      else return;
      salvar();
    });
    $('arq-painel').addEventListener('change', function (ev) {
      if (ev.target.id === 'f-cadaver3') { est.inv.cadaver3 = ev.target.checked; salvar(); desenharResumo(); return; }
      if (ev.target.id === 'f-dragao') { est.dragao = ev.target.value; salvar(); desenharEspecialidade(); desenharResumo(); }
      if (ev.target.id === 'f-simb-tipo') { est.simbionte.tipo = ev.target.value; salvar(); desenharEspecialidade(); var f = $(est.simbionte.tipo ? 'f-simb-alvo' : 'f-simb-tipo'); if (f) f.focus(); }
    });

    // ---------- Cartão do lado ----------
    function desenharResumo() {
      var aba = est.aba, h = '', n = nv(), at = ataqueAtual();
      var btn = $('principal-btn');
      if (aba === 'aba2') {
        var e = espacosMagia(n), tot = e.reduce(function (s, x) { return s + x; }, 0);
        var liv = e.reduce(function (s, x, i) { return s + x - est.usados[i]; }, 0);
        $('result-label').textContent = 'Espaços livres';
        $('result').textContent = liv + ' de ' + tot;
        h += linha('CD · ataque', cdMagia(n, modConj()) + ' · ' + sinal(ataqueMagia(n, modConj())));
        h += linha('Secundárias em campo', est.secundarias.length);
        btn.textContent = 'Descanso longo';
      } else {
        var estados = { ativa: 'ao seu lado', dispensada: 'mandada de volta', caida: 'caiu (volta no descanso longo)' };
        $('result-label').textContent = nomeInv() + ' · ' + n + 'º nível';
        $('result').textContent = pvAtual() + ' / ' + pvMax() + ' PV';
        h += linha('CA', caInvocacao(n, modInv('des'), est.inv.armadura));
        h += linha('Ataque', at.ataques ? sinal(at.acerto) + (at.semDano ? ' · não causa dano (1 nas três tabelas de dano)' : at.dano ? ' · ' + at.dano : ' · ' + (esc(est.inv.truque) || 'truque')) + (at.tipoDano ? ' ' + at.tipoDano : '') + (at.ataques > 1 ? ' · ' + at.ataques + '×' : '') + (at.acaoBonus ? ' · +1 na ação bônus' : '') : 'não pode atacar (mutação)');
        h += linha('Proficiência', sinal(proficiencia(n)));
        h += linha('Deslocamento', deslocamentoTexto(n));
        h += linha('Estado', estados[est.inv.estado]);
        if (aba === 'aba3') h += linha('Especialidade', INV_ARQUETIPOS[arq()].nome);
        btn.textContent = 'Rolar ataque';
      }
      $('resumo').innerHTML = h;
    }

    // Deslocamento do resumo: voo dos Dragões e a tabela Deslocamentos das Aberrações (págs. 107 e 109)
    function deslocamentoTexto(n) {
      if (arq() === 'dragoes') return '9 m · voo ' + (n >= 11 ? 18 : 9) + ' m';
      if (arq() !== 'aberracoes') return '9 m';
      var d = mutacoesAtivas(est.mutacoes).filter(function (m) { return m.t === 'deslocamento'; }), t = '9 m';
      if (d.some(function (m) { return m.valor === 1; })) return '6 m, só caminhada';
      var extra = { 2: 'voo 12 m', 3: 'natação 12 m', 4: 'escavação 6 m' };
      d.forEach(function (m) { if (extra[m.valor] && t.indexOf(extra[m.valor]) < 0) t += ' · ' + extra[m.valor]; });
      return t;
    }

    function rolarAtaque(b) {
      var at = ataqueAtual();
      if (!at.ataques) { avisar(nomeInv() + ' não pode atacar: saiu 1 no Ataque extra.'); return; }
      var d20 = rolarDado(20), txt = '🎲 **' + nomeInv() + '** ataca: 1d20 (' + d20 + ') ' + sinal(at.acerto) + ' = **' + (d20 + at.acerto) + '**' + (d20 === 20 ? ' · crítico!' : '');
      if (at.dano) { var r = rolarExpr(at.dano); txt += ' · dano ' + r.texto + ' = **' + r.total + '**' + (at.tipoDano ? ' (' + at.tipoDano + ')' : ''); }
      else if (at.semDano) txt += ' · sem dano (mutação)';
      else txt += ' · ' + (est.inv.truque || 'truque');
      copiarRolagem(b, txt, function () { return $('principal-btn'); });
      avisar(txt.replace(/\*\*/g, ''));
    }
    function descansoLongo() {
      guardarDesfazer('Descanso longo');
      est.usados = [0, 0, 0, 0, 0];
      est.sopros = 0; est.lendarias = 0;
      est.secundarias = []; est.servos = []; est.gosmas = []; est.concentracao = ''; est.simbionte = { alvo: '', tipo: '' };
      est.inv.pv = null;
      if (est.inv.estado === 'caida') est.inv.estado = 'dispensada';
      salvar(); desenharTudo();
      avisar('Descanso longo: espaços, sopros e PV da invocação de volta.');
    }
    $('principal-btn').addEventListener('click', function () { if (est.aba === 'aba2') descansoLongo(); else rolarAtaque(this); });
    $('descanso-btn').addEventListener('click', descansoLongo);
    $('limpar-btn').addEventListener('click', function () {
      if (!window.confirm('Apagar a ficha da invocação, os espaços gastos e as mutações? O nome e a Carteira ficam.')) return;
      var velho = est; est = estadoPadrao();
      ['aba', 'nomePersonagem', 'carteira', 'arquetipo'].forEach(function (k) { est[k] = velho[k]; });
      salvar(); location.reload();
    });
    // Resumo p/ Mestre (Alt+R): o estado da invocação pronto para colar no Discord
    function resumoMestre() {
      var n = nv(), at = ataqueAtual(), estados = { ativa: 'em campo', dispensada: 'mandada de volta', caida: 'caiu (volta no descanso longo)' };
      var l = ['**' + nomeInv() + '**' + (est.nomePersonagem ? ', invocação de ' + est.nomePersonagem : '') + ' (Invocador ' + n + 'º · ' + INV_ARQUETIPOS[arq()].nome + ')'];
      l.push('PV ' + pvAtual() + '/' + pvMax() + ' · CA ' + caInvocacao(n, modInv('des'), est.inv.armadura) + ' · ' + deslocamentoTexto(n) + ' · ' + estados[est.inv.estado]);
      l.push(at.ataques ? 'Ataque ' + sinal(at.acerto) + (at.semDano ? ', sem dano' : at.dano ? ' · ' + at.dano : '') + (at.tipoDano ? ' ' + at.tipoDano : '') + (at.ataques > 1 ? ' · ' + at.ataques + '×' : '') + (at.acaoBonus ? ' · +1 na ação bônus' : '') : 'Não pode atacar (mutação)');
      l.push(ATTRS.map(function (a) { return a[1] + ' ' + attrsInv()[a[0]]; }).join(' · '));
      var sv = est.inv.salvaguardas.map(function (a) { return a.toUpperCase() + ' ' + sinal(testeInvocacao(n, modInv(a), true)); });
      var pe = est.inv.pericias.filter(Boolean).map(function (nome) { var p = INV_PERICIAS.filter(function (x) { return x[0] === nome; })[0]; return p ? nome + ' ' + sinal(testeInvocacao(n, modInv(p[1]), true)) : ''; }).filter(Boolean);
      if (sv.length || pe.length) l.push((sv.length ? 'Resistência: ' + sv.join(', ') : '') + (sv.length && pe.length ? ' · ' : '') + (pe.length ? 'Perícias: ' + pe.join(', ') : ''));
      if (n >= 5) l.push('Interposição ' + (est.reacoes.interp ? 'usada' : 'livre') + (n >= 7 ? ' · Sincronia ' + (est.reacoes.sinc ? 'usada' : 'livre') : ''));
      var e = espacosMagia(n);
      l.push('Espaços livres: ' + e.map(function (t, i) { return t ? (i + 1) + 'º ' + (t - est.usados[i]) + '/' + t : ''; }).filter(Boolean).join(' · '));
      if (est.secundarias.length) l.push('Secundárias: ' + est.secundarias.map(function (s) { return s.nome + (s.pv ? ' (' + s.pv + ' PV' : ' (') + (s.pv ? ', ' : '') + s.rodadas + ' rodadas)'; }).join(', '));
      if (arq() === 'mortos' && est.servos.length) l.push('Servos: ' + est.servos.length + ' de ' + servosMax(n));
      if (arq() === 'dragoes' && soproDados(n)) l.push('Sopro: ' + (soproUsos(n) - est.sopros) + ' de ' + soproUsos(n) + (acoesLendarias(n) ? ' · Ações lendárias: ' + (4 - est.lendarias) + ' de 4' : ''));
      if (arq() === 'aberracoes') { var ma = mutacoesAtivas(est.mutacoes); if (ma.length) l.push('Mutações: ' + ma.map(mutacaoTexto).join('; ')); }
      var cad = cadaverTexto(); if (cad) l.push('Do cadáver: ' + cad);
      if (arq() === 'limos' && est.gosmas.length) l.push('Dividido: ' + est.gosmas.map(function (g, i) { return 'gosma ' + (i + 1) + ' ' + g.pv + ' PV'; }).join(' · '));
      if (arq() === 'limos' && est.simbionte.tipo) l.push('Engolfando ' + (est.simbionte.alvo || (est.simbionte.tipo === 'aliado' ? 'um aliado' : 'um inimigo')) + (est.simbionte.tipo === 'inimigo' ? ' (' + n + ' de ácido por turno)' : ''));
      if (est.concentracao) l.push('Concentrado em ' + est.concentracao);
      return l.join('\n');
    }
    function cadaverTexto() {
      if (arq() !== 'mortos' || nv() < 11) return '';
      return [['desloc', ''], ['sentidos', ''], ['resist', 'resiste a '], ['danos', 'dano ']].filter(function (c) { return est.cadaver[c[0]]; }).map(function (c) { return c[1] + est.cadaver[c[0]]; }).join(' · ');
    }
    $('copiar-btn').addEventListener('click', function () {
      copiarRolagem(this, resumoMestre(), function () { return $('copiar-btn'); });
      avisar('Resumo copiado. Cole no Discord ou mande para o Mestre.');
    });

    // Combate (Alt+B): o que se usa numa rodada, numa janela só. Os botões acionam os da página.
    var comb = { rodada: 1 };
    function linhaC(esq, dir) { return '<div class="comb-linha"><span>' + esq + '</span><span class="b-acoes">' + dir + '</span></div>'; }
    function desenharCombate() {
      var n = nv(), at = ataqueAtual(), h = '';
      h += linhaC('Rodada <span class="comb-num">' + comb.rodada + '</span>', '<button type="button" class="btn-ghost" data-c="menos" aria-label="Rodada anterior">−</button><button type="button" class="btn-ghost btn-strong" data-c="mais">Próxima rodada</button>');
      h += linhaC(esc(nomeInv()) + ' <span class="comb-num">' + pvAtual() + '</span> / ' + pvMax() + ' PV',
        '<label class="sr-only" for="comb-pv">Quanto de dano ou cura</label><input id="comb-pv" type="number" min="0" step="1" inputmode="numeric" placeholder="0" /><button type="button" class="btn-ghost" data-c="dano">Dano</button><button type="button" class="btn-ghost" data-c="cura">Cura</button>');
      h += linhaC(at.ataques ? 'Ataque ' + sinal(at.acerto) + (at.semDano ? ', sem dano' : at.dano ? ' · ' + esc(at.dano) : '') + (at.ataques > 1 ? ' · ' + at.ataques + '×' : '') : 'Não pode atacar (mutação)',
        at.ataques ? '<button type="button" class="btn-ghost btn-dado" data-c="atacar">Rolar ataque</button>' : '');
      if (n >= 5) {
        [['interp', 'Interposição Instintiva', 5], ['sinc', 'Sincronia Vital', 7]].forEach(function (r) {
          if (n >= r[2]) h += linhaC(r[1], '<button type="button" class="btn-ghost" data-c="r-' + r[0] + '" aria-pressed="' + (est.reacoes[r[0]] ? 'true' : 'false') + '">' + (est.reacoes[r[0]] ? 'Usada' : 'Usar') + '</button>');
        });
      }
      est.secundarias.forEach(function (s, i) {
        h += linhaC(esc(s.nome) + ' · ' + s.rodadas + ' rodada' + (s.rodadas === 1 ? '' : 's') + (s.pv ? ' · ' + esc(s.pv) + ' PV' : ''), s.atq !== '' && s.atq != null || s.dano ? '<button type="button" class="btn-ghost btn-dado" data-c="sec-' + i + '">Atacar</button>' : '');
      });
      if (arq() === 'dragoes' && soproDados(n)) {
        h += linhaC('Sopro · ' + (soproUsos(n) - est.sopros) + ' de ' + soproUsos(n), '<button type="button" class="btn-ghost btn-dado" data-c="sopro">Soprar (' + soproDados(n) + ')</button>');
        if (acoesLendarias(n)) h += linhaC('Ações lendárias · ' + (4 - est.lendarias) + ' de 4', '<button type="button" class="btn-ghost btn-dado" data-c="asas">Asas (2d10)</button>');
      }
      if (arq() === 'mortos') est.servos.forEach(function (s, i) {
        h += linhaC(esc(s) + ' ' + (i + 1) + ' · 1 PV', '<button type="button" class="btn-ghost btn-dado" data-c="servo-' + i + '">Atacar</button>');
      });
      if (arq() === 'limos') est.gosmas.forEach(function (g, i) { h += linhaC('Gosma ' + (i + 1) + ' <span class="comb-num">' + g.pv + '</span> PV', ''); });
      if (arq() === 'limos' && est.simbionte.tipo === 'inimigo') h += linhaC('Engolfando ' + esc(est.simbionte.alvo || 'um inimigo'), '<button type="button" class="btn-ghost btn-dado" data-c="acido">Ácido (' + n + ')</button>');
      var cad = cadaverTexto(); if (cad) h += linhaC('Do cadáver: ' + esc(cad), '');
      if (est.concentracao) h += linhaC('Concentrado em ' + esc(est.concentracao), '<button type="button" class="btn-ghost" data-c="conc">Encerrar</button>');
      h += linhaC('', '<button type="button" class="btn-reset" data-c="fim">encerrar combate</button>');
      $('combate-body').innerHTML = h;
    }
    $('combate-body').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-c]'); if (!b) return;
      var c = b.getAttribute('data-c'), m, aviso = '';
      $('live-result').textContent = '';
      if (c === 'mais') { comb.rodada++; $('sec-rodada').click(); aviso = 'Rodada ' + comb.rodada + '. Reações de volta.'; }
      else if (c === 'menos') comb.rodada = Math.max(1, comb.rodada - 1);
      else if (c === 'dano' || c === 'cura') { var v = Math.abs(Number($('comb-pv').value) || 0); if (!v) { $('comb-pv').focus(); return; } mexerPv(c === 'dano' ? -v : v); }
      else if (c === 'atacar') rolarAtaque(b);
      else if ((m = /^r-(\w+)$/.exec(c))) { est.reacoes[m[1]] = !est.reacoes[m[1]]; salvar(); desenharMesa(); }
      else if ((m = /^sec-(\d+)$/.exec(c))) { var s = est.secundarias[+m[1]]; rolarCriatura(b, s.nome, s.atq, s.dano); }
      else if (c === 'sopro') { $('rolar-sopro').click(); aviso = 'Sopro rolado e copiado.'; }
      else if (c === 'asas') { $('rolar-asas').click(); aviso = 'Asas roladas e copiadas.'; }
      else if ((m = /^servo-(\d+)$/.exec(c))) { var sv = document.querySelector('[data-servo-atacar="' + m[1] + '"]'); if (sv) sv.click(); }
      else if (c === 'acido') { var ac = $('simb-acido'); if (ac) ac.click(); aviso = 'Ácido copiado.'; }
      else if (c === 'conc') { est.concentracao = ''; salvar(); desenharMagiasArq(); aviso = 'Concentração encerrada.'; }
      else if (c === 'fim') { comb.rodada = 1; aviso = 'Combate encerrado.'; }
      desenharCombate();
      var foco = $('combate-body').querySelector('[data-c="' + c + '"]'); if (foco) foco.focus();
      $('combate-aviso').textContent = $('live-result').textContent || aviso;
    });
    $('combate-body').addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && ev.target.id === 'comb-pv') { ev.preventDefault(); $('combate-body').querySelector('[data-c="dano"]').click(); }
    });
    var antesCombate = null;
    $('combate-btn').addEventListener('click', function () {
      if ($('combate-dialog').open) { $('combate-dialog').close(); return; }
      antesCombate = document.activeElement;
      $('combate-aviso').textContent = '';
      desenharCombate(); $('combate-dialog').showModal();
    });
    $('combate-close').addEventListener('click', function () { $('combate-dialog').close(); });
    $('combate-dialog').addEventListener('click', function (ev) { if (ev.target === this) this.close(); });
    $('combate-dialog').addEventListener('close', function () { if (antesCombate && antesCombate.focus) antesCombate.focus(); });

    INV_API.resumo = resumoMestre;
    INV_API.redesenhar = function () { desenharTudo(); };
    INV_API.cartao = function () {
      var n = nv(), at = ataqueAtual();
      return { nome: nomeInv(), dono: est.nomePersonagem, nivel: n, arquetipo: INV_ARQUETIPOS[arq()].nome, pv: pvAtual(), pvMax: pvMax(), ca: caInvocacao(n, modInv('des'), est.inv.armadura),
        desloc: deslocamentoTexto(n), prof: proficiencia(n), attrs: attrsInv(), mods: ATTRS.map(function (a) { return [a[1], attrsInv()[a[0]], modInv(a[0])]; }),
        ataque: at.ataques ? { acerto: at.acerto, dano: at.semDano ? '' : at.dano || '', tipo: at.tipoDano || '', vezes: at.ataques } : null, cd: cdMagia(n, modConj()) };
    };

    function desenharTudo() {
      $('f-nivel').value = nv();
      $('cura-dado').textContent = '1d' + regraCasa('curaDado');
      $('f-cura-rol').setAttribute('data-dados', Math.max(1, Math.min(60, Number($('f-cura-min').value) || 1)) + 'd' + regraCasa('curaDado'));
      segAtivo('#conj-seg', 'data-conj', est.conj);
      desenharAtaque(); desenharPvGrid(); desenharInvocacao(); desenharMesa(); desenharCaracteristicas();
      desenharMagias(); desenharEspecialidade(); desenharResumo();
    }

    segAtivo('#arquetipo-seg', 'data-arquetipo', arq());
    desenharTudo();
    abrirAba(est.aba);
  })();
