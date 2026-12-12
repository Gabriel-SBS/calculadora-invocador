  // Tabelas do Invocador (Guia de Xyleff Sualky, págs. 99 a 111). Só dados, sem lógica.

  // Espaços de magia por nível do Invocador, do 1º ao 5º círculo (pág. 100)
  var INV_ESPACOS = [
    null,
    [2], [2], [3], [3], [4, 2], [4, 2], [4, 3], [4, 3], [4, 3, 2], [4, 3, 2],
    [4, 3, 3], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 2],
    [4, 3, 3, 3, 1], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2], [4, 3, 3, 3, 2]
  ];

  // Características do Invocador por nível (tabela O Invocador)
  var INV_CARAC_INVOCADOR = {
    1: ['Conjuração', 'Invocação Principal', 'Especialidade de Invocação'],
    2: ['Conhecimento em Biologia'],
    3: ['Invocações Secundárias'],
    4: ['Incremento no Valor de Habilidade'],
    5: ['Interposição Instintiva'],
    6: ['Especialidade de Invocação'],
    7: ['Sincronia Vital'],
    8: ['Incremento no Valor de Habilidade'],
    11: ['Especialidade de Invocação'],
    12: ['Incremento no Valor de Habilidade'],
    14: ['Persistência Vital'],
    15: ['Especialidade de Invocação'],
    16: ['Incremento no Valor de Habilidade'],
    18: ['Invocações Poderosas'],
    19: ['Incremento no Valor de Habilidade'],
    20: ['Escudo Invocado']
  };

  // Características da Invocação Principal por nível (tabela A Invocação Principal)
  var INV_CARAC_INVOCACAO = {
    1: ['Especialidade de Invocação'],
    4: ['Incremento no Valor de Habilidade'],
    5: ['Ataque Extra', 'Interposição Instintiva'],
    6: ['Especialidade de Invocação'],
    7: ['Sincronia Vital'],
    8: ['Incremento no Valor de Habilidade'],
    10: ['Evolução Arcana'],
    11: ['Especialidade de Invocação'],
    12: ['Incremento no Valor de Habilidade'],
    14: ['Persistência Vital'],
    15: ['Especialidade de Invocação'],
    16: ['Incremento no Valor de Habilidade'],
    19: ['Incremento no Valor de Habilidade']
  };

  // Resumo curto de cada característica, para a lista da tela
  var INV_RESUMO = {
    'Conjuração': 'Lista do Mago (INT) ou do Feiticeiro (CAR), até o 5º círculo.',
    'Invocação Principal': 'Ação para invocar a até 18 m. Some a 0 PV; volta só após descanso longo.',
    'Especialidade de Invocação': 'Característica do arquétipo neste nível.',
    'Conhecimento em Biologia': 'Vantagem em testes de INT, SAB e CAR sobre criaturas do tipo da invocação.',
    'Invocações Secundárias': 'Ação + espaço de magia: criatura de ND menor que o círculo, por 1 minuto.',
    'Incremento no Valor de Habilidade': '+2 em um atributo ou +1 em dois. Vale para o Invocador e para a invocação.',
    'Ataque Extra': 'A invocação ataca duas vezes com a ação de Ataque.',
    'Interposição Instintiva': 'Reação: a até 3 m, um pula na frente do ataque que acertaria o outro (não vale em crítico).',
    'Sincronia Vital': 'Reação: a até 3 m, um assume o teste de resistência do outro e conta como falha.',
    'Evolução Arcana': '+2 CA, +50 PV, ataques físicos mágicos com +1d10 de dano, imune a Enfeitiçado.',
    'Persistência Vital': 'Não perde concentração em invocações ao sofrer dano. Se você cair, as invocações que não dependem de concentração ficam até você morrer.',
    'Invocações Poderosas': 'Espaço de 5º conjura invocações de 6º e 7º círculo.',
    'Escudo Invocado': 'Se for atingido com a invocação fora, ela surge a 3 m e sofre o dano no seu lugar.'
  };

  // Invocações Secundárias: ND máximo pelo círculo do espaço gasto (pág. 104)
  var INV_ND_POR_ESPACO = { 1: '1/2', 2: '1', 3: '2', 4: '3', 5: '4' };

  var INV_ARQUETIPOS = {
    mortos: {
      nome: 'Mortos-vivos',
      magias: { 1: ['Infligir Ferimentos', 'Vitalidade Falsa'], 5: ['Raio do Enfraquecimento', 'Repouso Tranquilo'], 9: ['Falar com os Mortos', 'Animar Mortos'], 13: ['Malogro', 'Assassino Fantasmagórico'], 17: ['Reviver os Mortos', 'Praga'] },
      carac: {
        1: ['Domínio dos Mortos-vivos', 'Invocação morta-viva: não come, bebe, dorme nem respira. Resiste a necrótico, imune a veneno. Precisa de um cadáver Pequeno a Grande a até 9 m (ação bônus).'],
        6: ['Servos Reanimados', 'Ação bônus sua ou da invocação: anima um cadáver como esqueleto ou zumbi com 1 PV, por 1 minuto. Máximo igual à sua proficiência.'],
        11: ['Memória Muscular', 'A invocação guarda deslocamentos, sentidos, resistências e tipos de dano do cadáver usado. Cadáver com 3+ ataques: ela ataca 3 vezes.'],
        15: ['Pacto da Sepultura', 'Ao cair a 0 PV, destrua uma invocação ativa e volte com 1 PV. Com uma invocação ativa, você não morre.']
      }
    },
    dragoes: {
      nome: 'Dragões',
      magias: { 1: ['Mãos Flamejantes', 'Orbe Cromática'], 5: ['Despedaçar', 'Vínculo Protetor'], 9: ['Bola de Fogo', 'Nevasca'], 13: ['Pele de Pedra', 'Escudo de Fogo'], 17: ['Cone de Frio', 'Círculo de Poder'] },
      carac: {
        1: ['Domínio dos Dragões', 'Invocação dragão com voo igual ao deslocamento, serve de montaria para um humanoide Médio. Resiste ao dano do tipo de dragão e pode trocar o dano corpo a corpo por ele.'],
        6: ['Sopro do Dragão', 'Fica Grande. Troca um ataque por cone de 4,5 m ou linha de 9 m. Usos iguais à proficiência por descanso longo.'],
        11: ['Tamanho Dracônico', 'Fica Enorme, imune ao seu tipo de dano, voo dobrado, carrega 8 humanoides Médios. Ação bônus: amedronta quem estiver a até 24 m.'],
        15: ['Força Lendária', '4 ações lendárias por dia: Resistência Lendária, Ataque (ou Sopro) e Ataque com Asas.']
      }
    },
    aberracoes: {
      nome: 'Aberrações',
      magias: { 1: ['Sussurros Dissonantes', 'Riso Histérico de Tasha'], 5: ['Detectar Pensamentos', 'Força Fantasmagórica'], 9: ['Clarividência', 'Enviar Mensagem'], 13: ['Dominar Besta', 'Tentáculos Negros de Evard'], 17: ['Dominar Pessoa', 'Telecinésia'] },
      carac: {
        1: ['Domínio das Aberrações', 'A invocação é uma criatura diferente a cada vez e fica a mesma por 8 horas. Começa com 2 Mutações Aberrantes.'],
        6: ['Mutações adicionais', 'Passa a sustentar 4 mutações.'],
        11: ['Mutações adicionais', 'Passa a sustentar 6 mutações.'],
        15: ['Mutações adicionais', 'Passa a sustentar todas as mutações.']
      }
    },
    limos: {
      nome: 'Limos',
      magias: { 1: ['Área Escorregadia', 'Raio de Bruxa'], 5: ['Crescer Espinhos', 'Imobilizar Pessoa'], 9: ['Andar na Água', 'Toque Vampírico'], 13: ['Compulsão', 'Movimentação Livre'], 17: ['Imobilizar Monstro', 'Praga'] },
      carac: {
        1: ['Domínio dos Limos', 'Não dorme nem usa itens. Imune a Amedrontado, Caído, Cego, Enfeitiçado, Envenenado, Exausto, Surdo e a dano de veneno. Percepção às cegas 18 m. Ataque Natural sempre ácido.'],
        6: ['Armadura Simbionte', 'Ação bônus: engolfa um aliado (vira armadura e projeta armas) ou um inimigo que acertou (teste de FOR ou DES contra a CD do limo; agarrado, ácido por turno).'],
        11: ['Acidez', 'Metal e couro não mágicos que tocam o limo fazem teste de durabilidade; falha: –1 cumulativo até –5.'],
        15: ['Forma Estranha', 'Com 10+ PV, ao sofrer elétrico ou cortante (ou com uma ação), divide-se em duas gosmas com metade dos PV cada.']
      }
    }
  };

  // Tipos de dragão e o dano (pág. 107)
  var INV_DRAGOES = [
    ['Azul', 'Elétrico'], ['Branco', 'Frio'], ['Bronze', 'Elétrico'], ['Cobre', 'Ácido'], ['Latão', 'Fogo'],
    ['Negro', 'Ácido'], ['Ouro', 'Fogo'], ['Prata', 'Frio'], ['Verde', 'Veneno'], ['Vermelho', 'Fogo'],
    ['Ametista', 'Energia'], ['Cristal', 'Radiante'], ['Esmeralda', 'Psíquico'], ['Safira', 'Trovão'], ['Topázio', 'Necrótico']
  ];

  // Perícias do D&D 5e e o atributo de cada uma (a invocação escolhe duas)
  var INV_PERICIAS = [
    ['Acrobacia', 'des'], ['Adestrar Animais', 'sab'], ['Arcanismo', 'int'], ['Atletismo', 'for'], ['Atuação', 'car'],
    ['Enganação', 'car'], ['Furtividade', 'des'], ['História', 'int'], ['Intimidação', 'car'], ['Intuição', 'sab'],
    ['Investigação', 'int'], ['Medicina', 'sab'], ['Natureza', 'int'], ['Percepção', 'sab'], ['Persuasão', 'car'],
    ['Prestidigitação', 'des'], ['Religião', 'int'], ['Sobrevivência', 'sab']
  ];

  // Mutações Aberrantes (págs. 108 a 110). Índice 0 = resultado 1 (negativo; ver mutacaoNegativa).
  var INV_MUTACOES = [
    { id: 'fisico', grupo: 'Dano Versátil', nome: 'Danos Físicos', dado: 6,
      itens: ['Nenhum (perde o bônus e os danos desta tabela)', 'Cortante', 'Perfurante', 'Concussão', 'Veneno', 'Todos desta tabela'] },
    { id: 'elemental', grupo: 'Dano Versátil', nome: 'Danos Elementais', dado: 6,
      itens: ['Nenhum (perde o bônus e os danos desta tabela)', 'Fogo', 'Frio', 'Elétrico', 'Ácido', 'Todos desta tabela'] },
    { id: 'esoterico', grupo: 'Dano Versátil', nome: 'Danos Esotéricos', dado: 6,
      itens: ['Nenhum (perde o bônus e os danos desta tabela)', 'Psíquico', 'Necrótico', 'Radiante', 'Energia', 'Todos desta tabela'] },
    { id: 'resistencia', grupo: 'Dano Versátil', nome: 'Resistências e Vulnerabilidades', dado: 20,
      itens: ['Vulnerabilidade a todos os danos', 'Ácido', 'Concussão', 'Cortante', 'Elétrico', 'Energia', 'Fogo', 'Frio', 'Necrótico', 'Perfurante', 'Psíquico', 'Radiante', 'Trovejante', 'Veneno',
        'Gire de novo: imunidade ao próximo dano (vulnerável a todos se sair 1)', 'Gire de novo: imunidade ao próximo dano (vulnerável a todos se sair 1)', 'Gire de novo: imunidade ao próximo dano (vulnerável a todos se sair 1)',
        'Gire de novo: imunidade ao próximo dano (vulnerável a todos se sair 1)', 'Gire de novo: imunidade ao próximo dano (vulnerável a todos se sair 1)', 'Gire de novo: imunidade ao próximo dano (vulnerável a todos se sair 1)'] },
    { id: 'deslocamento', grupo: 'Aberração Versátil', nome: 'Deslocamentos', dado: 4,
      itens: ['Só caminhada, 6 metros', 'Voo de 12 metros', 'Natação de 12 metros, respira ar e água', 'Escavação de 6 metros'] },
    { id: 'sentidos', grupo: 'Aberração Versátil', nome: 'Sentidos', dado: 4,
      itens: ['Fica cega', 'Sentido sísmico até 18 metros', 'Percepção às cegas até 9 metros', 'Visão verdadeira até 9 metros'] },
    { id: 'tolerancia', grupo: 'Aberração Versátil', nome: 'Tolerância mágica', dado: 4,
      itens: ['Não segue mais suas ordens: o Mestre a controla', '+3 em todos os testes de resistência', 'Imune a Enfeitiçado e Amedrontado', 'Vantagem em todos os testes de resistência'] },
    { id: 'ataque', grupo: 'Aberração Versátil', nome: 'Ataque extra', dado: 4,
      itens: ['Não pode mais atacar', 'Ação bônus para um ataque no turno', '3 ataques com a ação de Ataque', '+1d10 de dano acumulativo nos ataques'] },
    { id: 'caotica', grupo: 'Vantagem Caótica', nome: 'Vantagem Caótica', dado: 2,
      itens: ['Ímpar: sai o efeito do Mestre no lugar do seu', 'Par: sai o seu efeito personalizado', 'Sem rolar: fica com o seu efeito e o do Mestre'] }
  ];
