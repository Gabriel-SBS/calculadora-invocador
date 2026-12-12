  // Ficha: Carteira, Backup (.json), link compartilhável e a Ponte com as irmãs. Funções puras.

  // Carteira em PO, PP e PC (1 PO = 10 PP = 100 PC)
  function sanitizarCarteiraInv(c) {
    c = c && typeof c === 'object' ? c : {};
    var n = function (v) { return Math.max(0, Math.floor(Number(v) || 0)); };
    return { po: n(c.po), pp: n(c.pp), pc: n(c.pc) };
  }
  function totalPcCarteira(c) { c = sanitizarCarteiraInv(c); return c.po * 100 + c.pp * 10 + c.pc; }
  // Paga um valor em PO; o troco volta nas moedas maiores
  function pagarCarteira(c, valorPo) {
    var custo = Math.round((Number(valorPo) || 0) * 100), total = totalPcCarteira(c);
    if (custo <= 0) return { ok: false, erro: 'Diga quanto custa.' };
    if (custo > total) return { ok: false, erro: 'Faltam ' + fmtMoeda((custo - total) / 100) + '.' };
    var r = total - custo;
    return { ok: true, carteira: { po: Math.floor(r / 100), pp: Math.floor((r % 100) / 10), pc: r % 10 } };
  }
  // A armadura sob medida da invocação custa o dobro do preço normal
  function custoArmaduraSobMedida(precoPo) { return Math.max(0, Number(precoPo) || 0) * 2; }

  // FNV-1a, o mesmo da Ponte das irmãs
  function calcBancadaChecksum(corpo) {
    var str = JSON.stringify(corpo || {}), h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }

  // Backup de todos os Invocadores deste navegador
  var BACKUP_TIPO_INV = APP_ID + '-backup';
  function montarBackupInv(perfis, agora) {
    var lista = perfis.perfis.map(function (p) { return { id: p.id, estado: p.estado }; });
    return { tipo: BACKUP_TIPO_INV, app: APP_ID, v: 1, exportadoEm: agora || new Date().toISOString(), checksum: calcBancadaChecksum({ perfis: lista }), ativo: perfis.ativo, perfis: lista };
  }
  function lerBackupInv(data) {
    if (!data || data.tipo !== BACKUP_TIPO_INV || !Array.isArray(data.perfis)) return { ok: false, erro: 'Esse arquivo não é um backup do Ninho do Invocador.' };
    if (!data.perfis.length) return { ok: false, erro: 'O backup está vazio.' };
    var checksumOk = !data.checksum || data.checksum === calcBancadaChecksum({ perfis: data.perfis });
    return { ok: true, checksumOk: checksumOk, dados: lerPerfis({ ativo: data.ativo, perfis: data.perfis }) };
  }
  // Junta o backup aos Invocadores daqui; ids repetidos ganham id novo
  function juntarPerfis(atual, vindos) {
    var ids = {}, out = atual.perfis.slice();
    out.forEach(function (p) { ids[p.id] = true; });
    vindos.perfis.forEach(function (p) {
      if (out.length >= MAX_PERFIS) return;
      out.push({ id: ids[p.id] ? novoIdPerfil() : p.id, estado: p.estado });
    });
    return { ativo: atual.ativo, perfis: out };
  }

  // Link compartilhável: um Invocador inteiro no endereço (?s=)
  function montarLinkInv(est) { return { app: APP_ID, v: APP_LINK_V, e: est }; }
  function lerLinkInv(obj) {
    if (!linkDesteApp(obj) || !obj.e || typeof obj.e !== 'object') return null;
    return normalizarEstado(obj.e);
  }

  // Ponte Bancada Multiversal: o Invocador só troca a Carteira
  var BANCADA_PACOTE_TIPO = 'bancada-pacote-v1';
  function montarPacoteInv(carteira) {
    var corpo = { carteira: sanitizarCarteiraInv(carteira), estoqueRamos: {}, regrasEconomia: null };
    return { tipo: BANCADA_PACOTE_TIPO, v: 1, origem: APP_ID, exportadoEm: new Date().toISOString(), checksum: calcBancadaChecksum(corpo), carteira: corpo.carteira, estoqueRamos: corpo.estoqueRamos, regrasEconomia: corpo.regrasEconomia };
  }
  // Aceita o pacote da Ponte de qualquer irmã; só a Carteira interessa aqui
  function lerPacoteInv(data) {
    if (!data || typeof data !== 'object' || data.tipo !== BANCADA_PACOTE_TIPO) return { ok: false, erro: 'Use o arquivo da Ponte (bancada-pacote-v1) exportado por uma das calculadoras.' };
    if (!data.carteira) return { ok: false, erro: 'Esse pacote não traz Carteira.' };
    return { ok: true, origem: String(data.origem || 'bancada'), carteira: sanitizarCarteiraInv(data.carteira) };
  }
