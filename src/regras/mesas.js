  // Mesas: cada mesa guarda as criaturas da casa (Homebrew) e as Regras da Casa (Modo Editor).
  // Vale para todos os Invocadores deste navegador; o Pacote da Mesa leva tudo para outro jogador.
  var MESAS_KEY = APP_ID + '-mesas';
  var MESA_PACOTE_TIPO = 'invocador-pacote-mesa';
  var MAX_MESAS = 10;
  var MAX_CRIATURAS = 60;
  // 0 em servosMax e soproUsos = como no livro (igual à proficiência)
  var EDITOR_PADRAO = { secRodadas: 10, servosMax: 0, soproUsos: 0, formaHoras: 8, curaDado: 10 };
  var EDITOR_ROTULOS = {
    secRodadas: ['Duração das secundárias (rodadas)', 1, 100],
    servosMax: ['Servos ao mesmo tempo (0 = proficiência)', 0, 20],
    soproUsos: ['Usos do sopro por descanso (0 = proficiência)', 0, 20],
    formaHoras: ['Horas da forma das Aberrações', 1, 72],
    curaDado: ['Dado de cura por minuto fora de campo (d4 a d12)', 4, 12]
  };

  var _seqMesa = 0;
  function novoIdMesa() { _seqMesa++; return 'm' + Date.now().toString(36) + _seqMesa.toString(36); }
  // Vem de pacote de outra pessoa e vai para o HTML: sem < e > não vira tag
  function _txt(v, n) { return typeof v === 'string' ? v.slice(0, n).replace(/[<>]/g, '').trim() : ''; }
  function _numOuVazio(v, min, max) {
    if (v === '' || v == null) return '';
    var n = Math.floor(Number(v));
    return isFinite(n) ? Math.max(min, Math.min(max, n)) : '';
  }

  // Criatura guardada (favorita do Invocador ou da casa, na mesa)
  function sanitizarCriatura(c) {
    if (!c || typeof c !== 'object') return null;
    var nome = _txt(c.nome, 40);
    if (!nome) return null;
    var dano = _txt(c.dano, 20).replace(/\s/g, '');
    return { nome: nome, nd: _txt(String(c.nd == null ? '' : c.nd), 6), pv: _numOuVazio(c.pv, 1, 999), atq: _numOuVazio(c.atq, -5, 30),
      dano: /^\d+d\d+([+-]\d+)?$/i.test(dano) ? dano.toLowerCase() : '', des: _numOuVazio(c.des, -5, 15) };
  }

  function sanitizarEditor(e) {
    var out = {};
    Object.keys(EDITOR_PADRAO).forEach(function (k) {
      var v = e && e[k] != null && e[k] !== '' ? Math.floor(Number(e[k])) : EDITOR_PADRAO[k];
      if (!isFinite(v)) v = EDITOR_PADRAO[k];
      out[k] = Math.max(EDITOR_ROTULOS[k][1], Math.min(EDITOR_ROTULOS[k][2], v));
    });
    if ([4, 6, 8, 10, 12].indexOf(out.curaDado) < 0) out.curaDado = EDITOR_PADRAO.curaDado;
    return out;
  }

  function mesaVazia(nome) { return { id: novoIdMesa(), nome: _txt(nome, 40) || 'Mesa principal', criaturas: [], editor: sanitizarEditor({}) }; }

  function sanitizarMesa(m) {
    if (!m || typeof m !== 'object') return null;
    return {
      id: typeof m.id === 'string' && /^m[a-z0-9]{1,30}$/.test(m.id) ? m.id : novoIdMesa(),
      nome: _txt(m.nome, 40) || 'Mesa',
      criaturas: (Array.isArray(m.criaturas) ? m.criaturas : []).map(sanitizarCriatura).filter(Boolean).slice(0, MAX_CRIATURAS),
      editor: sanitizarEditor(m.editor)
    };
  }

  function lerMesas(raw) {
    var vistos = {};
    var mesas = (raw && Array.isArray(raw.mesas) ? raw.mesas : []).map(sanitizarMesa).filter(function (m) {
      if (!m || vistos[m.id]) return false;
      vistos[m.id] = true; return true;
    }).slice(0, MAX_MESAS);
    if (!mesas.length) mesas.push(mesaVazia());
    var ativa = raw && mesas.some(function (m) { return m.id === raw.ativa; }) ? raw.ativa : mesas[0].id;
    return { ativa: ativa, mesas: mesas };
  }

  function montarPacoteMesa(m) { return { tipo: MESA_PACOTE_TIPO, versao: 1, mesa: sanitizarMesa(m) }; }
  function lerPacoteMesa(data) {
    if (!data || data.tipo !== MESA_PACOTE_TIPO || !data.mesa) return { ok: false, erro: 'Use um Pacote da Mesa exportado pelo Ninho do Invocador.' };
    var m = sanitizarMesa(data.mesa);
    m.id = novoIdMesa();
    return { ok: true, mesa: m };
  }

  var MESAS = (function () {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(MESAS_KEY) || 'null'); } catch (e) {}
    return lerMesas(raw);
  })();
  function mesaAtiva() { return MESAS.mesas.filter(function (m) { return m.id === MESAS.ativa; })[0] || MESAS.mesas[0]; }
  function salvarMesas() { safeStorageSet(MESAS_KEY, JSON.stringify(MESAS)); }
  // Regra da casa da mesa ativa, ou o número do livro
  function regraCasa(k) { return mesaAtiva().editor[k]; }
