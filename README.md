# Ninho do Invocador

Fiz esta ferramenta para mesas de D&D 5e que usam a classe O Invocador, do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus (p. 99 a 111). O Invocador luta por meio de uma criatura que sobe de nível junto com ele, e a ficha dela muda o tempo todo: atributos com incrementos próprios, ataque que dobra e triplica, dano extra de d10 que cresce com o nível, testes, reações e o que cada arquétipo acrescenta. No meio do combate ainda entram as invocações secundárias, cada uma gastando um espaço de magia e durando um minuto. A página faz essas contas e guarda o que foi usado.

Ela fica em https://gabriel-sbs.github.io/calculadora-invocador/, num único `index.html` que também abre offline, igual à Oficina do Forjador, à Cozinha do Cozinheiro e à Enfermaria do Curandeiro.

## O que tem na página

- **Invocação:** você digita o nível e o atributo de conjuração, distribui os atributos da invocação e escolhe os incrementos. PV, CA, ataque, dano e deslocamento aparecem no resumo à direita, e o Rolar ataque já soma tudo. A seção Na mesa tem a iniciativa, os testes de resistência, duas perícias e as reações (Interposição Instintiva e Sincronia Vital), que marcam quando foram usadas e voltam na rodada seguinte.
- **Magias:** os espaços de magia do nível, para marcar os gastos, e as Invocações Secundárias. Você escolhe o círculo, dá nome, ataque e dano, e o Invocar gasta o espaço, rola a iniciativa e começa a contar o minuto.
- **Especialidade:** um painel por arquétipo. Os Servos Reanimados e a Memória Muscular dos Mortos-vivos, o sopro, as asas e o medo do Tamanho Dracônico dos Dragões, as Mutações Aberrantes com as tabelas do livro, e a Armadura Simbionte e a divisão em duas gosmas dos Limos.

Cada aba tem a sua cor, e na Especialidade a cor segue o arquétipo. O Modo invocação, no topo, liga um fundo animado bem discreto, diferente em cada aba e em cada arquétipo.

Todo dado da página tem um botão Rolar e um campo para digitar o que saiu na mesa. Ao rolar no app, o resultado já vai copiado com cada dado e o total, pronto para colar no Discord.

A Ficha (Alt+F) guarda vários Invocadores no mesmo navegador, cada um com o próprio arquétipo e a Carteira em PO, PP e PC. O botão Armadura sob medida cobra o dobro do preço, como manda o livro. O backup baixa um `.json` com todos eles, o link manda uma cópia de um Invocador para outra pessoa, e a Ponte leva e traz a Carteira no mesmo pacote `bancada-pacote-v1` das outras calculadoras. O Ctrl+K acha qualquer ação pelo nome, e o botão Guia mostra em seis prints onde fica cada coisa.

## Como montar o arquivo e rodar os testes

O `build.py` junta os módulos de `src/` no `index.html` único (`data/`, `core/`, `regras/` e `ui/`).

```bash
npm install          # só na primeira vez: baixa o Playwright
npm test             # monta o index.html, roda os testes de regras e os de tela
```

Os testes de tela abrem a página no Chrome ou no Edge que já estiver instalado e usam tudo como uma pessoa usaria.

O que está em `src/core/` é igual em todas as calculadoras. Para mudar algo ali, edite numa delas e rode `python tools/sincronizar.py --aplicar`, que copia para as outras e refaz o `index.html` de cada uma. O teste `nucleo.test.js` falha se alguma cópia ficar diferente. Os prints do Guia saem de `node tools/prints-guia.js`.

---

Conteúdo de fã, não oficial. *Dungeons & Dragons* é marca da Wizards of the Coast. A classe O Invocador é do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus.
