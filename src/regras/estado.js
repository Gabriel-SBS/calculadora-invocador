  // Nome curto da classe: prefixo de tudo o que o app guarda no navegador e marca dos links compartilhados.
  var APP_ID = 'invocador';
  var APP_LINK_V = 1;
  var CHAVE_ESTADO = APP_ID + '-estado';

  function estadoPadrao() {
    return {
      aba: 'aba1',
      nivel: 1,
      conj: 'int',
      conjValor: 16,
      inv: {
        nome: '',
        attrs: { for: 12, des: 14, con: 14, int: 10, sab: 12, car: 8 },
        armadura: '',
        ataque: 'natural',
        vezes: 1,
        attrAtaque: 'for',
        dadoArma: '1d8',
        truque: '',
        dadoTruque: '1d10',
        cadaver3: false,
        asi: {},
        talento: '',
        salvaguardas: [],
        pericias: ['', ''],
        ini: '',
        dadosPV: [],
        pv: null,
        estado: 'ativa'
      },
      usados: [0, 0, 0, 0, 0],
      secundarias: [],
      dragao: 'Vermelho',
      sopros: 0,
      lendarias: 0,
      mutacoes: [],
      servos: [],
      servoAtaque: { acerto: '', dano: '' },
      reacoes: { interp: false, sinc: false },
      caido: false,
      nomePersonagem: '',
      arquetipo: 'mortos',
      carteira: { po: 0, pp: 0, pc: 0 },
      // v0.9: secundárias favoritas, gosmas dos Limos, Simbionte, forma das Aberrações, concentração e cadáver
      favoritas: [],
      gosmas: [],
      simbionte: { alvo: '', tipo: '' },
      formaInicio: 0,
      concentracao: '',
      cadaver: { desloc: '', sentidos: '', resist: '', danos: '' },
      // v0.10: Caderno, Diário e Modo Sessão
      caderno: { notas: '', checklist: [] },
      diario: [],
      sessao: null
    };
  }

  // Junta o salvo com o padrão, para versões novas não quebrarem o que já foi salvo
  function normalizarEstado(salvo) {
    salvo = salvo && typeof salvo === 'object' ? salvo : {};
    var est = Object.assign(estadoPadrao(), salvo);
    est.inv = Object.assign(estadoPadrao().inv, salvo.inv || {});
    est.inv.attrs = Object.assign(estadoPadrao().inv.attrs, (salvo.inv || {}).attrs || {});
    est.carteira = Object.assign(estadoPadrao().carteira, salvo.carteira || {});
    est.simbionte = Object.assign(estadoPadrao().simbionte, salvo.simbionte || {});
    est.cadaver = Object.assign(estadoPadrao().cadaver, salvo.cadaver || {});
    est.caderno = Object.assign(estadoPadrao().caderno, salvo.caderno || {});
    ['favoritas', 'gosmas', 'diario', 'secundarias', 'servos', 'mutacoes'].forEach(function (k) { if (!Array.isArray(est[k])) est[k] = []; });
    if (!Array.isArray(est.caderno.checklist)) est.caderno.checklist = [];
    if (['mortos', 'dragoes', 'aberracoes', 'limos'].indexOf(est.arquetipo) < 0) est.arquetipo = 'mortos';
    return est;
  }

  // Vários Invocadores no mesmo navegador. Antes da v0.4 havia um só, em CHAVE_ESTADO.
  var CHAVE_PERFIS = APP_ID + '-perfis';
  var MAX_PERFIS = 20;
  function novoIdPerfil() { return 'i' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
  function lerPerfis(raw, legado) {
    var vistos = {};
    var perfis = (raw && Array.isArray(raw.perfis) ? raw.perfis : []).filter(function (p) {
      var ok = p && typeof p.id === 'string' && /^[a-z0-9]{1,20}$/.test(p.id) && !vistos[p.id];
      if (ok) vistos[p.id] = true;
      return ok;
    }).slice(0, MAX_PERFIS).map(function (p) { return { id: p.id, estado: normalizarEstado(p.estado) }; });
    if (!perfis.length) perfis.push({ id: novoIdPerfil(), estado: normalizarEstado(legado) });
    var ativo = raw && perfis.some(function (p) { return p.id === raw.ativo; }) ? raw.ativo : perfis[0].id;
    return { ativo: ativo, perfis: perfis };
  }
  function nomePerfil(p, i) { return (p.estado.nomePersonagem || '').trim() || 'Invocador ' + (i + 1); }

  var PERFIS = (function () {
    var raw = null, legado = null;
    try { raw = JSON.parse(localStorage.getItem(CHAVE_PERFIS) || 'null'); } catch (e) {}
    if (!raw) {
      try { legado = JSON.parse(localStorage.getItem(CHAVE_ESTADO) || 'null'); } catch (e) {}
      if (legado) legado.arquetipo = localStorage.getItem(APP_ID + '-arquetipo') || 'mortos';
    }
    return lerPerfis(raw, legado);
  })();
  function perfilAtivo() { return PERFIS.perfis.filter(function (p) { return p.id === PERFIS.ativo; })[0]; }

  function carregarEstado() { return perfilAtivo().estado; }
  function salvarPerfis() { safeStorageSet(CHAVE_PERFIS, JSON.stringify(PERFIS)); }
  function salvarEstado(est) {
    perfilAtivo().estado = est;
    // o script do <head> pinta a cor do arquétipo antes de tudo carregar
    safeStorageSet(APP_ID + '-arquetipo', est.arquetipo);
    salvarPerfis();
    if (typeof window !== 'undefined' && window.dispatchEvent) window.dispatchEvent(new CustomEvent('invocador-salvo'));
  }
