  // Fundo animado do Modo invocação. Uma cena por aba, e na aba da Especialidade uma por arquétipo.
  // Regra da família: nada pisca nem corre; o fundo não pode roubar a atenção dos números.
  (function () {
    var KEY = 'invocador-modo-ambiente';
    var canvas = document.getElementById('embers');
    var sw = document.getElementById('forja-switch');
    if (!canvas || !canvas.getContext || !sw) return;
    var ctx = canvas.getContext('2d');
    var root = document.documentElement;
    var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var ativo = false, laco = 0, ultimo = 0, cena = '', cor = '#b2901c', parts = [];

    // vy em px/s (negativo sobe), r raio, vida em s. Tudo lento e com alfa baixo.
    var CENAS = {
      aba1:       { n: 34, forma: 'ponto',  vy: [-14, -6],  vx: 4,  r: [1.2, 2.6], alfa: 0.35 },
      aba2:       { n: 22, forma: 'brilho', vy: [-4, 4],    vx: 5,  r: [2.5, 5],   alfa: 0.30 },
      mortos:     { n: 18, forma: 'veu',    vy: [-8, -3],   vx: 6,  r: [10, 22],   alfa: 0.10 },
      dragoes:    { n: 30, forma: 'ponto',  vy: [-22, -10], vx: 8,  r: [1, 2.2],   alfa: 0.40 },
      aberracoes: { n: 9,  forma: 'massa',  vy: [-3, 3],    vx: 3,  r: [26, 54],   alfa: 0.07 },
      limos:      { n: 24, forma: 'bolha',  vy: [-16, -7],  vx: 3,  r: [2, 6],     alfa: 0.30 }
    };

    function entre(a) { return a[0] + Math.random() * (a[1] - a[0]); }

    function lerPagina() {
      var aba = root.getAttribute('data-oficina') || 'aba1';
      var nova = aba === 'aba3' ? (root.getAttribute('data-arquetipo') || 'mortos') : aba;
      cor = getComputedStyle(root).getPropertyValue('--ember').trim() || cor;
      if (nova !== cena) { cena = nova; parts = []; for (var i = 0; i < CENAS[cena].n; i++) parts.push(nova_(true)); }
    }

    function nova_(espalhar) {
      var c = CENAS[cena];
      return {
        x: Math.random() * W, y: espalhar ? Math.random() * H : H + 30,
        vx: (Math.random() - 0.5) * c.vx, vy: entre(c.vy), r: entre(c.r),
        t: espalhar ? Math.random() * 10 : 0, vida: 8 + Math.random() * 8, fase: Math.random() * 6.28
      };
    }

    function tamanho() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function desenhar(p, c) {
      // entra e sai devagar: alfa sobe no começo da vida e cai no fim, sem cintilar
      var k = Math.min(1, p.t / 2, (p.vida - p.t) / 2);
      ctx.globalAlpha = Math.max(0, k) * c.alfa;
      ctx.fillStyle = cor; ctx.strokeStyle = cor;
      var x = p.x + Math.sin(p.t * 0.4 + p.fase) * 6, y = p.y;
      if (c.forma === 'brilho') {
        var r = p.r; ctx.beginPath();
        ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
        ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
      } else if (c.forma === 'bolha') {
        ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.stroke();
      } else if (c.forma === 'veu' || c.forma === 'massa') {
        var g = ctx.createRadialGradient(x, y, 0, x, y, p.r * (1 + 0.15 * Math.sin(p.t * 0.3 + p.fase)));
        g.addColorStop(0, cor); g.addColorStop(1, 'transparent');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, p.r * 1.2, 0, 6.283); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
      }
    }

    function quadro(agora) {
      var dt = Math.min(0.05, (agora - ultimo) / 1000 || 0); ultimo = agora;
      var c = CENAS[cena];
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.t > p.vida || p.y < -40 || p.y > H + 40) parts[i] = p = nova_(c.vy[1] >= 0);
        desenhar(p, c);
      }
      ctx.globalAlpha = 1;
      laco = requestAnimationFrame(quadro);
    }

    function parar() { cancelAnimationFrame(laco); laco = 0; }

    function iniciar() {
      parar(); tamanho(); lerPagina();
      if (reduz) { ultimo = performance.now(); quadro(ultimo); parar(); return; } // só um quadro parado
      ultimo = performance.now(); laco = requestAnimationFrame(quadro);
    }

    function ligar(on) {
      ativo = on;
      sw.setAttribute('aria-checked', on ? 'true' : 'false');
      root.classList.toggle('forja-on', on);
      safeStorageSet(KEY, on ? '1' : '0');
      if (on) iniciar(); else { parar(); ctx.clearRect(0, 0, W, H); }
    }

    sw.addEventListener('click', function () { ligar(!ativo); });
    window.addEventListener('resize', function () { if (ativo) iniciar(); });
    document.addEventListener('visibilitychange', function () {
      if (!ativo) return;
      if (document.hidden) parar(); else iniciar();
    });
    new MutationObserver(function () { if (ativo) { lerPagina(); if (reduz) iniciar(); } })
      .observe(root, { attributes: true, attributeFilter: ['data-oficina', 'data-theme', 'data-arquetipo'] });

    var salvo = null;
    try { salvo = localStorage.getItem(KEY); } catch (e) {}
    ligar(salvo === '1');
  })();
