  // "O que tem de novo". Nova versão: um objeto no topo da lista e NOVIDADES_VERSAO atualizado.
  var NOVIDADES_VERSAO = 'v0.10';

  var NOVIDADES = [
    {
      versao: 'v0.10',
      titulo: 'Caderno, Sessão, Cartão e Mesa',
      novo: [
        'Modo Sessão no menu Mais: inicie no começo do jogo e encerre no fim. O resumo do que aconteceu vai copiado para o Discord e fica guardado no Diário.',
        'Caderno com negrito, listas e checklist, e um Diário com data, os dois na Ficha.',
        'Cartão e VTT: a invocação num PNG para o Discord, uma ficha .json para importar no Foundry e uma macro para o Roll20.',
        'Imprimir / PDF monta uma folha limpa com a invocação, as favoritas, o Caderno e o Diário.',
        'Enciclopédia (Alt+E) com as características, as magias de especialidade, as tabelas de mutação, os dragões e as criaturas da mesa.',
        'Mesa na Ficha: o Modo Editor muda as regras da casa (duração das secundárias, servos, usos do sopro, horas da forma, dado de cura) e o Homebrew guarda criaturas da mesa, que viram atalho nas secundárias. Dá para mandar a mesa num arquivo para o grupo.',
        'Modo Embutido (?embed=1) para abrir o Ninho dentro do site da Bancada.'
      ]
    },
    {
      versao: 'v0.9',
      titulo: 'Favoritas, gosmas e magias de especialidade',
      novo: [
        'Secundárias favoritas: guarde o lobo de sempre e preencha o formulário com um toque.',
        'Magias de especialidade com Conjurar (gasta o menor espaço que serve, com Desfazer) e marcação de Concentração, que aparece no resumo e no Combate.',
        'Limos: a Forma Estranha divide o limo em duas gosmas, cada uma com seu PV, e junta de novo. A Armadura Simbionte marca quem está engolfado e copia o ácido do turno.',
        'Aberrações: o relógio da forma conta as 8 horas desde a primeira mutação e avisa quando dá para rolar outra.',
        'Mortos-vivos no 11º: deslocamentos, sentidos, resistências e danos do cadáver vão para o resumo e para o Combate.'
      ]
    },
    {
      versao: 'v0.8',
      titulo: 'Combate, Desfazer e Resumo p/ Mestre',
      novo: [
        'Combate (Alt+B), ao lado da Ficha: rodada, PV com dano e cura, ataque, reações, secundárias, sopro, asas e servos numa janela só. Próxima rodada conta o minuto das secundárias e devolve as reações.',
        'Desfazer: tirou PV, gastou um espaço, invocou, rolou mutação ou descansou sem querer? O aviso embaixo da tela tem Desfazer por 8 segundos.',
        'O antigo Copiar resumo virou Resumo p/ Mestre (Alt+R), com testes, perícias, reações, espaços livres, secundárias em campo e o que o arquétipo já gastou.',
        'Conferido com o livro: com 1 nas três tabelas de dano a Aberração não causa dano, o deslocamento segue a mutação e o dano do dragão vale só no corpo a corpo.'
      ]
    },
    {
      versao: 'v0.7',
      titulo: 'Ajustes para o celular',
      novo: [
        'Em telas bem estreitas, os quatro arquétipos ficam em duas linhas e o Limos não some mais pela borda.',
        'A grade de PV por nível não deixa mais o botão Rolar por cima do campo em celulares pequenos.',
        'As bolinhas de espaços de magia e de usos ficaram maiores, mais fáceis de tocar.',
        'Mais contraste no valor da Carteira e no número da versão.'
      ]
    },
    {
      versao: 'v0.6',
      titulo: 'Guia',
      novo: [
        'Botão Guia ao lado das Novidades: seis prints marcados mostrando onde fica cada coisa, com um botão que leva direto até ela.',
        'Na primeira visita aparece um aviso curto oferecendo o Guia. Some de vez quando você abre o Guia ou aperta Agora não.',
        'O Guia também está no Ctrl+K e funciona offline depois da primeira visita online.'
      ]
    },
    {
      versao: 'v0.5',
      titulo: 'Cara própria',
      novo: [
        'Ícone novo: um ninho com o ovo da invocação, no app instalado e na aba do navegador.',
        'As abas ganharam ícones próprios (ovo, livro de magias e círculo de invocação).',
        'Modo invocação: brilhos lentos no fundo, desligado de início. Cada aba e cada arquétipo têm os seus, e com movimento reduzido o fundo fica parado.',
        'A barra do celular muda de cor junto com a aba e o arquétipo.'
      ]
    },
    {
      versao: 'v0.4',
      titulo: 'Ficha e vários Invocadores',
      novo: [
        'Vários Invocadores no mesmo navegador: o botão com o nome, abaixo das abas, troca de um para outro (Alt+P). Cada um guarda o próprio arquétipo.',
        'Ficha (Alt+F) com Carteira em PO, PP e PC. O botão Armadura sob medida cobra o dobro do preço, como manda o livro.',
        'Backup em .json de todos os Invocadores, para importar juntando ou substituindo.',
        'Link para mandar um Invocador a alguém: quem abre recebe uma cópia.',
        'Ponte com o Forjador, a Cozinha e o Curandeiro: a Carteira vai e volta por um arquivo .json.',
        'Diagnóstico, atalhos de teclado (?) e busca de ações (Ctrl+K), como nas outras calculadoras.',
        'Começar do zero agora mantém o nome e a Carteira.'
      ]
    },
    {
      versao: 'v0.3',
      titulo: 'Na mesa',
      novo: [
        'Nova seção Na mesa: iniciativa da invocação (role ou digite o d20), testes de resistência e duas perícias com botão de rolar e copiar.',
        'Interposição Instintiva e Sincronia Vital marcam quando foram usadas, e voltam com Nova rodada ou Passar uma rodada.',
        'No 14º nível, marque que você caiu e o app lembra que as invocações ficam (menos as de concentração).',
        'Secundárias guardam ataque, dano e iniciativa (rolada ao invocar, dá para trocar) e têm botão Atacar.',
        'Servos dos Mortos-vivos: digite ataque e dano uma vez e role por servo.',
        'Dragões: Ataque com Asas rola 2d10 e gasta uma ação lendária.'
      ]
    },
    {
      versao: 'v0.2',
      titulo: 'Regras conferidas com o livro',
      novo: [
        'Todos os números foram conferidos com o capítulo do Invocador no Guia de Xyleff Sualky.',
        'O dano do truque da invocação sobe no 5º, 11º e 17º nível, e o truque conta como um ataque só.',
        'O ataque mostra o que vem do arquétipo: ácido do limo, tipo do dragão, 3 ataques da Memória Muscular e as mutações de ataque.',
        'Aberrações: no 15º nível dá um giro em cada tabela. Um 1 numa tabela de dano apaga só aquela tabela, e o +1 de dano por giro entra no ataque.',
        'Vantagem Caótica: o ímpar troca só o seu efeito, e dá para ficar com os dois sem rolar.',
        'Dragões: a CD do medo do Tamanho Dracônico aparece no 11º nível.',
        'Incrementos de atributo da invocação no 4º, 8º, 12º, 16º e 19º, com teto de 20, e campo para o talento.',
        'Número fora da faixa volta para o limite ao sair do campo, com o aviso embaixo. Dado escrito errado também avisa.'
      ]
    },
    {
      versao: 'v0.1',
      titulo: 'Primeira versão',
      novo: [
        'Ficha da Invocação Principal com atributos, CA, PV por nível (role ou digite) e estado: ao seu lado, mandada de volta ou caída.',
        'Magias com CD, ataque, espaços para marcar e invocações secundárias que somem depois de 10 rodadas.',
        'Painel de cada arquétipo: servos dos Mortos-vivos, sopro dos Dragões, mutações das Aberrações e armadura dos Limos.'
      ]
    }
  ];
