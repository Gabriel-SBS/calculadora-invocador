  // Guia com prints, no mesmo formato do Curandeiro, da Oficina e da Cozinha.
  // Na primeira visita aparece um aviso curto acima das abas oferecendo o Guia; não abre sozinho.
  (function () {
    function $(id) { return document.getElementById(id); }
    function aba(n) { return function () { $('tab-aba' + n).click(); }; }
    var PASSOS = [
      { curto: '1. Invocação', titulo: 'Ficha da invocação', onde: 'Aba Invocação (tecla 1)', img: './assets/tutorial/01-invocacao.jpg',
        alt: 'Aba Invocação com nível, atributos e o resumo do ataque',
        texto: 'Digite o seu nível e o atributo de conjuração. A invocação sobe junto: PV, CA, atributos, ataque e dano aparecem no resumo. Rolar ataque já soma tudo, e os incrementos ficam em "Incrementos de atributo e talento".', acao: aba(1) },
      { curto: '2. Na mesa', titulo: 'Iniciativa, testes e reações', onde: 'Aba Invocação, seção Na mesa', img: './assets/tutorial/02-mesa.jpg',
        alt: 'Seção Na mesa com iniciativa, testes de resistência e reações',
        texto: 'Role ou digite a iniciativa da invocação, marque as duas salvaguardas e escolha duas perícias. Interposição e Sincronia marcam quando foram usadas e voltam com Nova rodada.', acao: function () { $('tab-aba1').click(); $('sec-mesa').scrollIntoView({ block: 'start' }); } },
      { curto: '3. Magias', titulo: 'Espaços e secundárias', onde: 'Aba Magias (tecla 2)', img: './assets/tutorial/03-magias.jpg',
        alt: 'Aba Magias com espaços de magia e uma invocação secundária',
        texto: 'Marque os espaços gastos. Para uma Invocação Secundária, escolha o círculo, dê nome, ataque e dano, e aperte Invocar: o espaço sai sozinho e Passar uma rodada conta o minuto.', acao: aba(2) },
      { curto: '4. Especialidade', titulo: 'Arquétipo', onde: 'Aba Especialidade (tecla 3)', img: './assets/tutorial/04-especialidade.jpg',
        alt: 'Aba Especialidade com o painel do arquétipo',
        texto: 'Escolha Mortos-vivos, Dragões, Aberrações ou Limos. O painel Na mesa muda junto: nos Dragões, por exemplo, tem o sopro com a CD já calculada e os usos que sobram.', acao: aba(3) },
      { curto: '5. Ficha', titulo: 'Ficha e vários Invocadores', onde: 'Botão Ficha abaixo das abas (Alt+F)', img: './assets/tutorial/05-ficha.jpg',
        alt: 'Ficha aberta com Invocadores, Carteira e backup',
        texto: 'A Ficha guarda os Invocadores deste navegador, a Carteira (com Armadura sob medida), o backup em .json, o link para mandar a alguém e a Ponte com as outras calculadoras.', acao: function () { $('ficha-btn').click(); } },
      { curto: '6. Atalhos', titulo: 'Atalhos e busca', onde: 'Ctrl+K em qualquer lugar e ? para a lista', img: './assets/tutorial/06-atalhos.jpg',
        alt: 'Busca de ações aberta com Ctrl+K',
        texto: 'Ctrl+K acha qualquer ação pelo nome. Alt+B abre o Combate, com rodada, PV, ataque, reações e secundárias numa janela só, Alt+R copia o Resumo p/ Mestre e Alt+E abre a Enciclopédia. As teclas 1 a 3 trocam de aba e ? mostra todos os atalhos.', acao: function () { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); } }
    ];
    var dlg = $('tutorial-dialog'), nav = $('tut-nav'), img = $('tut-img'), falha = $('tut-img-fallback');
    if (!dlg) return;
    var idx = 0, antes = null;
    function passo(i) {
      idx = Math.max(0, Math.min(PASSOS.length - 1, i));
      var p = PASSOS[idx];
      $('tut-step-lbl').textContent = (idx + 1) + ' de ' + PASSOS.length;
      $('tut-step-title').textContent = p.titulo;
      $('tut-onde').textContent = 'Onde fica: ' + p.onde;
      $('tut-texto').textContent = p.texto;
      $('tut-prev').disabled = idx === 0;
      $('tut-next').disabled = idx === PASSOS.length - 1;
      falha.hidden = true; img.hidden = false; img.alt = p.alt; img.src = p.img;
      Array.prototype.forEach.call(nav.children, function (b, bi) {
        b.classList.toggle('active', bi === idx);
        b.setAttribute('aria-current', bi === idx ? 'step' : 'false');
      });
    }
    PASSOS.forEach(function (p, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn-chip'; b.textContent = p.curto;
      b.addEventListener('click', function () { passo(i); });
      nav.appendChild(b);
    });
    function abrirGuia() { antes = document.activeElement; passo(0); dlg.showModal(); }
    img.addEventListener('error', function () { img.hidden = true; falha.hidden = false; });
    $('tutorial-btn').addEventListener('click', abrirGuia);
    $('tutorial-close').addEventListener('click', function () { dlg.close(); });
    $('tut-prev').addEventListener('click', function () { passo(idx - 1); });
    $('tut-next').addEventListener('click', function () { passo(idx + 1); });
    $('tut-go').addEventListener('click', function () { dlg.close(); PASSOS[idx].acao(); });
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (antes && antes.focus && document.activeElement === document.body) antes.focus(); });

    // Primeira visita: aviso curto, some de vez ao abrir o Guia ou dizer "Agora não"
    var KEY = 'invocador-guia-visto', bv = $('boas-vindas'), visto = '1';
    try { visto = localStorage.getItem(KEY); } catch (e) {}
    function dispensar() { bv.hidden = true; safeStorageSet(KEY, '1'); }
    if (!visto) bv.hidden = false;
    $('bv-abrir').addEventListener('click', function () { dispensar(); abrirGuia(); });
    $('bv-fechar').addEventListener('click', dispensar);
    $('tutorial-btn').addEventListener('click', function () { if (!bv.hidden) dispensar(); });
  })();
