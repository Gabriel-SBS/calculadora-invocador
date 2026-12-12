  // Contas do Invocador. Funções puras: recebem números e devolvem números ou listas.

  function nivelValido(n) { n = Math.floor(Number(n) || 1); return Math.min(20, Math.max(1, n)); }
  function modAtributo(valor) { return Math.floor(((Number(valor) || 10) - 10) / 2); }
  // Incremento no Valor de Habilidade: 4º, 8º, 12º, 16º e 19º. Cada nível guarda duas escolhas
  // ('for','for' = +2; 'for','des' = +1/+1; vazio = talento). O incremento não passa de 20.
  var INV_NIVEIS_ASI = [4, 8, 12, 16, 19];
  function atributosFinais(base, asi, n) {
    var out = {}, k;
    for (k in base) out[k] = Number(base[k]) || 10;
    INV_NIVEIS_ASI.forEach(function (l) {
      if (l > nivelValido(n)) return;
      ((asi || {})[l] || []).forEach(function (a) { if (a in out && out[a] < 20) out[a]++; });
    });
    return out;
  }
  function proficiencia(n) { return 2 + Math.floor((nivelValido(n) - 1) / 4); }
  function sinal(n) { return (n < 0 ? '−' : '+') + Math.abs(n); }

  function espacosMagia(n) { return INV_ESPACOS[nivelValido(n)].slice(); }
  function truquesConhecidos(n) { n = nivelValido(n); return n >= 10 ? 5 : n >= 4 ? 4 : 3; }
  function magiasPreparadas(n, mod) { return Math.max(1, nivelValido(n) + mod); }
  function cdMagia(n, mod) { return 8 + proficiencia(n) + mod; }
  function ataqueMagia(n, mod) { return proficiencia(n) + mod; }

  // Lista de [nível, nome] ganhos até o nível n
  function caracteristicasAte(tabela, n) {
    var out = [];
    for (var i = 1; i <= nivelValido(n); i++) (tabela[i] || []).forEach(function (c) { out.push([i, c]); });
    return out;
  }

  // PV da Invocação Principal: 8 + CON no 1º; depois 1d8 (ou 5) + CON por nível. Evolução Arcana: +50.
  // dados[k] é o que saiu no d8 do nível k+2; vazio conta a média (5).
  function pvInvocacao(n, conMod, dados) {
    n = nivelValido(n);
    var pv = 8 + conMod;
    for (var nv = 2; nv <= n; nv++) {
      var d = Number((dados || [])[nv - 2]);
      pv += (d >= 1 && d <= 8 ? Math.floor(d) : 5) + conMod;
    }
    if (n >= 10) pv += 50;
    return Math.max(1, pv);
  }

  // CA: 10 + DES, ou armadura leve sob medida (base + DES). Evolução Arcana: +2.
  function caInvocacao(n, desMod, baseArmadura) {
    var base = Number(baseArmadura) > 0 ? Number(baseArmadura) : 10;
    return base + desMod + (nivelValido(n) >= 10 ? 2 : 0);
  }

  // Ataque da invocação. tipo: natural | arma | truque. vezes: quantas vezes pegou o Ataque Natural.
  // Truque: o dano sobe com o nível do Invocador, como os truques comuns (5º, 11º, 17º)
  function truqueMult(n) { n = nivelValido(n); return n >= 17 ? 4 : n >= 11 ? 3 : n >= 5 ? 2 : 1; }
  // o: nivel, tipo, vezes, mod, dadoArma, dadoTruque; extras do arquétipo: bonusDano, extraD10,
  // semAtaque, tresAtaques, tipoDano
  function ataqueInvocacao(o) {
    var n = nivelValido(o.nivel), prof = proficiencia(n), mod = o.mod || 0, truque = o.tipo === 'truque';
    var dado = o.tipo === 'natural' ? ['1d6', '1d8', '1d10'][Math.min(3, Math.max(1, o.vezes || 1)) - 1]
      : o.tipo === 'arma' ? (o.dadoArma || '1d8') : null;
    if (o.semDano) dado = null;
    var mt = truque && /^(\d+)d(\d+)$/.exec(String(o.dadoTruque || '').replace(/\s/g, ''));
    if (mt) dado = (mt[1] * truqueMult(n)) + 'd' + mt[2];
    var fixo = o.semDano ? 0 : (truque ? 0 : mod) + (o.bonusDano || 0), d10 = o.semDano ? 0 : (!truque && n >= 10 ? 1 : 0) + (o.extraD10 || 0);
    return {
      acerto: prof + mod,
      dano: dado ? dado + (fixo ? (fixo < 0 ? ' − ' : ' + ') + Math.abs(fixo) : '') + (d10 ? ' + ' + d10 + 'd10' : '') : null,
      // Ataque Extra vale para a ação de Ataque; o truque é uma magia
      ataques: o.semAtaque ? 0 : truque ? 1 : o.tresAtaques ? 3 : n >= 5 ? 2 : 1,
      magico: !truque && n >= 10,
      tipoDano: o.semDano ? null : o.tipoDano || null,
      semDano: !!o.semDano
    };
  }

  // Dano digitado de criatura (secundária, servo): 1d6, 1d6+2, 2d8-1
  function danoValido(s) { return /^\d+d\d+([+-]\d+)?$/i.test(String(s || '').replace(/\s/g, '')); }
  // Teste da invocação: modificador + proficiência se for proficiente
  function testeInvocacao(n, mod, proficiente) { return mod + (proficiente ? proficiencia(n) : 0); }

  function ndMaximo(circulo) { return INV_ND_POR_ESPACO[circulo] || null; }

  // Magias de especialidade liberadas até o nível n
  function magiasEspecialidade(arq, n) {
    var m = INV_ARQUETIPOS[arq].magias, out = [];
    Object.keys(m).forEach(function (nv) { if (+nv <= nivelValido(n)) out = out.concat(m[nv]); });
    return out;
  }
  function caracArquetipo(arq, n) {
    var c = INV_ARQUETIPOS[arq].carac;
    return Object.keys(c).filter(function (nv) { return +nv <= nivelValido(n); }).map(function (nv) { return [+nv, c[nv][0], c[nv][1]]; });
  }

  // Dragões
  function soproDados(n) { n = nivelValido(n); return n >= 15 ? '4d10' : n >= 11 ? '3d10' : n >= 6 ? '2d10' : null; }
  function soproCD(n, conModInvocacao) { return 8 + conModInvocacao + proficiencia(n); }
  function acoesLendarias(n) { return nivelValido(n) >= 15 ? 4 : 0; }

  // Aberrações: quantas mutações sustenta. "Todas" = uma de cada tabela.
  function mutacoesMax(n) { n = nivelValido(n); return n >= 15 ? INV_MUTACOES.length : n >= 11 ? 6 : n >= 6 ? 4 : 2; }
  var MUT_DANO = { fisico: 1, elemental: 1, esoterico: 1 };
  // Um 1 é negativo e anula os efeitos bons já tirados. Exceções do livro: nas tabelas de dano
  // o 1 só apaga aquela tabela, e o ímpar da Vantagem Caótica só troca o efeito.
  function mutacaoNegativa(m) { return !!m && m.valor === 1 && !MUT_DANO[m.t] && m.t !== 'caotica'; }
  // Mutações que valem agora: um negativo derruba os efeitos bons tirados antes;
  // um 1 numa tabela de dano derruba aquela tabela, e ela não volta nas 8 horas
  function mutacoesAtivas(lista) {
    var out = [], morta = {};
    (lista || []).forEach(function (m) {
      if (mutacaoNegativa(m)) { out = out.filter(mutacaoNegativa); out.push(m); }
      else if (MUT_DANO[m.t]) {
        if (morta[m.t]) return;
        if (m.valor === 1) { morta[m.t] = 1; out = out.filter(function (x) { return x.t !== m.t; }); }
        else out.push(m);
      } else out.push(m);
    });
    return out;
  }
  // 1 nas três tabelas de dano: a invocação não consegue causar dano (pág. 108)
  function semDanoMutacao(lista) {
    var um = {};
    (lista || []).forEach(function (m) { if (MUT_DANO[m.t] && m.valor === 1) um[m.t] = 1; });
    return Object.keys(um).length === 3;
  }
  // Dano Versátil: +1 por giro de 2 a 6 que ainda vale
  function danoVersatil(lista) { return mutacoesAtivas(lista).filter(function (m) { return MUT_DANO[m.t]; }).length; }

  // Limos: Armadura Simbionte
  function simbionteCA(n) { n = nivelValido(n); return n >= 13 ? 15 : n >= 9 ? 14 : 13; }
  function simbionteBonus(n) { n = nivelValido(n); return n >= 13 ? 3 : n >= 9 ? 2 : 1; }
  // Forma Estranha: só com 10+ PV; cada gosma fica com metade (para baixo)
  function dividirGosma(pv) { pv = Math.floor(Number(pv) || 0); return pv >= 10 ? [Math.floor(pv / 2), Math.floor(pv / 2)] : null; }

  // Mortos-vivos: servos ao mesmo tempo; passando do limite, cai o mais antigo
  function servosMax(n) { var c = typeof regraCasa === 'function' ? regraCasa('servosMax') : 0; return c || proficiencia(n); }
  function adicionarServo(lista, servo, n) {
    var out = (lista || []).concat([servo]);
    while (out.length > servosMax(n)) out.shift();
    return out;
  }
