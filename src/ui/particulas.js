  // Fundo animado do Modo invocação, no mesmo motor do Curandeiro. Cada cena lê a ficha e muda junto com ela:
  // - Invocação: círculo de invocação. Ganha um anel no 5º, no 10º e no 18º nível, apaga quando a invocação
  //   é mandada de volta, racha quando ela cai, e cada secundária ativa vira um círculo menor em órbita.
  // - Magias: um orbe por espaço de magia (aceso = livre, oco = gasto). O Mago traça runas, o Feiticeiro solta
  //   correntes de magia; com concentração, um fio liga os orbes acesos.
  // - Mortos-vivos: cemitério com névoa, fogos-fátuos e espíritos; cada servo reanimado é uma mão saindo da terra.
  // - Dragões: o elemento do tipo escolhido, escamas da cor do dragão e a sombra dele passando (maior no 6º e no 11º).
  // - Aberrações: olhos e um tentáculo por mutação; mutação negativa deixa tudo instável e "Fica cega" fecha os olhos.
  // - Limos: gosma que se divide quando há gosmas na ficha, ácido pingando, percepção às cegas e, do 11º em diante,
  //   metal dissolvendo dentro dela (Acidez).
  // Regra da família: nada pisca nem corre; o fundo não pode roubar a atenção dos números.
  (function () {
    var KEY = 'invocador-modo-ambiente';
    var canvas = document.getElementById('embers');
    var sw = document.getElementById('forja-switch');
    if (!canvas || !canvas.getContext || !sw) return;
    var ctx = canvas.getContext('2d');
    var root = document.documentElement;
    var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var mqEscuro = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    var W = 0, H = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
    var ativo = false, rodando = false, laco = 0, ultimo = 0;
    var cena = '', dark = false, emberCor = '#b2901c', accentCor = '#7d6514', hotCor = '#f5e2a3';
    var tinta = accentCor, luz = emberCor; // tinta: traço que aparece no tema atual; luz: o brilho
    var est = null, S = {};
    var TAU = Math.PI * 2;
    // Força do fundo (menu Mais): discreto apaga e tira coisas da tela; vivo põe mais
    var FORCAS = { discreto: { op: 0.45, dens: 0.6, nome: 'discreto' }, normal: { op: 1, dens: 1, nome: 'normal' }, vivo: { op: 1, dens: 1.5, nome: 'vivo' } };
    var KEY_FORCA = 'invocador-fundo-forca', forca = 'normal';
    try { var fs0 = localStorage.getItem(KEY_FORCA); if (FORCAS[fs0]) forca = fs0; } catch (e) {}
    // tela pequena (celular) leva menos partículas
    function dens() { return FORCAS[forca].dens * (W * H < 500000 ? 0.7 : 1); }
    function qtd(n) { return Math.max(1, Math.round(n * dens())); }
    // Estúdio de testes (teste-animacoes.html): abre o app num iframe com ?estudio=1&cena=...
    var ESTUDIO = /[?&]estudio=1/.test(location.search), FICHA_ESTUDIO = null;

    // ===== Leitura da página e da ficha =====
    function lerEstado() {
      try {
        var p = perfilAtivo(), base = (p && p.estado) || {};
        // no estúdio, a ficha de teste vai por cima da salva, sem gravar nada
        if (FICHA_ESTUDIO) base = Object.assign(JSON.parse(JSON.stringify(base)), FICHA_ESTUDIO);
        est = normalizarEstado(base);
        if (FICHA_ESTUDIO && FICHA_ESTUDIO.gastos != null && typeof espacosMagia === 'function') est.usados = espacosMagia(nivelValido(est.nivel)).map(function (x) { return Math.round(x * FICHA_ESTUDIO.gastos); }).concat([0, 0, 0, 0, 0]).slice(0, 5);
      } catch (e) { est = null; }
    }
    function nivel() { return est && typeof nivelValido === 'function' ? nivelValido(est.nivel) : 1; }
    function lerPagina() {
      var aba = root.getAttribute('data-oficina') || 'aba1';
      cena = aba === 'aba3' ? (root.getAttribute('data-arquetipo') || 'mortos') : aba;
      var th = root.getAttribute('data-theme');
      dark = th === 'dark' || (th !== 'light' && !!(mqEscuro && mqEscuro.matches));
      var cs = getComputedStyle(root);
      emberCor = cs.getPropertyValue('--ember').trim() || emberCor;
      accentCor = cs.getPropertyValue('--accent').trim() || accentCor;
      hotCor = cs.getPropertyValue('--ember-hot').trim() || hotCor;
      tinta = dark ? emberCor : accentCor;
      luz = dark ? hotCor : emberCor;
    }

    // ===== Ajudantes =====
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function clamp(x) { return Math.max(0, Math.min(1, x)); }
    function suave(x) { x = clamp(x); return x * x * (3 - 2 * x); }
    function semente(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
    function hexRgb(h) {
      h = String(h || '').trim();
      if (h.charAt(0) !== '#') return [128, 128, 128];
      if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
      var n = parseInt(h.slice(1, 7), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    function rgba(h, a) { var c = hexRgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
    function mistura(h1, h2, k) {
      var a = hexRgb(h1), b = hexRgb(h2);
      return '#' + [0, 1, 2].map(function (i) { var v = Math.round(a[i] + (b[i] - a[i]) * k); return (v < 16 ? '0' : '') + v.toString(16); }).join('');
    }
    function dot(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    function circ(r) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
    function mdc(a, b) { return b ? mdc(b, a % b) : a; }
    // polígono estrelado {n/k}; quando n e k têm divisor comum, desenha cada figura separada (hexagrama = 2 triângulos)
    function estrela(n, k, r) {
      var g = mdc(n, k);
      ctx.beginPath();
      for (var s = 0; s < g; s++) {
        for (var i = 0; i <= n / g; i++) {
          var a = (s + i * k) * TAU / n - Math.PI / 2;
          if (!i) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
      }
      ctx.stroke();
    }

    // Brilho redondo pronto (uma imagem por cor), em vez de degradê novo a cada quadro
    var BRILHO = {};
    function brilho(cor) {
      var c = BRILHO[cor];
      if (!c) {
        c = BRILHO[cor] = document.createElement('canvas'); c.width = c.height = 64;
        var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, rgba(cor, 1)); gr.addColorStop(0.4, rgba(cor, 0.35)); gr.addColorStop(1, rgba(cor, 0));
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      }
      return c;
    }
    function glow(cor, x, y, r, a) { if (a <= 0.003) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(brilho(cor), x - r, y - r, r * 2, r * 2); }
    function glowE(cor, x, y, rx, ry, a) { if (a <= 0.003) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(brilho(cor), x - rx, y - ry, rx * 2, ry * 2); }

    // Desenhos em SVG viram bitmap uma vez só (o que pesa é redesenhar SVG a cada quadro)
    var SPR = {};
    function sprite(chave, svg, px) {
      var e = SPR[chave];
      if (!e) {
        e = SPR[chave] = {};
        var im = new Image();
        im.onload = function () {
          var c = document.createElement('canvas'); c.width = c.height = px;
          c.getContext('2d').drawImage(im, 0, 0, px, px); e.bmp = c;
        };
        im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" width="' + px + '" height="' + px + '">' + svg + '</svg>');
      }
      return e.bmp;
    }
    function pinta(bmp, tam) { if (bmp) ctx.drawImage(bmp, -tam / 2, -tam / 2, tam, tam); }

    // Movimento natural de quem cai (igual ao Curandeiro): giro e deriva mudam devagar, e parte só balança
    function natural(p) {
      p.n = { f1: rnd(0.15, 0.5), f2: rnd(0.12, 0.45), f3: rnd(0.2, 0.6), f4: rnd(0.07, 0.2), p1: rnd(0, 6.28), p2: rnd(0, 6.28), p3: rnd(0, 6.28), p4: rnd(0, 6.28),
        balanca: Math.random() < 0.35, amp: rnd(0.5, 1.3), deriva: rnd(-12, 12), vx: 0 };
      p.vr *= Math.random() < 0.5 ? -1 : 1;
      return p;
    }
    function moverNatural(p, dt, t) {
      var n = p.n;
      p.rot += p.vr * (0.35 + 0.9 * (0.5 + 0.5 * Math.sin(t * n.f1 + n.p1))) * dt;
      if (n.balanca) p.giro = n.p2 + n.amp * Math.sin(t * p.vg * 0.7 + n.p3) + 0.25 * Math.sin(t * n.f3 + n.p4);
      else p.giro += p.vg * (0.4 + 1.2 * (0.5 + 0.5 * Math.sin(t * n.f2 + n.p2))) * dt;
      n.vx += ((n.deriva + 18 * Math.sin(t * n.f4 + n.p4)) - n.vx) * Math.min(1, dt * 0.6);
      p.x += (n.vx + 9 * Math.sin(t * n.f3 * 2.3 + n.p1) * (p.z || 1)) * dt;
      p.y += p.vy * (0.85 + 0.25 * Math.abs(Math.cos(p.giro))) * dt;
    }

    // Faixa de pincel (fina nas pontas), do Curandeiro: os pontos a0..a1 do caminho
    function fita(pts, a0, a1, larg, cor, alfa) {
      if (a1 - a0 < 2) return;
      var esq = [], dir = [], j;
      for (j = a0; j <= a1; j++) {
        var pa = pts[Math.max(a0, j - 1)], pb = pts[Math.min(a1, j + 1)];
        var tx = pb[0] - pa[0], ty = pb[1] - pa[1], tl = Math.hypot(tx, ty) || 1;
        var hw = larg * Math.pow(Math.sin(Math.PI * (j - a0) / (a1 - a0)), 0.7) / 2;
        esq.push([pts[j][0] - ty / tl * hw, pts[j][1] + tx / tl * hw]); dir.push([pts[j][0] + ty / tl * hw, pts[j][1] - tx / tl * hw]);
      }
      ctx.globalAlpha = alfa; ctx.fillStyle = cor; ctx.beginPath(); ctx.moveTo(esq[0][0], esq[0][1]);
      for (j = 1; j < esq.length; j++) ctx.lineTo(esq[j][0], esq[j][1]);
      for (j = dir.length - 1; j >= 0; j--) ctx.lineTo(dir[j][0], dir[j][1]);
      ctx.closePath(); ctx.fill();
    }

    // Camada de meia resolução para desenhar várias formas como uma só (gosmas que se tocam, a sombra do dragão)
    var CAMADA = null;
    function camada() {
      var w = Math.ceil(W / 2), h = Math.ceil(H / 2);
      if (!CAMADA || CAMADA.width !== w || CAMADA.height !== h) { CAMADA = document.createElement('canvas'); CAMADA.width = w; CAMADA.height = h; }
      var g = CAMADA.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(0.5, 0, 0, 0.5, 0, 0);
      return g;
    }

    // Runas: 18 sinais fixos, cada um com 2 a 4 traços numa grade de 3×4
    var RUNAS = [];
    (function () {
      var r = semente(7);
      for (var i = 0; i < 18; i++) {
        var tr = [], n = 2 + Math.floor(r() * 3);
        for (var k = 0; k < n; k++) {
          var a = Math.floor(r() * 12), b = Math.floor(r() * 12); if (a === b) b = (b + 5) % 12;
          tr.push([a % 3 - 1, Math.floor(a / 3) - 1.5, b % 3 - 1, Math.floor(b / 3) - 1.5]);
        }
        tr.ponto = r() < 0.4 ? [Math.floor(r() * 3) - 1, -2.3] : null;
        RUNAS.push(tr);
      }
    })();
    function runa(i, u) {
      var tr = RUNAS[i % RUNAS.length];
      ctx.beginPath();
      tr.forEach(function (s) { ctx.moveTo(s[0] * u, s[1] * u); ctx.lineTo(s[2] * u, s[3] * u); });
      ctx.stroke();
      if (tr.ponto) { ctx.beginPath(); ctx.arc(tr.ponto[0] * u, tr.ponto[1] * u, u * 0.28, 0, TAU); ctx.stroke(); }
    }

    var INICIO = {}, QUADRO = {};

    // Cenário pronto (parede, chão, estante, céu): desenhado uma vez por tamanho, tema e cor
    var CEN = {};
    function corFundo() { return getComputedStyle(root).getPropertyValue('--bg').trim() || (dark ? '#14120f' : '#f3efe6'); }
    function cenario(nome, fn) {
      var chave = W + 'x' + H + (dark ? 'E' : 'C') + emberCor, c = CEN[nome];
      if (c && c.chave === chave) return c.cv;
      var esc = Math.min(DPR, 1.5), cv = document.createElement('canvas');
      cv.width = Math.ceil(W * esc); cv.height = Math.ceil(H * esc);
      var g = cv.getContext('2d'); g.scale(esc, esc);
      fn(g, corFundo());
      CEN[nome] = { chave: chave, cv: cv };
      return cv;
    }
    function pintaCenario(cv) { ctx.globalAlpha = 1; ctx.drawImage(cv, 0, 0, W, H); }
    // parede de blocos de pedra (ritual e biblioteca)
    function paredeBlocos(g, r, y1, alt, pedra, junta) {
      g.fillStyle = junta; g.fillRect(0, 0, W, y1);
      for (var y = 0; y < y1; y += alt) {
        var x = -r() * 80;
        while (x < W) {
          var w = alt * (1.8 + r() * 1.6), hh = Math.min(alt, y1 - y) - 3;
          if (hh > 3) {
            var tom = (r() - 0.5) * 0.09;
            g.fillStyle = mistura(pedra, tom > 0 ? '#ffffff' : '#000000', Math.abs(tom));
            retArred(g, x + 1.5, y + 1.5, w - 3, hh, 3); g.fill();
            g.globalAlpha = dark ? 0.08 : 0.35; g.fillStyle = '#ffffff'; g.fillRect(x + 4, y + 2, w - 8, 1.4);
            g.globalAlpha = 1;
          }
          x += w;
        }
      }
    }
    // vela: a chama balança devagar; fogo 0 = apagada
    function vela(x, yb, h, w, fogo, t, f) {
      ctx.globalAlpha = 1; ctx.fillStyle = S.cera;
      ctx.beginPath(); ctx.ellipse(x, yb, w * 0.95, w * 0.32, 0, 0, TAU); ctx.fill();
      ctx.fillRect(x - w / 2, yb - h, w, h);
      ctx.globalAlpha = 0.22; ctx.fillStyle = '#000000'; ctx.fillRect(x + w * 0.12, yb - h, w * 0.38, h);
      ctx.globalAlpha = 0.8; ctx.strokeStyle = dark ? '#0d0b09' : '#3a2e22'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, yb - h); ctx.lineTo(x, yb - h - w * 0.45); ctx.stroke();
      if (fogo > 0.02) {
        var fy = yb - h - w * 0.35, fh = w * 2.6 * fogo * (0.92 + 0.08 * Math.sin(t * 1.3 + f)), bal = Math.sin(t * 0.9 + f) * w * 0.25;
        glow('#ffb04a', x, fy - fh * 0.4, w * 9 * fogo, (dark ? 0.2 : 0.13) * fogo);
        ctx.globalAlpha = 0.9 * fogo; ctx.fillStyle = '#ffc45c';
        ctx.beginPath(); ctx.moveTo(x - w * 0.42, fy); ctx.quadraticCurveTo(x - w * 0.5, fy - fh * 0.5, x + bal, fy - fh); ctx.quadraticCurveTo(x + w * 0.5, fy - fh * 0.5, x + w * 0.42, fy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff4d6'; dot(x, fy - fh * 0.25, w * 0.22);
      }
    }
    // fumaça fina: de vela apagada, e um sopro maior na hora que ela apaga
    function soltarFumaca(x, y, n, a) {
      for (var i = 0; i < n && S.fumaca.length < 90; i++) S.fumaca.push({ x: x + rnd(-1, 1), y: y - i * 3, r: rnd(1.4, 2.4), vy: rnd(12, 20), vida: 0, dur: rnd(2.5, 4), fase: rnd(0, 6.28), a: a });
    }
    function fumaca(dt, t) {
      ctx.fillStyle = dark ? '#8a8478' : '#7a7266';
      S.fumaca = S.fumaca.filter(function (p) {
        p.vida += dt; p.y -= p.vy * dt; p.x += Math.sin(t * 0.9 + p.fase + p.vida) * 6 * dt;
        var k = p.vida / p.dur; ctx.globalAlpha = Math.sin(Math.PI * clamp(k)) * p.a; dot(p.x, p.y, p.r * (1 + k * 3));
        return p.vida < p.dur;
      });
    }

    // ===== Aba 1: Invocação, numa câmara de ritual =====
    function estadoInv() { return (est && est.inv && est.inv.estado) || 'ativa'; }
    function alvoVivo() { var s = estadoInv(); return s === 'ativa' ? 1 : s === 'dispensada' ? 0.4 : 0.2; }
    function aneisDoNivel() { var n = nivel(); return n >= 18 ? 4 : n >= 10 ? 3 : n >= 5 ? 2 : 1; }
    // fração dos PV da invocação (as velas apagam conforme ela apanha)
    function fracPV() {
      if (estadoInv() === 'caida') return 0;
      if (FICHA_ESTUDIO && FICHA_ESTUDIO.pvFrac != null) return clamp(FICHA_ESTUDIO.pvFrac);
      try {
        var p = est.inv.pv; if (p == null || p === '') return 1;
        var n = nivel(), at = atributosFinais(est.inv.attrs, est.inv.asi, n);
        return clamp(+p / pvInvocacao(n, modAtributo(at.con), est.inv.dadosPV));
      } catch (e) { return 1; }
    }
    // o círculo fica riscado no chão, visto de lado (achatado)
    function geoRitual() {
      var retrato = W < H, chao = H * (retrato ? 0.62 : 0.5), pers = retrato ? 0.5 : 0.36;
      var cy = chao + (H - chao) * 0.52;
      return { chao: chao, pers: pers, cx: W * 0.5, cy: cy, R: Math.min(W * (retrato ? 0.42 : 0.4), (H - chao) * 0.44 / (pers * 1.12)) };
    }
    function cenaRitual() {
      return cenario('ritual', function (g, bg) {
        var r = semente(31), G = geoRitual(), i, k;
        var pedra = dark ? mistura(bg, '#b0a690', 0.1) : mistura(bg, '#5a5040', 0.08);
        var junta = dark ? mistura(bg, '#000000', 0.45) : mistura(bg, '#4a4030', 0.18);
        paredeBlocos(g, r, G.chao, 46, pedra, junta);
        // pilares
        var pl = Math.min(80, W * 0.09);
        [W * 0.08, W * 0.92].forEach(function (px) {
          var cl = mistura(pedra, '#ffffff', dark ? 0.06 : 0.25), cs = mistura(pedra, '#000000', dark ? 0.35 : 0.12);
          var gp = g.createLinearGradient(px - pl / 2, 0, px + pl / 2, 0); gp.addColorStop(0, cs); gp.addColorStop(0.35, cl); gp.addColorStop(1, cs);
          g.fillStyle = gp; g.fillRect(px - pl / 2, 0, pl, G.chao);
          g.fillStyle = cs; g.fillRect(px - pl * 0.65, G.chao - 18, pl * 1.3, 18); g.fillRect(px - pl * 0.65, 30, pl * 1.3, 14);
          g.strokeStyle = junta; g.lineWidth = 1;
          for (k = 1; k < 4; k++) { g.beginPath(); g.moveTo(px - pl / 2 + k * pl / 4, 44); g.lineTo(px - pl / 2 + k * pl / 4, G.chao - 18); g.stroke(); }
        });
        // estandartes com o selo do Invocador
        if (W > 560) [W * 0.27, W * 0.73].forEach(function (bx) {
          var bw = Math.min(70, W * 0.06), bh = G.chao * 0.55, by = G.chao * 0.08, ey = by + bh * 0.4, er = bw * 0.3;
          g.fillStyle = dark ? mistura(bg, emberCor, 0.22) : mistura(bg, accentCor, 0.3);
          g.beginPath(); g.moveTo(bx - bw / 2, by); g.lineTo(bx + bw / 2, by); g.lineTo(bx + bw / 2, by + bh); g.lineTo(bx, by + bh - bw * 0.4); g.lineTo(bx - bw / 2, by + bh); g.closePath(); g.fill();
          g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(bx - bw / 2, by, bw * 0.18, bh - 4);
          g.strokeStyle = dark ? '#3a2e22' : '#7a5a3a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx - bw * 0.7, by); g.lineTo(bx + bw * 0.7, by); g.stroke();
          g.strokeStyle = dark ? rgba(hotCor, 0.45) : 'rgba(255,255,255,0.7)'; g.lineWidth = 1.5;
          g.beginPath(); g.arc(bx, ey, er, 0, TAU); g.stroke();
          g.beginPath(); for (i = 0; i <= 3; i++) { var a = -Math.PI / 2 + i * TAU / 3; if (!i) g.moveTo(bx + Math.cos(a) * er, ey + Math.sin(a) * er); else g.lineTo(bx + Math.cos(a) * er, ey + Math.sin(a) * er); } g.stroke();
        });
        // chão de lajes em anéis em volta do círculo
        g.fillStyle = dark ? mistura(bg, '#000000', 0.2) : mistura(bg, '#4a4030', 0.1); g.fillRect(0, G.chao, W, H - G.chao);
        g.save(); g.beginPath(); g.rect(0, G.chao, W, H - G.chao); g.clip();
        g.strokeStyle = junta; g.lineWidth = 1.4;
        for (k = 1; k < 9; k++) { g.beginPath(); g.ellipse(G.cx, G.cy, G.R * 0.42 * k, G.R * 0.42 * k * G.pers, 0, 0, TAU); g.stroke(); }
        for (k = 0; k < 24; k++) {
          var aa = k * TAU / 24 + (k % 2) * 0.06;
          g.beginPath(); g.moveTo(G.cx + Math.cos(aa) * G.R * 0.42, G.cy + Math.sin(aa) * G.R * 0.42 * G.pers); g.lineTo(G.cx + Math.cos(aa) * W * 1.5, G.cy + Math.sin(aa) * W * 1.5 * G.pers); g.stroke();
        }
        g.restore();
        var gb = g.createLinearGradient(0, G.chao - 50, 0, G.chao + 30); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(0.6, dark ? 'rgba(0,0,0,0.4)' : 'rgba(40,30,20,0.12)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gb; g.fillRect(0, G.chao - 50, W, 80);
        var gv = g.createRadialGradient(G.cx, G.cy, G.R * 0.4, G.cx, G.cy * 0.8, Math.max(W, H) * 0.85);
        gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(1, dark ? 'rgba(0,0,0,0.55)' : 'rgba(40,30,20,0.16)');
        g.fillStyle = gv; g.fillRect(0, 0, W, H);
      });
    }
    // silhueta da invocação no centro, conforme o arquétipo (C = cor), e onde ficam os olhos
    var SIL = {
      mortos: '<g fill="none" stroke="C" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M0 -26V10M-12 -18Q0 -22 12 -18M-14 -11Q0 -15 14 -11M-12 -4Q0 -8 12 -4M-10 10Q0 16 10 10M-12 -22L-22 -6L-26 8M12 -22L22 -6L28 6M-6 12L-10 30L-12 48M6 12L10 30L12 48"/></g><circle cx="0" cy="-36" r="10" fill="C"/><path d="M-6 -28h12v6h-12z" fill="C"/>',
      dragoes: '<path fill="C" d="M0 -4L-30 -40L-22 -20L-40 -28L-26 -6L-44 -8L-8 10Z M0 -4L30 -40L22 -20L40 -28L26 -6L44 -8L8 10Z"/><ellipse cx="0" cy="22" rx="17" ry="24" fill="C"/><path fill="C" d="M-7 4Q-6 -18 -2 -30L10 -38L5 -28Q4 -12 8 4Z"/><path d="M10 42Q34 50 42 30" fill="none" stroke="C" stroke-width="6" stroke-linecap="round"/><path d="M-14 38h10v10h-10zM4 38h10v10h-10z" fill="C"/>',
      aberracoes: '<g fill="none" stroke="C" stroke-width="6" stroke-linecap="round"><path d="M-14 20Q-26 36 -40 34M-6 26Q-8 40 -18 48M6 26Q10 40 4 48M14 20Q30 30 38 46M-20 4Q-38 0 -44 -14M20 4Q36 -2 44 10"/></g><ellipse cx="0" cy="4" rx="24" ry="26" fill="C"/>',
      limos: '<path fill="C" d="M-40 48Q-44 10 -14 -4Q0 -10 14 -4Q44 10 40 48Z"/><circle cx="-24" cy="2" r="6" fill="C"/>'
    };
    var OLHOS_SIL = { mortos: [[-4, -37], [4, -37]], dragoes: [[4, -33]], aberracoes: [[0, 0]], limos: [[-9, 16], [9, 16]] };
    function arqAtual() { var a = (est && est.arquetipo) || root.getAttribute('data-arquetipo') || 'mortos'; return SIL[a] ? a : 'mortos'; }
    function corSil() { var bg = corFundo(); return dark ? mistura(bg, '#000000', 0.55) : mistura(bg, '#2a2018', 0.5); }
    function spriteSil(arq, cor) { return sprite('sil-' + arq + cor, SIL[arq].replace(/C/g, cor), 256); }

    INICIO.aba1 = function () {
      var r = semente(11);
      S.vivo = alvoVivo(); S.aneis = aneisDoNivel(); S.giro = rnd(0, 6); S.racha = estadoInv() === 'caida' ? 1 : 0;
      S.motes = []; S.cinzas = []; S.sats = []; S.acum = 0; S.rachas = []; S.fumaca = [];
      S.sil = estadoInv() === 'ativa' ? 1 : estadoInv() === 'dispensada' ? 0.3 : 0;
      S.silCor = corSil(); S.cera = dark ? mistura('#d9cfb8', corFundo(), 0.4) : '#e9dfc6';
      S.velas = []; var acesas = Math.ceil(fracPV() * 5 - 1e-6);
      for (var i = 0; i < 5; i++) S.velas.push({ fogo: i < acesas ? 1 : 0, aceso: i < acesas, f: rnd(0, 6.28), alt: 0.85 + 0.15 * (i % 3) });
      for (i = 0; i < 5; i++) {
        var a = i * 1.257 + r() * 0.6, pts = [[0, 0]], d = 0;
        while (d < 1.02) { d += 0.1 + r() * 0.12; a += (r() - 0.5) * 0.7; pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
        S.rachas.push(pts);
      }
    };
    QUADRO.aba1 = function (dt, t) {
      var s = estadoInv(), caida = s === 'caida', disp = s === 'dispensada', i;
      S.vivo += (alvoVivo() - S.vivo) * Math.min(1, dt * 0.8);
      S.aneis += (aneisDoNivel() - S.aneis) * Math.min(1, dt * 0.6);
      S.racha += ((caida ? 1 : 0) - S.racha) * Math.min(1, dt * 0.7);
      S.sil += ((s === 'ativa' ? 1 : disp ? 0.3 : 0) - S.sil) * Math.min(1, dt * 0.6);
      S.giro += dt * 0.03 * S.vivo * (caida ? 0 : 1);
      var G = geoRitual(), cx = G.cx, cy = G.cy, R = G.R, P = G.pers, v = S.vivo, u = R * 0.022;
      var resp = 0.9 + 0.1 * Math.sin(t * 0.5);
      var A = (dark ? 0.5 : 0.45) * (0.3 + 0.7 * v) * resp;
      pintaCenario(cenaRitual());
      glowE(luz, cx, cy, R * 1.2, R * 1.2 * P, (dark ? 0.2 : 0.14) * v * resp);

      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, P); ctx.strokeStyle = tinta; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // anel 1, sempre: borda dupla e uma faixa de runas girando
      if (caida) ctx.setLineDash([R * 0.42, R * 0.07, R * 0.16, R * 0.11]);
      ctx.globalAlpha = A; ctx.lineWidth = 2; circ(R); ctx.lineWidth = 1; circ(R * 0.86);
      ctx.setLineDash([]); ctx.lineWidth = 1.4;
      for (i = 0; i < 28; i++) {
        if (caida && (i % 5 === 2 || i % 7 === 0)) continue; // no círculo rachado faltam runas
        ctx.save(); ctx.rotate(S.giro + i * TAU / 28); ctx.translate(0, -R * 0.93); ctx.globalAlpha = A * 0.9; runa(i, u); ctx.restore();
      }
      // anel 2 (5º nível): hexagrama
      var k2 = clamp(S.aneis - 1);
      if (k2 > 0.01) {
        ctx.save(); ctx.rotate(-S.giro * 1.5); ctx.globalAlpha = A * k2; ctx.lineWidth = 1.4;
        if (caida) ctx.setLineDash([R * 0.2, R * 0.06]);
        circ(R * 0.64); estrela(6, 2, R * 0.64); ctx.setLineDash([]);
        for (i = 0; i < 6; i++) { var av = i * TAU / 6 - Math.PI / 2; ctx.beginPath(); ctx.arc(Math.cos(av) * R * 0.64, Math.sin(av) * R * 0.64, u * 1.3, 0, TAU); ctx.stroke(); }
        ctx.restore();
      }
      // anel 3 (10º, Evolução Arcana): anel pontilhado por fora, com 8 nós
      var k3 = clamp(S.aneis - 2);
      if (k3 > 0.01) {
        ctx.save(); ctx.rotate(S.giro * 0.7); ctx.globalAlpha = A * k3 * 0.85; ctx.lineWidth = 1.2;
        ctx.setLineDash([2, 7]); circ(R * 1.12); ctx.setLineDash([]);
        for (i = 0; i < 8; i++) { ctx.save(); ctx.rotate(i * TAU / 8); ctx.translate(0, -R * 1.12); ctx.globalAlpha = A * k3; circ(R * 0.045); runa(i + 7, u * 0.7); ctx.restore(); }
        ctx.restore();
      }
      // anel 4 (18º, Invocações Poderosas): heptagrama
      var k4 = clamp(S.aneis - 3);
      if (k4 > 0.01) { ctx.save(); ctx.rotate(S.giro * 0.4); ctx.globalAlpha = A * k4; ctx.lineWidth = 1.2; estrela(7, 3, R * 0.84); ctx.restore(); }
      ctx.globalAlpha = A; ctx.lineWidth = 1.4; circ(R * 0.14);
      // rachaduras, que crescem do centro quando a invocação cai
      if (S.racha > 0.02) {
        ctx.globalAlpha = A * 1.3; ctx.lineWidth = 1.6;
        S.rachas.forEach(function (pts) {
          var m = Math.max(2, Math.ceil(pts.length * S.racha));
          ctx.beginPath();
          for (var j = 0; j < m; j++) { if (!j) ctx.moveTo(pts[j][0] * R, pts[j][1] * R); else ctx.lineTo(pts[j][0] * R, pts[j][1] * R); }
          ctx.stroke();
        });
      }
      ctx.restore();

      // invocações secundárias: um círculo menor riscado no chão, girando em volta
      var ns = Math.min(6, ((est && est.secundarias) || []).length);
      while (S.sats.length < ns) S.sats.push({ k: S.novo ? 1 : 0, off: S.sats.length * TAU / Math.max(1, ns), fase: rnd(0, 6.28) });
      S.sats.forEach(function (st, j) {
        st.k += ((j < ns ? 1 : 0) - st.k) * Math.min(1, dt * 1.2);
        st.off += (j * TAU / Math.max(1, ns) - st.off) * Math.min(1, dt * 0.8);
      });
      S.sats = S.sats.filter(function (st, j) { return j < ns || st.k > 0.02; });
      S.sats.forEach(function (st, j) {
        var ang = S.giro * 1.8 + st.off - Math.PI / 2, co = Math.cos(ang), si = Math.sin(ang), rs = R * 0.13;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, P);
        var ox = co * R * 1.24, oy = si * R * 1.24;
        ctx.strokeStyle = tinta; ctx.lineWidth = 1.2; ctx.globalAlpha = A * st.k * 0.6; ctx.setLineDash([3, 6]);
        ctx.beginPath(); ctx.moveTo(co * R * 1.12, si * R * 1.12); ctx.lineTo(ox - co * rs, oy - si * rs); ctx.stroke(); ctx.setLineDash([]);
        ctx.translate(ox, oy); ctx.rotate(-S.giro * 3 + st.fase); ctx.globalAlpha = A * st.k;
        circ(rs); estrela(3, 1, rs * 0.8); runa(j + 2, u * 0.8); ctx.restore();
        glowE(luz, cx + ox, cy + oy * P, rs * 1.6, rs * 1.6 * P, 0.16 * st.k * v);
      });

      // essência: em campo, é puxada em espiral para o círculo; mandada de volta, se espalha para fora
      S.acum += dt * (disp ? 3 : caida ? 0 : 7) * (0.4 + 0.6 * v) * dens();
      while (S.acum >= 1) {
        S.acum--;
        if (S.motes.length > 120) continue;
        if (disp) S.motes.push({ r: R * rnd(0.15, 0.8), a: rnd(0, TAU), vr: rnd(14, 30), w: rnd(-0.1, 0.1), vida: 0, dur: rnd(3, 5), z: rnd(0.5, 1), h: rnd(0, 1) });
        else S.motes.push({ r: R * rnd(1.25, 1.8), a: rnd(0, TAU), vr: -R * rnd(0.07, 0.12), w: rnd(0.12, 0.22), vida: 0, dur: 0, z: rnd(0.5, 1), h: rnd(0, 1) });
      }
      var ponto = dark ? luz : tinta, alt = Math.min(Math.max(R * 0.68, H * 0.17), cy * 0.62);
      for (i = S.motes.length - 1; i >= 0; i--) {
        var m = S.motes[i];
        m.vida += dt; m.r += m.vr * dt; m.a += m.w * dt * (R / Math.max(m.r, R * 0.2));
        var fa = Math.min(1, m.vida / 1.2) * (m.dur ? Math.max(0, 1 - m.vida / m.dur) : clamp((m.r - R * 0.1) / (R * 0.3)));
        if (fa <= 0 && m.vida > 0.5) { S.motes.splice(i, 1); continue; }
        // a essência sobe em espiral até a altura da invocação conforme chega perto do centro
        var subida = disp ? m.vida * 20 : (1 - clamp(m.r / (R * 1.8))) * alt * 0.7 * m.h;
        var mx = cx + Math.cos(m.a) * m.r, my = cy + Math.sin(m.a) * m.r * P - subida;
        glow(luz, mx, my, 7 * m.z, fa * 0.45);
        ctx.globalAlpha = fa * 0.85; ctx.fillStyle = ponto; dot(mx, my, 1.3 * m.z);
      }

      // velas: uma a cada 20% dos PV; vão apagando de trás para a frente conforme a invocação apanha
      var acesas = Math.ceil(fracPV() * 5 - 1e-6), velas = [];
      S.velas.forEach(function (vl, j) {
        var a = -Math.PI / 2 + Math.PI / 5 + j * TAU / 5, sn = Math.sin(a), sc = 0.8 + 0.2 * (sn + 1) / 2;
        var w = Math.max(4, R * 0.03) * sc, h = R * 0.1 * sc * vl.alt, x = cx + Math.cos(a) * R * 1.04, yb = cy + sn * R * 1.04 * P;
        var quer = j < acesas;
        if (vl.aceso && !quer && !S.novo) soltarFumaca(x, yb - h - w * 0.5, 8, 0.22);
        vl.aceso = quer;
        vl.fogo += ((quer ? (disp ? 0.6 : 1) : 0) - vl.fogo) * Math.min(1, dt * 2);
        if (!quer && Math.random() < dt * 0.8) soltarFumaca(x, yb - h - w * 0.5, 1, 0.1);
        velas.push({ vl: vl, x: x, yb: yb, w: w, h: h, tras: sn < 0 });
      });
      velas.forEach(function (q) { if (q.tras) vela(q.x, q.yb, q.h, q.w, q.vl.fogo, t, q.vl.f); });

      // a invocação: silhueta respirando no centro; dispensada fica translúcida, caída some
      var arq = arqAtual(), bmp = spriteSil(arq, S.silCor), tam = alt / 0.98;
      if (S.sil > 0.01) {
        glowE(luz, cx, cy - alt * 0.5, R * 0.22, alt * 0.75, (dark ? 0.12 : 0.08) * S.sil * resp);
        glow(luz, cx, cy - alt * 0.45, alt * 0.7, (dark ? 0.2 : 0.14) * S.sil);
        var rsp = Math.sin(t * 0.6);
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + 0.008 * rsp, 1 + 0.018 * rsp);
        ctx.globalAlpha = S.sil; if (bmp) ctx.drawImage(bmp, -tam / 2, -tam * 0.98, tam, tam);
        ctx.restore();
        (OLHOS_SIL[arq] || []).forEach(function (o) {
          var ox = cx + o[0] / 100 * tam, oy = cy - tam * 0.48 + o[1] / 100 * tam * (1 + 0.018 * rsp);
          glow(luz, ox, oy, tam * 0.05, 0.7 * S.sil); ctx.globalAlpha = 0.9 * S.sil; ctx.fillStyle = dark ? hotCor : emberCor; dot(ox, oy, Math.max(1.2, tam * 0.008));
        });
      }
      velas.forEach(function (q) { if (!q.tras) vela(q.x, q.yb, q.h, q.w, q.vl.fogo, t, q.vl.f); });

      // caída: cinzas subindo de onde ela estava
      if (caida && S.cinzas.length < 40 && Math.random() < dt * 5) {
        var aa = rnd(0, TAU), rr = R * rnd(0, 0.5);
        S.cinzas.push({ x: cx + Math.cos(aa) * rr, y: cy + Math.sin(aa) * rr * P - rnd(0, alt * 0.6), vy: -rnd(8, 16), vida: 0, dur: rnd(5, 8), fase: rnd(0, 6.28), r: rnd(1, 2.2) });
      }
      ctx.fillStyle = dark ? '#9a9486' : '#6b6558';
      S.cinzas = S.cinzas.filter(function (c) {
        c.vida += dt; c.y += c.vy * dt; c.x += Math.sin(t * 0.8 + c.fase) * 8 * dt;
        ctx.globalAlpha = Math.sin(Math.PI * clamp(c.vida / c.dur)) * 0.6; dot(c.x, c.y, c.r);
        return c.vida < c.dur;
      });
      fumaca(dt, t);
    };

    // ===== Aba 2: Magias. Mago num escritório, Feiticeiro sob um céu rachado =====
    var ROMANOS = ['I', 'II', 'III', 'IV', 'V'];
    // espaços de magia: liga e desliga devagar; no descanso longo reacendem um depois do outro
    function atualizarEspacos(dt) {
      var esp = typeof espacosMagia === 'function' ? espacosMagia(nivel()) : [2], us = (est && est.usados) || [], vistos = {}, novos = 0;
      for (var c = 0; c < 5; c++) {
        for (var k = 0; k < (esp[c] || 0); k++) {
          var key = c + '-' + k, o = S.orbes[key], livre = k < (esp[c] || 0) - (us[c] || 0);
          if (!o) o = S.orbes[key] = { c: c, k: k, ex: S.novo ? 1 : 0, ac: S.novo && livre ? 1 : 0, alvo: 0, espera: S.novo ? 0 : novos++ * 0.25, p1: rnd(0, 6.28), p2: rnd(0, 1) };
          else if (livre && !o.alvo) o.espera = novos++ * 0.25;
          o.alvo = livre ? 1 : 0; vistos[key] = 1;
        }
      }
      Object.keys(S.orbes).forEach(function (key) {
        var o = S.orbes[key];
        if (!vistos[key]) o.alvo = 0;
        o.ex += ((vistos[key] ? 1 : 0) - o.ex) * Math.min(1, dt * 1.2);
        if (o.espera > 0 && o.alvo) o.espera -= dt; else o.ac += (o.alvo - o.ac) * Math.min(1, dt * 1.5);
        if (!vistos[key] && o.ex < 0.01) delete S.orbes[key];
      });
      return esp;
    }
    function orbe(c, k) { return S.orbes[c + '-' + k]; }
    // concentração: um anel de runas girando em volta do foco da magia
    function anelConc(x, y, rad, pers, t) {
      if (S.conc < 0.01) return;
      glowE(luz, x, y, rad * 1.1, rad * 1.1 * pers, 0.12 * S.conc);
      ctx.save(); ctx.translate(x, y); ctx.scale(1, pers); ctx.strokeStyle = luz; ctx.lineCap = 'round';
      ctx.save(); ctx.rotate(t * 0.12); ctx.globalAlpha = 0.5 * S.conc; ctx.lineWidth = 1.3; circ(rad);
      for (var i = 0; i < 12; i++) { ctx.save(); ctx.rotate(i * TAU / 12); ctx.translate(0, -rad * 0.89); ctx.globalAlpha = 0.55 * S.conc; runa(i + 3, Math.max(2.5, rad * 0.03)); ctx.restore(); }
      ctx.restore();
      ctx.rotate(-t * 0.25); ctx.setLineDash([4, 9]); ctx.globalAlpha = 0.4 * S.conc; ctx.lineWidth = 1; circ(rad * 0.76); ctx.setLineDash([]);
      ctx.restore();
    }

    // --- Mago: estante, prateleira de frascos (um por espaço) e grimório na mesa ---
    function geoBiblio() {
      var lat = W < 700 ? W * 0.13 : Math.min(W * 0.19, 250), mesa = H * 0.8;
      var rw = Math.min(W - lat * 2 - 40, 480), bw = Math.min(Math.max(W * 0.16, 80), 130);
      return { lat: lat, mesa: mesa, rw: rw, rx: (W - rw) / 2, rh: Math.min(74, (mesa - H * 0.3) / 5), ry: H * 0.08, bx: W / 2, by: mesa + (H - mesa) * 0.45, bw: bw, bh: bw * 0.62 };
    }
    function cenaBiblio() {
      return cenario('biblio', function (g, bg) {
        var r = semente(41), G = geoBiblio(), i, k, x, y;
        var pedra = dark ? mistura(bg, '#a89a88', 0.08) : mistura(bg, '#5a4a3a', 0.07);
        var junta = dark ? mistura(bg, '#000000', 0.4) : mistura(bg, '#4a3a2a', 0.16);
        var cores = dark ? ['#5a2a2a', '#2a3a5a', '#3a4a2a', '#5a4a2a', '#3a2a4a', '#4a3a30'] : ['#9a4a3a', '#4a6a9a', '#6a8a4a', '#b08a4a', '#7a5a9a', '#8a6a50'];
        paredeBlocos(g, r, G.mesa, 40, pedra, junta);
        // estantes de livros nas laterais
        [0, W - G.lat].forEach(function (ex) {
          g.fillStyle = S.madEsc; g.fillRect(ex, 0, G.lat, G.mesa);
          var nPr = Math.max(4, Math.round(G.mesa / 95)), ph = G.mesa / nPr;
          for (k = 0; k < nPr; k++) {
            var base = (k + 1) * ph - 8; x = ex + 8;
            while (x < ex + G.lat - 16) {
              var lw = 7 + r() * 11, lh = ph * (0.55 + r() * 0.3);
              g.fillStyle = cores[Math.floor(r() * cores.length)];
              if (r() < 0.1 && x + lh < ex + G.lat - 10) { g.fillRect(x, base - lw, lh, lw); x += lh + 2; continue; } // livro deitado
              g.fillRect(x, base - lh, lw, lh);
              g.globalAlpha = 0.35; g.fillStyle = '#000000'; g.fillRect(x + lw - 2, base - lh, 2, lh);
              g.globalAlpha = dark ? 0.25 : 0.5; g.fillStyle = dark ? hotCor : '#ffffff'; g.fillRect(x + 1, base - lh * 0.82, lw - 3, 1.5); g.fillRect(x + 1, base - lh * 0.25, lw - 3, 1.5);
              g.globalAlpha = 1;
              x += lw + 1;
            }
            g.fillStyle = S.mad; g.fillRect(ex, base, G.lat, 8);
          }
          g.fillStyle = S.mad; g.fillRect(ex === 0 ? G.lat - 8 : ex, 0, 8, G.mesa);
        });
        // mesa de madeira
        var gm = g.createLinearGradient(0, G.mesa, 0, H); gm.addColorStop(0, S.mad); gm.addColorStop(1, S.madEsc);
        g.fillStyle = gm; g.fillRect(0, G.mesa, W, H - G.mesa);
        g.fillStyle = mistura(S.mad, '#ffffff', dark ? 0.08 : 0.2); g.fillRect(0, G.mesa, W, 4);
        g.strokeStyle = S.madEsc; g.lineWidth = 1; g.globalAlpha = 0.5;
        for (i = 0; i < 6; i++) { y = G.mesa + 12 + r() * (H - G.mesa - 14); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * 0.3, y + r() * 6 - 3, W * 0.6, y + r() * 6 - 3, W, y + r() * 4 - 2); g.stroke(); }
        g.globalAlpha = 1;
        var gv = g.createRadialGradient(W / 2, H * 0.6, Math.min(W, H) * 0.25, W / 2, H * 0.55, Math.max(W, H) * 0.8);
        gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(1, dark ? 'rgba(0,0,0,0.55)' : 'rgba(50,35,20,0.16)');
        g.fillStyle = gv; g.fillRect(0, 0, W, H);
      });
    }
    // frasco de vidro: cheio e brilhando se o espaço está livre, vazio se foi gasto
    function frasco(x, yb, vr, o, t) {
      var cy0 = yb - vr, a = o.ex, nw = vr * 0.36, ny = cy0 - vr * 1.55;
      if (o.ac > 0.05) glow(luz, x, cy0, vr * 3.2, (dark ? 0.3 : 0.2) * o.ac * a);
      if (o.ac > 0.01) {
        ctx.save(); ctx.beginPath(); ctx.arc(x, cy0, vr - 0.5, 0, TAU); ctx.clip();
        var nl = cy0 + vr - vr * 1.7 * o.ac, on = Math.sin(t * 1.2 + o.p1);
        ctx.globalAlpha = (dark ? 0.85 : 0.75) * a; ctx.fillStyle = luz;
        ctx.beginPath(); ctx.moveTo(x - vr, cy0 + vr); ctx.lineTo(x - vr, nl + on * 1.2); ctx.quadraticCurveTo(x, nl - on * 1.5, x + vr, nl - on * 1.2); ctx.lineTo(x + vr, cy0 + vr); ctx.closePath(); ctx.fill();
        var by = cy0 + vr * 0.6 - ((t * 0.35 + o.p2) % 1) * vr * 1.5 * o.ac; // bolha subindo
        ctx.globalAlpha = 0.6 * o.ac * a; ctx.fillStyle = dark ? hotCor : '#ffffff'; dot(x + Math.sin(t + o.p1) * vr * 0.3, by, Math.max(1, vr * 0.1));
        ctx.restore();
      }
      ctx.globalAlpha = (dark ? 0.6 : 0.65) * a; ctx.strokeStyle = tinta; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x + nw, ny); ctx.lineTo(x + nw, cy0 - vr * 0.93); ctx.arc(x, cy0, vr, -Math.PI / 2 + 0.37, -Math.PI / 2 - 0.37 + TAU); ctx.lineTo(x - nw, ny); ctx.stroke();
      ctx.globalAlpha = a; ctx.fillStyle = dark ? '#5a3e26' : '#9a7048'; ctx.fillRect(x - nw * 1.15, ny - vr * 0.42, nw * 2.3, vr * 0.48);
      ctx.globalAlpha = 0.3 * a; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, cy0, vr * 0.7, Math.PI * 1.1, Math.PI * 1.35); ctx.stroke();
    }
    function pagina(G, sd, abre, texto) {
      // sd: -1 esquerda, 1 direita; abre 1 = deitada aberta, 0 = em pé (meio da virada)
      var bx = G.bx, by = G.by, bw = G.bw, bh = G.bh, ex = bx + sd * bw * abre, lev = (1 - abre) * bh * 0.7, mx = bx + sd * bw * 0.5 * abre;
      ctx.globalAlpha = 1; ctx.fillStyle = S.papel;
      ctx.beginPath(); ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(mx, by + 3 - lev * 0.5, ex, by - bh * 0.05 - lev);
      ctx.lineTo(ex, by - bh * 0.88 - lev);
      ctx.quadraticCurveTo(mx, by - bh * 0.82 - lev * 0.5, bx, by - bh * 0.78);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.18; ctx.fillStyle = '#000000'; ctx.fillRect(bx - (sd < 0 ? 6 : 0), by - bh * 0.78, 6, bh * 0.78);
      if (texto && abre > 0.6) {
        ctx.globalAlpha = 0.35 * abre; ctx.strokeStyle = '#5a4a3a'; ctx.lineWidth = 1;
        for (var i = 0; i < 6; i++) {
          var yy = by - bh * (0.7 - i * 0.1), x0 = bx + sd * bw * 0.14, x1 = bx + sd * bw * (i === 5 ? 0.55 : 0.86);
          ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
        }
      }
    }
    function grimorio(G, dt, t) {
      var bx = G.bx, by = G.by, bw = G.bw, bh = G.bh;
      glowE('#ffb04a', bx, by - bh * 0.4, bw * 1.8, bh * 1.4, dark ? 0.12 : 0.08);
      ctx.globalAlpha = 1; ctx.fillStyle = S.capa;
      ctx.beginPath(); ctx.moveTo(bx, by + 5); ctx.lineTo(bx - bw - 6, by - bh * 0.04); ctx.lineTo(bx - bw - 3, by - bh * 0.93); ctx.lineTo(bx, by - bh * 0.8); ctx.lineTo(bx + bw + 3, by - bh * 0.93); ctx.lineTo(bx + bw + 6, by - bh * 0.04); ctx.closePath(); ctx.fill();
      pagina(G, -1, 1, true); pagina(G, 1, 1, true);
      // um sigilo desenhado na página da esquerda
      ctx.save(); ctx.translate(bx - bw * 0.5, by - bh * 0.42); ctx.scale(1, 0.55); ctx.strokeStyle = tinta; ctx.globalAlpha = 0.45; ctx.lineWidth = 1; circ(bh * 0.28); estrela(5, 2, bh * 0.26); ctx.restore();
      // de vez em quando uma página vira, devagar
      S.virar -= dt;
      if (S.virar <= 0 && !S.pag) { S.pag = { p: 0 }; S.virar = rnd(9, 15); }
      if (S.pag) {
        S.pag.p += dt / 1.8;
        var p = suave(S.pag.p);
        if (S.pag.p >= 1) S.pag = null;
        else pagina(G, p < 0.5 ? 1 : -1, Math.abs(Math.cos(Math.PI * p)), false);
      }
    }

    // --- Feiticeiro: céu noturno com fendas de energia; cada círculo é uma constelação ---
    var CONST = [[0.18, 0.2], [0.5, 0.13], [0.82, 0.22], [0.3, 0.46], [0.7, 0.44]];
    function cenaCeu() {
      return cenario('ceu', function (g, bg) {
        var r = semente(53), i, x, y;
        var topo = dark ? mistura(bg, '#000000', 0.35) : mistura(bg, '#3a3050', 0.08);
        var hor = dark ? mistura(bg, emberCor, 0.14) : mistura(bg, emberCor, 0.16);
        var gc = g.createLinearGradient(0, 0, 0, H); gc.addColorStop(0, topo); gc.addColorStop(0.75, hor); gc.addColorStop(1, hor);
        g.fillStyle = gc; g.fillRect(0, 0, W, H);
        g.fillStyle = dark ? '#ffffff' : mistura(bg, '#2a2440', 0.5);
        for (i = 0; i < Math.round(W * H / 5000); i++) { g.globalAlpha = 0.12 + r() * 0.4; g.beginPath(); g.arc(r() * W, r() * H * 0.8, 0.4 + r() * 0.9, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        // montanhas em duas camadas
        [[0.8, 0.5, 0.25], [0.88, 0.75, 0.45]].forEach(function (cm, j) {
          g.fillStyle = dark ? mistura(bg, '#000000', cm[2] + 0.2) : mistura(bg, '#2a2440', 0.12 + j * 0.1);
          g.beginPath(); g.moveTo(0, H);
          for (x = 0; x <= W + 40; x += 40) { y = H * cm[0] - Math.abs(Math.sin(x * 0.004 + j * 2)) * H * 0.12 * cm[1] - r() * 14; g.lineTo(x, y); }
          g.lineTo(W, H); g.closePath(); g.fill();
        });
      });
    }
    function raioFenda(r, x, y, a, L, n) {
      var pts = [[x, y]];
      for (var i = 0; i < n; i++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n; pts.push([x, y]); }
      return pts;
    }
    function novaFenda(r) {
      var L = Math.min(W, H) * (0.22 + r() * 0.14), a = Math.PI * (0.25 + r() * 0.5);
      var tronco = raioFenda(r, W * (0.1 + r() * 0.8), H * (0.04 + r() * 0.36), a, L, 16), galhos = [];
      for (var g = 0; g < 2; g++) { var b = tronco[4 + Math.floor(r() * 9)]; galhos.push(raioFenda(r, b[0], b[1], a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5), L * 0.35, 6)); }
      return { linhas: [tronco].concat(galhos), f: r() * 6.28 };
    }

    INICIO.aba2 = function () {
      var r = semente(61), i;
      S.orbes = {}; S.sigilos = []; S.fitas = []; S.conc = est && est.concentracao ? 1 : 0; S.acum = 0.6; S.poeira = []; S.virar = rnd(3, 6); S.pag = null;
      var bg = corFundo();
      S.mad = dark ? mistura(bg, '#6a4a2c', 0.35) : mistura(bg, '#8a6040', 0.4); S.madEsc = mistura(S.mad, '#000000', 0.35);
      S.papel = dark ? mistura('#d8ccae', bg, 0.45) : '#f4ead2'; S.capa = dark ? mistura('#5a2a22', bg, 0.3) : '#7a3a2a';
      S.cera = dark ? mistura('#d9cfb8', bg, 0.4) : '#e9dfc6'; S.fumaca = [];
      S.fendas = []; for (i = 0; i < Math.max(1, Math.round(2 * dens())); i++) S.fendas.push(novaFenda(r));
      S.estrelas = CONST.map(function (c0, c) {
        var rr = semente(100 + c), cr = Math.min(W, H) * 0.12;
        return [0, 1, 2, 3].map(function (k) { var a = k * 1.7 + rr() * 1.2, d = cr * (0.35 + rr() * 0.65); return [Math.cos(a) * d, Math.sin(a) * d * 0.8]; });
      });
      var n = Math.round(Math.min(50, W * H / 22000) * dens());
      for (i = 0; i < n; i++) S.poeira.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(0.6, 1.6), vy: rnd(4, 10), fase: rnd(0, 6.28), z: rnd(0.4, 1) });
    };
    QUADRO.aba2 = function (dt, t) {
      var mago = !est || est.conj !== 'car', esp = atualizarEspacos(dt), i;
      S.conc += ((est && est.concentracao ? 1 : 0) - S.conc) * Math.min(1, dt * 1.2);
      if (mago) {
        var G = geoBiblio();
        pintaCenario(cenaBiblio());
        // prateleira de frascos: uma tábua por círculo que o nível já tem
        var linhas = []; for (var c = 0; c < 5; c++) if (esp[c]) linhas.push(c);
        ctx.font = '600 ' + Math.round(Math.max(11, G.rh * 0.2)) + 'px Georgia, serif'; ctx.textAlign = 'right';
        linhas.forEach(function (c, li) {
          var yb = G.ry + (li + 1) * G.rh, vr = Math.min(G.rh * 0.27, 18) * (0.85 + c * 0.06);
          ctx.globalAlpha = 1; ctx.fillStyle = S.mad; ctx.fillRect(G.rx, yb, G.rw, 6);
          ctx.fillStyle = S.madEsc; ctx.fillRect(G.rx, yb + 6, G.rw, 2);
          [G.rx + 14, G.rx + G.rw - 14].forEach(function (sx) { ctx.beginPath(); ctx.moveTo(sx - 6, yb + 8); ctx.lineTo(sx + 6, yb + 8); ctx.lineTo(sx, yb + 18); ctx.closePath(); ctx.fill(); });
          ctx.globalAlpha = 0.55; ctx.fillStyle = tinta; ctx.fillText(ROMANOS[c], G.rx - 8, yb + 2);
          for (var k = 0; k < esp[c]; k++) { var o = orbe(c, k); if (o) frasco(G.rx + G.rw * (k + 1) / (esp[c] + 1), yb, vr, o, t); }
        });
        ctx.textAlign = 'start';
        // poeira dourada na luz da vela
        ctx.fillStyle = tinta;
        S.poeira.forEach(function (p) {
          p.y -= p.vy * 0.5 * dt; p.x += Math.sin(t * 0.5 + p.fase) * 4 * dt;
          if (p.y < -5) { p.y = H + 5; p.x = rnd(0, W); }
          ctx.globalAlpha = 0.25 * p.z; dot(p.x, p.y, p.r);
        });
        grimorio(G, dt, t);
        vela(G.bx + G.bw * 1.6, G.mesa + (H - G.mesa) * 0.4, G.bw * 0.4, Math.max(5, G.bw * 0.09), 1, t, 1.3);
        // runas que se traçam sozinhas saindo do grimório e sobem até sumir
        S.acum += dt / 3.2;
        if (S.acum >= 1) {
          S.acum = 0;
          if (S.sigilos.length < qtd(3)) {
            var lados = 3 + Math.floor(rnd(0, 5));
            S.sigilos.push({ x: G.bx + rnd(-G.bw, G.bw), y: G.by - G.bh - rnd(10, 40), r: rnd(14, 24), vida: 0, dur: rnd(6, 8), lados: lados, k: lados < 5 ? 1 : Math.floor((lados - 1) / 2), runa: Math.floor(rnd(0, 18)), rot: rnd(0, 6.28), vr: rnd(-0.08, 0.08) });
          }
        }
        S.sigilos = S.sigilos.filter(function (p) {
          p.vida += dt; if (p.vida > p.dur) return false;
          p.y -= 9 * dt;
          var pr = suave(p.vida / 2), fa = Math.min(1, (p.dur - p.vida) / 1.6);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot + p.vida * p.vr);
          glow(luz, 0, 0, p.r * 1.5, (dark ? 0.14 : 0.1) * pr * fa);
          ctx.strokeStyle = tinta; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.globalAlpha = (dark ? 0.55 : 0.5) * fa;
          ctx.beginPath(); ctx.arc(0, 0, p.r, -Math.PI / 2, -Math.PI / 2 + TAU * pr); ctx.stroke();
          var per = p.r * 0.8 * p.lados * 2;
          ctx.setLineDash([per * pr, per]); estrela(p.lados, p.k, p.r * 0.8); ctx.setLineDash([]);
          ctx.globalAlpha *= pr; ctx.lineWidth = 1.4; runa(p.runa, p.r * 0.09);
          ctx.restore();
          return true;
        });
        anelConc(G.bx, G.by - G.bh * 0.45, G.bw * 1.5, 0.32, t);
        fumaca(dt, t);
        return;
      }

      // Feiticeiro
      pintaCenario(cenaCeu());
      // fendas de energia: brilham e apagam devagar
      S.fendas.forEach(function (fd) {
        var pul = 0.65 + 0.35 * Math.sin(t * 0.35 + fd.f);
        fd.linhas[0].forEach(function (p, j) { if (j % 2 === 0) glow(luz, p[0], p[1], 42, (dark ? 0.16 : 0.12) * pul); });
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        fd.linhas.forEach(function (pts, li) {
          [[li ? 2.5 : 4.5, luz, 0.35], [li ? 0.8 : 1.3, dark ? hotCor : '#ffffff', 0.75]].forEach(function (cfg) {
            ctx.strokeStyle = cfg[1]; ctx.lineWidth = cfg[0]; ctx.globalAlpha = cfg[2] * pul * (li ? 0.7 : 1);
            ctx.beginPath(); pts.forEach(function (p, j) { if (!j) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }); ctx.stroke();
          });
        });
      });
      // a magia vem do sangue: correntes sobem das montanhas em faixas de pincel
      S.acum += dt * 0.8 * dens();
      while (S.acum >= 1) {
        S.acum--;
        var len = rnd(H * 0.3, H * 0.6), x0 = rnd(0, W), amp = rnd(20, 60), ph = rnd(0, 6.28), voltas = rnd(0.8, 1.6), pts = [];
        for (var q = 0; q <= 50; q++) { var uq = q / 50; pts.push([x0 + Math.sin(uq * Math.PI * 2 * voltas + ph) * amp * (0.4 + uq), H + 10 - uq * len]); }
        S.fitas.push({ pts: pts, vida: 0, dur: rnd(3.5, 5), larg: rnd(2, 4) });
      }
      S.fitas = S.fitas.filter(function (f) {
        f.vida += dt; if (f.vida >= f.dur) return false;
        f.pts.forEach(function (p) { p[1] -= 10 * dt; });
        var tt = f.vida / f.dur, cab = Math.min(1, tt * 1.6), rab = Math.max(0, tt * 1.6 - 0.6), N = f.pts.length - 1;
        var a0 = Math.floor(rab * N), a1 = Math.ceil(cab * N);
        fita(f.pts, a0, a1, f.larg, luz, dark ? 0.38 : 0.34);
        if (cab < 1) { var hp = f.pts[a1]; glow(luz, hp[0], hp[1], 10, 0.4); }
        return true;
      });
      ctx.fillStyle = luz;
      S.poeira.forEach(function (p) {
        p.y -= p.vy * dt; p.x += Math.sin(t * 0.5 + p.fase) * 4 * dt;
        if (p.y < -5) { p.y = H + 5; p.x = rnd(0, W); }
        ctx.globalAlpha = 0.35 * p.z; dot(p.x, p.y, p.r);
      });
      // constelações: uma por círculo de magia; estrela acesa = espaço livre
      ctx.font = '600 12px Georgia, serif'; ctx.textAlign = 'center';
      for (var cc = 0; cc < 5; cc++) {
        if (!esp[cc]) continue;
        var ccx = CONST[cc][0] * W, ccy = CONST[cc][1] * H, rot = t * 0.01 + cc, co = Math.cos(rot), si = Math.sin(rot), pos = [];
        for (var kk = 0; kk < esp[cc]; kk++) { var e0 = S.estrelas[cc][kk]; pos.push([ccx + e0[0] * co - e0[1] * si, ccy + e0[0] * si + e0[1] * co]); }
        ctx.strokeStyle = luz; ctx.lineWidth = 1;
        for (kk = 1; kk < pos.length; kk++) {
          var oa = orbe(cc, kk - 1), ob = orbe(cc, kk), la = oa && ob ? Math.min(oa.ac, ob.ac) : 0;
          ctx.globalAlpha = 0.12 + 0.25 * la; ctx.beginPath(); ctx.moveTo(pos[kk - 1][0], pos[kk - 1][1]); ctx.lineTo(pos[kk][0], pos[kk][1]); ctx.stroke();
        }
        pos.forEach(function (p, k) {
          var o = orbe(cc, k); if (!o) return;
          var rr = 2.4 + cc * 0.4, br = o.ac * o.ex;
          glow(luz, p[0], p[1], 26 + cc * 4, (dark ? 0.55 : 0.4) * br);
          ctx.globalAlpha = 0.85 * br; ctx.strokeStyle = dark ? hotCor : emberCor; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(p[0] - rr * 3.5, p[1]); ctx.lineTo(p[0] + rr * 3.5, p[1]); ctx.moveTo(p[0], p[1] - rr * 3.5); ctx.lineTo(p[0], p[1] + rr * 3.5); ctx.stroke();
          ctx.fillStyle = dark ? hotCor : emberCor; dot(p[0], p[1], rr * (0.5 + 0.5 * br));
          if (br < 0.5) { ctx.globalAlpha = 0.35 * o.ex; ctx.strokeStyle = tinta; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.arc(p[0], p[1], rr * 2.5, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        });
        ctx.globalAlpha = 0.45; ctx.fillStyle = tinta; ctx.fillText(ROMANOS[cc], ccx, ccy + Math.min(W, H) * 0.15);
      }
      ctx.textAlign = 'start';
      anelConc(W / 2, H * 0.32, Math.min(W, H) * 0.18, 1, t);
    };

    // ===== Mortos-vivos =====
    function svgMao(escuro) {
      var osso = escuro ? '#e6e2cf' : '#efe9d6', borda = escuro ? '#7d7862' : '#6d6650', d = '';
      // [x0,y0,x1,y1] de cada osso; a mão aponta para cima e o antebraço some para baixo
      var ossos = [[-7, 50, -5, 20], [7, 50, 5, 20]];
      var dedos = [[-13, 12, -17, -6, -21, -20, -24, -30, -26, -38], [-6, 10, -7, -10, -8, -26, -8, -37, -8, -46], [1, 10, 2, -11, 3, -28, 3, -39, 3, -48], [8, 10, 10, -9, 13, -25, 14, -35, 15, -43]];
      dedos.forEach(function (f) { for (var k = 0; k < 8; k += 2) ossos.push([f[k], f[k + 1], f[k + 2], f[k + 3]]); });
      ossos.push([-12, 16, -22, 6], [-22, 6, -32, -2], [-32, -2, -38, -10]); // polegar
      ossos.forEach(function (o) { d += '<path d="M' + o[0] + ',' + o[1] + ' L' + o[2] + ',' + o[3] + '" stroke="' + borda + '" stroke-width="7.5" stroke-linecap="round"/>'; });
      ossos.forEach(function (o) { d += '<path d="M' + o[0] + ',' + o[1] + ' L' + o[2] + ',' + o[3] + '" stroke="' + osso + '" stroke-width="5" stroke-linecap="round"/>'; });
      // juntas e carpo
      ossos.forEach(function (o) { d += '<circle cx="' + o[2] + '" cy="' + o[3] + '" r="3.3" fill="' + osso + '" stroke="' + borda + '" stroke-width="1"/>'; });
      [[-6, 17], [0, 15], [6, 17], [-3, 21], [3, 21]].forEach(function (c) { d += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="4" fill="' + osso + '" stroke="' + borda + '" stroke-width="1"/>'; });
      return d;
    }
    // Lápides em SVG (viewBox -50..50, base em y=46): arredondada, cruz celta, obelisco, quebrada e gótica
    function svgLapide(tipo, escuro) {
      var c1 = escuro ? '#6c7266' : '#d9dbd2', c2 = escuro ? '#363a32' : '#9ea294', bd = escuro ? '#1d201a' : '#767a6d';
      var musgo = escuro ? '#4e6a3a' : '#7f9a5e', ent = escuro ? '#1a1d17' : '#73786b';
      var d = '<defs><linearGradient id="p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset=".55" stop-color="' + mistura(c1, c2, 0.5) + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>';
      var forma = ['M-26,46 L-26,-14 Q-26,-44 0,-44 Q26,-44 26,-14 L26,46Z',
        'M-6,46 L-6,-6 L-24,-6 L-24,-18 L-6,-18 L-6,-42 L6,-42 L6,-18 L24,-18 L24,-6 L6,-6 L6,46Z',
        'M-10,32 L-7,-32 L0,-46 L7,-32 L10,32Z',
        'M-24,46 L-24,-18 L-9,-25 L-3,-14 L5,-30 L13,-21 L24,-27 L24,46Z',
        'M-24,46 L-24,-8 Q-24,-30 0,-46 Q24,-30 24,-8 L24,46Z'][tipo];
      var ef = 'fill="url(#p)" stroke="' + bd + '" stroke-width="1.6" stroke-linejoin="round"';
      if (tipo === 1) d += '<path d="M-16,46 L-14,36 L14,36 L16,46Z" ' + ef + '/>';
      if (tipo === 2) d += '<path d="M-19,46 L-17,32 L17,32 L19,46Z" ' + ef + '/>';
      if (tipo === 3) d += '<path d="M28,46 L31,35 L45,39 L43,46Z" ' + ef + '/>';
      d += '<path d="' + forma + '" ' + ef + '/>';
      if (tipo === 1) d += '<circle cx="0" cy="-12" r="13" fill="none" stroke="' + bd + '" stroke-width="7"/><circle cx="0" cy="-12" r="13" fill="none" stroke="url(#p)" stroke-width="4.4"/>';
      // gravação de cada modelo
      var g = 'fill="none" stroke="' + ent + '" stroke-width="1.6" stroke-linecap="round"';
      if (tipo === 0) d += '<path d="M0,-32 L0,-10 M-8,-24 L8,-24" ' + g + ' stroke-width="2.4"/><path d="M-14,2 L14,2 M-12,10 L12,10 M-9,18 L9,18" ' + g + '/>';
      if (tipo === 2) d += '<path d="M-3,-14 L3,-14 M0,-20 L0,4" ' + g + '/><path d="M-12,39 L12,39" ' + g + '/>';
      if (tipo === 3) d += '<path d="M-14,0 L14,0 M-12,8 L10,8 M-9,16 L6,16" ' + g + '/>';
      if (tipo === 4) d += '<circle cx="0" cy="-14" r="8" ' + g + '/><circle cx="-3" cy="-15" r="1.8" fill="' + ent + '"/><circle cx="3" cy="-15" r="1.8" fill="' + ent + '"/><path d="M-4,-6 L-4,-3 M0,-6 L0,-3 M4,-6 L4,-3 M-12,8 L12,8 M-9,16 L9,16" ' + g + '/>';
      // rachaduras, luz na quina e pintas da pedra
      if (tipo !== 2) d += '<path d="M15,-28 L10,-18 L14,-11 L8,0" fill="none" stroke="' + bd + '" stroke-width="1.2" stroke-opacity=".8"/>';
      d += '<path d="' + ['M-22,-14 Q-22,-38 0,-40', 'M-3,-40 L-3,-20', 'M-5,-30 L-7,26', 'M-21,-17 L-9,-22', 'M-21,-8 Q-20,-27 0,-41'][tipo] + '" fill="none" stroke="#fff" stroke-opacity="' + (escuro ? '.18' : '.5') + '" stroke-width="2.2" stroke-linecap="round"/>';
      var r = semente(31 + tipo);
      for (var k = 0; k < 9; k++) d += '<circle cx="' + (r() * 36 - 18).toFixed(1) + '" cy="' + (r() * 70 - 28).toFixed(1) + '" r="' + (0.6 + r() * 0.9).toFixed(1) + '" fill="' + bd + '" opacity=".35"/>';
      // musgo subindo da base e grama na frente
      for (k = 0; k < 5; k++) d += '<ellipse cx="' + (r() * 40 - 20).toFixed(1) + '" cy="' + (38 + r() * 8).toFixed(1) + '" rx="' + (4 + r() * 6).toFixed(1) + '" ry="' + (2 + r() * 3).toFixed(1) + '" fill="' + musgo + '" opacity=".75"/>';
      var grama = '';
      for (k = -32; k <= 32; k += 3) grama += 'M' + k + ',47 L' + (k + r() * 4 - 2).toFixed(1) + ',' + (40 - r() * 6).toFixed(1) + ' ';
      d += '<path d="' + grama + '" fill="none" stroke="' + musgo + '" stroke-width="1.4" stroke-linecap="round"/>';
      return d;
    }
    // Mão cadavérica saindo da parede (o lado da tela): antebraço podre, osso à mostra e dedos que tateiam
    function maoCadaver(m, t) {
      var L = 15 + 85 * suave(m.ext), esc = Math.min(1.5, 0.9 + W / 2400), i;
      var pele = dark ? '#8e9a7a' : '#a3ae8f', borda = dark ? '#2f3529' : '#4b5440', podre = dark ? '#56623f' : '#76825f', unha = '#2b2a24';
      ctx.save(); ctx.translate(m.lado < 0 ? 0 : W, m.y); ctx.scale(m.lado < 0 ? esc : -esc, esc); ctx.rotate(m.ang + Math.sin(t * 0.5 + m.fase) * 0.06);
      ctx.globalAlpha = dark ? 0.88 : 0.85; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // antebraço: grosso no cotovelo, fino no pulso
      ctx.beginPath(); ctx.moveTo(-10, -13); ctx.quadraticCurveTo(L * 0.5, -12.5, L + 2, -8); ctx.lineTo(L + 2, 8); ctx.quadraticCurveTo(L * 0.5, 12, -10, 13); ctx.closePath();
      ctx.fillStyle = pele; ctx.fill(); ctx.strokeStyle = borda; ctx.lineWidth = 2; ctx.stroke();
      ctx.globalAlpha *= 0.35; ctx.strokeStyle = borda; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L * 0.3, -6); ctx.quadraticCurveTo(L * 0.6, -3, L - 4, -4); ctx.stroke(); ctx.globalAlpha /= 0.35;
      ctx.fillStyle = podre;
      m.manchas.forEach(function (s) { var x = s[0] * L; if (x > 14 && x < L - 8) { ctx.beginPath(); ctx.ellipse(x, s[1], s[2], s[2] * 0.6, 0, 0, TAU); ctx.fill(); } });
      if (L > 55) { ctx.strokeStyle = dark ? '#e6e0c8' : '#f4eed8'; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(L * 0.5, 4); ctx.lineTo(L * 0.78, 5); ctx.stroke(); }
      // trapos da manga na boca do buraco
      ctx.fillStyle = dark ? '#2a2620' : '#5a5040';
      ctx.beginPath(); ctx.moveTo(-4, -15); ctx.lineTo(30, -12); ctx.lineTo(21, -5); ctx.lineTo(34, 1); ctx.lineTo(20, 6); ctx.lineTo(28, 15); ctx.lineTo(-4, 15); ctx.closePath(); ctx.fill();
      // mão
      ctx.translate(L, 0); ctx.rotate(Math.sin(t * 0.7 + m.fase) * 0.22);
      ctx.fillStyle = pele; ctx.strokeStyle = borda; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(12, 0, 15, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = podre; ctx.beginPath(); ctx.ellipse(8, 3, 4, 2.5, 0.3, 0, TAU); ctx.fill();
      var dedos = [[24, -8, -0.28, [11, 8, 6]], [26, -2.5, -0.09, [13, 9, 7]], [26, 3, 0.1, [12, 9, 6]], [23, 8.5, 0.3, [9, 7, 5]], [6, -10, -1.0, [9, 8]]];
      dedos.forEach(function (f, j) {
        var x = f[0], y = f[1], ang = f[2], pts = [[x, y]], polegar = j === 4;
        f[3].forEach(function (seg, s) {
          ang += (polegar ? 0.25 : 0.62) * m.aperto + 0.04 + Math.sin(t * 0.9 + m.fase + j) * 0.05 * (s + 1);
          x += Math.cos(ang) * seg; y += Math.sin(ang) * seg; pts.push([x, y]);
        });
        [[borda, 7.5], [pele, 5.4]].forEach(function (c) {
          ctx.strokeStyle = c[0]; ctx.lineWidth = c[1]; ctx.beginPath();
          pts.forEach(function (p, k) { if (!k) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }); ctx.stroke();
        });
        var tip = pts[pts.length - 1]; ctx.fillStyle = unha; dot(tip[0], tip[1], 1.9);
      });
      ctx.restore();
    }
    function buraco(m, a) {
      var esc = Math.min(1.5, 0.9 + W / 2400);
      ctx.save(); ctx.translate(m.lado < 0 ? 0 : W, m.y); ctx.scale(m.lado < 0 ? esc : -esc, esc); ctx.rotate(m.ang);
      ctx.globalAlpha = a * 0.9; ctx.fillStyle = dark ? '#050604' : mistura(accentCor, '#000000', 0.55);
      ctx.beginPath();
      m.borda.forEach(function (rr, k) { var an = -Math.PI / 2 + k * Math.PI / (m.borda.length - 1), x = Math.cos(an) * 26 * rr, y = Math.sin(an) * 34 * rr; if (!k) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = a * 0.6; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1.2;
      m.rachas.forEach(function (pts) { ctx.beginPath(); pts.forEach(function (p, k) { if (!k) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); }); ctx.stroke(); });
      ctx.restore();
    }
    function novoCadaver() {
      var rachas = [], borda = [], k;
      for (k = 0; k < 11; k++) borda.push(0.75 + Math.random() * 0.4);
      for (k = 0; k < 5; k++) {
        var an = -1.3 + k * 0.65 + rnd(-0.2, 0.2), d = rnd(28, 34), pts = [[Math.cos(an) * d * 0.75, Math.sin(an) * d]];
        for (var s = 0; s < 3; s++) { an += rnd(-0.5, 0.5); d += rnd(10, 18); pts.push([Math.cos(an) * d * 0.75, Math.sin(an) * d]); }
        rachas.push(pts);
      }
      return { lado: Math.random() < 0.5 ? -1 : 1, y: rnd(H * 0.2, H * 0.72), ang: rnd(-0.3, 0.3), fase: rnd(0, 6.28), vida: 0, dur: rnd(9, 12), ext: 0, aperto: 0.1,
        manchas: [[rnd(0.2, 0.9), rnd(-6, 6), rnd(2.5, 4.5)], [rnd(0.2, 0.9), rnd(-6, 6), rnd(2.5, 4.5)], [rnd(0.2, 0.9), rnd(-6, 6), rnd(2, 3.5)], [rnd(0.2, 0.9), rnd(-6, 6), rnd(2, 3.5)]], borda: borda, rachas: rachas };
    }
    function fantasma(x, y, r, tt, a, cor) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(tt * 0.7) * 0.06);
      glow(cor, 0, r * 0.6, r * 3, a * 0.35);
      var gr = ctx.createLinearGradient(0, -r, 0, r * 2.6);
      gr.addColorStop(0, rgba(cor, 1)); gr.addColorStop(0.6, rgba(cor, 0.55)); gr.addColorStop(1, rgba(cor, 0));
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.arc(0, 0, r, Math.PI, 0); ctx.lineTo(r * 0.92, r * 2.2);
      for (var k = 0; k <= 12; k++) { var xx = r * 0.92 - k * (r * 1.84 / 12); ctx.lineTo(xx, r * 2.2 + Math.sin(tt * 2 + k * 0.9) * r * 0.22); }
      ctx.closePath(); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fill();
      ctx.globalAlpha = Math.min(1, a * 1.6); ctx.fillStyle = dark ? '#0b0f08' : accentCor;
      ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.08, r * 0.14, r * 0.24, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.36, -r * 0.08, r * 0.14, r * 0.24, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, r * 0.5, r * 0.12, r * (0.18 + 0.05 * Math.sin(tt * 1.3)), 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // as mãos dos servos saem da terra entre duas lápides, não em cima delas
    function posMao(j) { var L = S.lapides, k = (j * 2) % (L.length - 1); return (L[k].x + L[k + 1].x) / 2 + (j >= L.length - 1 ? 18 : 0); }
    INICIO.mortos = function () {
      var r = semente(5), nl = Math.max(4, Math.round(W / 210)), i;
      S.lapides = [];
      for (i = 0; i < nl; i++) { var h = (85 + r() * 55) * Math.min(1, W / 700 + 0.3); S.lapides.push({ x: W * (i + 0.2 + r() * 0.6) / nl, h: h, tipo: i % 5, incl: (r() - 0.5) * 0.16 }); }
      // a linha da terra, com moitas de grama
      S.terra = [];
      for (i = 0; i <= Math.ceil(W / 6); i++) S.terra.push(10 + Math.sin(i * 0.21) * 3 + r() * 3);
      S.cadaveres = []; S.proxCad = S.novo ? 0 : rnd(3, 5); S.calica = [];
      S.nevoa = [];
      for (i = 0; i < qtd(14); i++) S.nevoa.push({ x: rnd(-100, W + 100), y: H - rnd(-20, H * 0.3), r: rnd(90, 170), vx: rnd(4, 12) });
      S.fatuos = [];
      var nf = Math.max(3, Math.round(W * H / 180000 * dens()));
      for (i = 0; i < nf; i++) S.fatuos.push({ cx: rnd(W * 0.05, W * 0.95), cy: rnd(H * 0.3, H * 0.88), ax: rnd(40, 120), ay: rnd(20, 60), f1: rnd(0.04, 0.09), f2: rnd(0.05, 0.12), p1: rnd(0, 6.28), p2: rnd(0, 6.28), rastro: [], acum: 0 });
      S.espiritos = []; S.prox = 1.5; S.maos = []; S.torroes = [];
      if (S.novo) S.espiritos.push({ x: W * 0.3, y: H * 0.55, vida: 5, dur: 11, r: 19, fase: 1 });
    };
    QUADRO.mortos = function (dt, t) {
      var corF = dark ? hotCor : emberCor, i;
      // espíritos saem das covas, sobem e se desfazem (atrás das lápides)
      S.prox -= dt;
      if (S.prox <= 0 && S.espiritos.length < 3) {
        S.prox = rnd(6, 10);
        var lp = S.lapides[Math.floor(rnd(0, S.lapides.length))];
        S.espiritos.push({ x: lp.x, y: H - lp.h * 0.6, vida: 0, dur: rnd(9, 13), r: rnd(15, 22), fase: rnd(0, 6.28) });
      }
      S.espiritos = S.espiritos.filter(function (p) {
        p.vida += dt; p.y -= 14 * dt;
        fantasma(p.x + Math.sin(t * 0.6 + p.fase) * 18, p.y, p.r, t + p.fase, Math.sin(Math.PI * clamp(p.vida / p.dur)) * (dark ? 0.34 : 0.3), corF);
        return p.vida < p.dur;
      });
      // lápides, assentadas na terra
      S.lapides.forEach(function (l) {
        var tam = l.h * 100 / 92;
        ctx.save(); ctx.translate(l.x, H + 6 - tam * 0.46); ctx.rotate(l.incl);
        ctx.globalAlpha = dark ? 0.78 : 0.72; pinta(sprite('lapide' + l.tipo + (dark ? 'E' : 'C'), svgLapide(l.tipo, dark), 160), tam);
        ctx.restore();
      });
      ctx.globalAlpha = dark ? 0.75 : 0.5; ctx.fillStyle = dark ? '#0b0e09' : mistura(accentCor, '#ffffff', 0.55);
      ctx.beginPath(); ctx.moveTo(0, H);
      S.terra.forEach(function (h, k) { ctx.lineTo(k * 6, H - h); });
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      // Servos Reanimados: uma mão de esqueleto saindo da terra para cada servo na ficha
      var ns = Math.min(6, ((est && est.servos) || []).length);
      while (S.maos.length < ns) S.maos.push({ k: S.novo ? 1 : 0, x: posMao(S.maos.length), fase: rnd(0, 6.28), h: rnd(70, 92), lado: Math.random() < 0.5 ? -1 : 1 });
      var bmp = sprite('mao' + (dark ? 'E' : 'C'), svgMao(dark), 160);
      S.maos.forEach(function (m, j) {
        var antes = m.k;
        m.k += ((j < ns ? 1 : 0) - m.k) * Math.min(1, dt * 0.55);
        if (Math.abs(m.k - antes) > dt * 0.04 && S.torroes.length < 60 && Math.random() < 0.5) S.torroes.push({ x: m.x + rnd(-14, 14), y: H - 3, vx: rnd(-30, 30), vy: -rnd(30, 70), r: rnd(1.2, 2.6) });
        ctx.save(); ctx.translate(m.x, H + m.h * 0.55 - suave(m.k) * m.h * 0.85);
        ctx.rotate(Math.sin(t * 0.5 + m.fase) * 0.1 * m.k + m.lado * 0.08); ctx.scale(m.lado, 1);
        ctx.globalAlpha = (dark ? 0.8 : 0.85) * Math.min(1, m.k * 1.5); pinta(bmp, m.h * 1.15);
        ctx.restore();
      });
      S.maos = S.maos.filter(function (m, j) { return j < ns || m.k > 0.02; });
      ctx.fillStyle = dark ? '#4a4232' : '#6b5a3f';
      S.torroes = S.torroes.filter(function (c) {
        c.vy += 180 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        ctx.globalAlpha = 0.75; dot(c.x, c.y, c.r);
        return c.y < H + 10;
      });
      // névoa rasteira passando na frente
      var corN = dark ? mistura(emberCor, '#c8d0c0', 0.5) : mistura(accentCor, '#ffffff', 0.3);
      S.nevoa.forEach(function (n) {
        n.x += n.vx * dt; if (n.x - n.r > W) n.x = -n.r;
        glowE(corN, n.x, n.y, n.r * 1.4, n.r * 0.6, dark ? 0.12 : 0.14);
      });
      // de tempos em tempos a parede racha e uma mão cadavérica sai dela, tateia e volta para dentro
      S.proxCad -= dt;
      if (S.proxCad <= 0 && S.cadaveres.length < 2) {
        S.proxCad = rnd(7, 13);
        var nc = novoCadaver();
        if (S.novo) { nc.vida = 3.5; nc.ext = 1; }
        S.cadaveres.push(nc);
      }
      S.cadaveres = S.cadaveres.filter(function (m) {
        m.vida += dt;
        var sai = 2.6, meio = m.vida > sai && m.vida < m.dur - sai;
        m.ext = clamp(m.vida < sai ? m.vida / sai : (m.dur - m.vida) / sai);
        m.aperto += ((meio ? 0.5 + 0.45 * Math.sin((m.vida - sai) * 1.0 + m.fase) : 0.1) - m.aperto) * Math.min(1, dt * 2);
        if (m.vida < sai && Math.random() < dt * 8) {
          var dentro = m.lado < 0 ? 1 : -1;
          S.calica.push({ x: (m.lado < 0 ? 4 : W - 4), y: m.y + rnd(-16, 16), vx: dentro * rnd(10, 45), vy: rnd(-30, 10), r: rnd(1, 2.6) });
        }
        var aB = Math.min(1, m.vida / 0.8) * (m.vida > m.dur ? 1 - (m.vida - m.dur) / 3 : 1);
        buraco(m, aB);
        if (m.vida < m.dur) maoCadaver(m, t);
        return m.vida < m.dur + 3;
      });
      ctx.fillStyle = dark ? '#3c4035' : '#8a8e80';
      S.calica = S.calica.filter(function (c) {
        c.vy += 200 * dt; c.x += c.vx * dt; c.y += c.vy * dt;
        ctx.globalAlpha = 0.8; ctx.fillRect(c.x - c.r, c.y - c.r, c.r * 2, c.r * 1.6);
        return c.y < H + 10;
      });
      // fogos-fátuos vagando, com rastro
      S.fatuos.forEach(function (f) {
        var x = f.cx + Math.sin(t * f.f1 * TAU + f.p1) * f.ax + Math.sin(t * 0.37 + f.p2) * 12, y = f.cy + Math.sin(t * f.f2 * TAU + f.p2) * f.ay;
        f.acum += dt; if (f.acum > 0.06 || !f.rastro.length) { f.acum = 0; f.rastro.unshift([x, y]); if (f.rastro.length > 14) f.rastro.pop(); }
        var br = 0.75 + 0.25 * Math.sin(t * 0.9 + f.p1);
        ctx.fillStyle = corF;
        f.rastro.forEach(function (p, j) { ctx.globalAlpha = (1 - j / 14) * 0.35 * br; dot(p[0], p[1], 2.2 * (1 - j / 14) + 0.4); });
        glow(corF, x, y, 22, (dark ? 0.5 : 0.4) * br); glow(corF, x, y, 8, 0.8 * br);
        ctx.globalAlpha = 0.9 * br; ctx.fillStyle = dark ? '#f2ffe0' : accentCor; dot(x, y, 2.2);
      });
    };

    // ===== Dragões =====
    var COR_DRAGAO = { Azul: '#2f6fd0', Branco: '#dfe8ee', Bronze: '#b0783a', Cobre: '#c26a3a', 'Latão': '#c9a23a', Negro: '#2b2a33', Ouro: '#e2b43a', Prata: '#b9c3cc', Verde: '#3e9a4a', Vermelho: '#c8342c', Ametista: '#9b59d0', Cristal: '#bfe3ee', Esmeralda: '#25a874', Safira: '#2a4fb8', 'Topázio': '#d8952a' };
    // [cor forte, cor clara] de cada tipo de dano
    var COR_ELEM = { Fogo: ['#f0701a', '#ffd27a'], Frio: ['#4fa3d8', '#e8f6ff'], 'Elétrico': ['#3d8ef0', '#e6f3ff'], 'Ácido': ['#6fae16', '#e2ff9e'], Veneno: ['#4f9a2a', '#b8e86a'], Energia: ['#8a4ce8', '#e3ccff'], Radiante: ['#d9a90f', '#fff6c8'], 'Psíquico': ['#d0409f', '#ffc8ee'], 'Trovão': ['#4e6ae0', '#d6e0ff'], 'Necrótico': ['#4a3a5e', '#b9a6d8'] };
    var ELEM_N = { Fogo: 46, Frio: 40, 'Elétrico': 18, 'Ácido': 14, Veneno: 12, Energia: 12, Radiante: 34, 'Psíquico': 16, 'Trovão': 22, 'Necrótico': 12 };
    function danoDragao() {
      var d = (est && est.dragao) || 'Vermelho', r = 'Fogo';
      if (typeof INV_DRAGOES !== 'undefined') INV_DRAGOES.forEach(function (x) { if (x[0] === d) r = x[1]; });
      return r;
    }
    function svgEscama(cor) {
      var cl = mistura(cor, '#ffffff', 0.45), es = mistura(cor, '#000000', 0.45);
      return '<defs><linearGradient id="e" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="' + cl + '"/><stop offset=".5" stop-color="' + cor + '"/><stop offset="1" stop-color="' + es + '"/></linearGradient></defs>'
        + '<path d="M0,46 C-22,34 -38,6 -36,-26 Q-18,-44 0,-44 Q18,-44 36,-26 C38,6 22,34 0,46Z" fill="url(#e)" stroke="' + es + '" stroke-width="2.5"/>'
        + '<path d="M0,-38 C2,-10 2,16 0,38" fill="none" stroke="' + es + '" stroke-opacity=".55" stroke-width="3"/>'
        + '<path d="M-26,-22 C-18,-34 -8,-38 4,-38" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M-30,-6 C-26,14 -16,28 -4,36" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="3"/>';
    }
    function novaEscama(qualquer) {
      var z = rnd(0.55, 1);
      return natural({ x: rnd(0, W), y: qualquer ? rnd(0, H) : -30, r: rnd(9, 15) * z, vy: rnd(16, 30) * z, rot: rnd(0, 6.28), vr: rnd(0.2, 0.9), giro: rnd(0, 6.28), vg: rnd(0.8, 2), z: z });
    }
    function novoElem(qualquer) {
      var z = rnd(0.5, 1), p = { x: rnd(0, W), y: rnd(0, H), z: z, fase: rnd(0, 6.28), vida: qualquer ? rnd(0, 5) : 0, dur: rnd(5, 9) };
      switch (S.dano) {
        case 'Fogo': if (!qualquer) p.y = H + 10; p.vy = -rnd(22, 48) * z; p.r = rnd(1, 2.6) * z; break;
        case 'Frio': if (!qualquer) p.y = -12; p.vy = rnd(12, 28) * z; p.r = rnd(3, 7) * z; p.rot = rnd(0, 6.28); p.vr = rnd(-0.4, 0.4); break;
        case 'Ácido': p.y = qualquer ? rnd(-H, H) : -20; p.vy = rnd(40, 70) * z; p.r = rnd(3, 5.5) * z; p.chao = rnd(H * 0.45, H * 0.98); break;
        case 'Veneno': case 'Necrótico': if (!qualquer) p.y = H + 80; p.vy = -rnd(6, 14); p.r = rnd(55, 110); p.dur = rnd(12, 18); p.vida = qualquer ? rnd(0, 10) : 0; break;
        case 'Energia': p.r = rnd(10, 24) * z; p.rot = rnd(0, 6.28); p.vr = rnd(-0.15, 0.15); p.vx = rnd(-6, 6); p.vy = rnd(-6, 6); break;
        case 'Psíquico': p.cx = p.x; p.cy = p.y; p.ra = rnd(20, 70); p.w = rnd(0.2, 0.5) * (Math.random() < 0.5 ? -1 : 1); p.r = rnd(1.2, 2.4); break;
        default: p.vx = rnd(-6, 6); p.vy = -rnd(3, 10); p.r = rnd(0.8, 2); // Elétrico, Radiante e Trovão: poeira de energia
      }
      return p;
    }
    // caminho de raio: deslocamento do ponto do meio, em níveis
    function raio(x0, y0, x1, y1, desv, niv) {
      var pts = [[x0, y0], [x1, y1]];
      for (var n = 0; n < niv; n++) {
        var novo = [pts[0]];
        for (var i = 1; i < pts.length; i++) {
          var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, o = rnd(-desv, desv);
          novo.push([(a[0] + b[0]) / 2 - dy / l * o, (a[1] + b[1]) / 2 + dx / l * o], b);
        }
        pts = novo; desv *= 0.55;
      }
      return pts;
    }
    function linhaAte(pts, m) { ctx.beginPath(); for (var i = 0; i < m; i++) { if (!i) ctx.moveTo(pts[i][0], pts[i][1]); else ctx.lineTo(pts[i][0], pts[i][1]); } ctx.stroke(); }
    function asa(g, f, esc) {
      var ex = 0.04, ey = -0.03 - 0.22 * f * esc, tx = -0.16 * esc, ty = -0.03 - 0.42 * f * esc, px0 = tx, py0 = ty;
      g.beginPath(); g.moveTo(0.07, -0.03); g.lineTo(ex, ey); g.lineTo(tx, ty);
      // borda de trás recortada entre os dedos da asa, voltando ao corpo
      for (var k = 1; k <= 4; k++) {
        var u = k / 4, px = tx + (-0.1 - tx) * u, py = ty + (-0.01 - ty) * u, mx = (px0 + px) / 2, my = (py0 + py) / 2;
        g.quadraticCurveTo(mx + (ex - mx) * 0.3, my + (ey - my) * 0.3, px, py); px0 = px; py0 = py;
      }
      g.closePath(); g.fill();
    }
    function silhuetaDragao(s, t, cor, alfa) {
      var g = camada(), sp = s.span, flap = Math.sin(t * 2.4 + s.fase);
      var y = s.y + Math.sin(t * 0.5 + s.fase) * sp * 0.05 - flap * sp * 0.015;
      g.save(); g.translate(s.x, y); g.scale(s.dir * sp, sp); g.rotate(-flap * 0.03); g.fillStyle = '#000';
      asa(g, flap * 0.85 + 0.2, 0.82);
      g.beginPath(); g.ellipse(0, 0, 0.17, 0.05, 0, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(0.12, -0.035); g.quadraticCurveTo(0.24, -0.075, 0.3, -0.075); g.lineTo(0.3, -0.04); g.quadraticCurveTo(0.22, -0.02, 0.13, 0.03); g.fill();
      g.beginPath(); g.moveTo(0.28, -0.09); g.lineTo(0.36, -0.077); g.lineTo(0.415, -0.058); g.lineTo(0.36, -0.045); g.lineTo(0.29, -0.035); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0.3, -0.085); g.lineTo(0.245, -0.118); g.lineTo(0.318, -0.079); g.fill();
      g.beginPath(); g.moveTo(0.06, 0.035); g.lineTo(0.035, 0.085); g.lineTo(0.0, 0.04); g.moveTo(-0.08, 0.035); g.lineTo(-0.105, 0.08); g.lineTo(-0.13, 0.03); g.fill();
      // cauda que afina e ondula, com a ponta em lança
      var cima = [], baixo = [];
      for (var i = 0; i <= 20; i++) {
        var u = i / 20, x = -0.14 - u * 0.46, yy = 0.01 + Math.sin(u * 3 + t * 1.2 + s.fase) * 0.035 * u, hw = 0.032 * (1 - u) + 0.003;
        cima.push([x, yy - hw]); baixo.push([x, yy + hw]);
      }
      g.beginPath(); g.moveTo(cima[0][0], cima[0][1]);
      cima.forEach(function (p) { g.lineTo(p[0], p[1]); });
      var ponta = cima[20], pb = baixo[20];
      g.lineTo(ponta[0] + 0.01, ponta[1] - 0.025); g.lineTo(ponta[0] - 0.05, (ponta[1] + pb[1]) / 2); g.lineTo(pb[0] + 0.01, pb[1] + 0.025);
      for (i = 20; i >= 0; i--) g.lineTo(baixo[i][0], baixo[i][1]);
      g.closePath(); g.fill();
      asa(g, flap, 1);
      g.restore();
      // pinta a silhueta inteira de uma vez, numa cor só, para as partes que se cruzam não ficarem mais escuras
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = cor; g.fillRect(0, 0, CAMADA.width, CAMADA.height); g.restore();
      ctx.globalAlpha = alfa; ctx.drawImage(CAMADA, 0, 0, W, H);
    }
    INICIO.dragoes = function () {
      S.dano = ''; S.cor = ''; S.escamas = []; S.elem = []; S.miudos = []; S.extra = []; S.acum = 0; S.espera = 1;
      S.sombra = null; S.prox = rnd(3, 6); S.raios = [];
      for (var i = 0; i < 4; i++) S.raios.push({ x: rnd(0.1, 0.9), w: rnd(60, 140), ph: rnd(0, 6.28) });
    };
    QUADRO.dragoes = function (dt, t) {
      var d = (est && est.dragao) || 'Vermelho', dano = danoDragao(), i;
      if (dano !== S.dano) {
        S.dano = dano; S.elem = []; S.miudos = []; S.extra = [];
        var n = Math.round((ELEM_N[dano] || 20) * Math.max(0.5, Math.min(1.3, W * H / (1280 * 800))) * dens());
        for (i = 0; i < n; i++) S.elem.push(novoElem(true));
        if (dano === 'Veneno' || dano === 'Necrótico') for (i = 0; i < qtd(30); i++) S.miudos.push(natural({ x: rnd(0, W), y: rnd(0, H), r: rnd(1, 2.4), vy: dano === 'Veneno' ? -rnd(4, 10) : rnd(10, 22), rot: rnd(0, 6.28), vr: rnd(0.3, 1.2), giro: rnd(0, 6.28), vg: rnd(0.8, 2), z: rnd(0.5, 1) }));
      }
      if (d !== S.cor) { S.cor = d; if (!S.escamas.length) for (i = 0; i < qtd(14); i++) S.escamas.push(novaEscama(true)); }
      var ce = COR_ELEM[dano] || COR_ELEM.Fogo, cA = dark ? ce[1] : ce[0], cB = ce[0];
      var resp = 0.85 + 0.15 * Math.sin(t * 0.4), gr;

      // fundo do elemento
      if (dano === 'Fogo' || dano === 'Ácido' || dano === 'Veneno') {
        gr = ctx.createLinearGradient(0, H, 0, H * 0.55); gr.addColorStop(0, rgba(cB, (dark ? 0.13 : 0.09) * resp)); gr.addColorStop(1, rgba(cB, 0));
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, H * 0.55, W, H * 0.45);
      } else if (dano === 'Frio') {
        gr = ctx.createLinearGradient(0, 0, 0, H * 0.3); gr.addColorStop(0, rgba(cB, (dark ? 0.1 : 0.08) * resp)); gr.addColorStop(1, rgba(cB, 0));
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H * 0.3);
      } else if (dano === 'Radiante') {
        S.raios.forEach(function (r) {
          ctx.save(); ctx.translate(r.x * W, -20); ctx.rotate(0.35 + Math.sin(t * 0.04 + r.ph) * 0.08);
          var g2 = ctx.createLinearGradient(0, 0, 0, H * 1.3); g2.addColorStop(0, rgba(cB, (dark ? 0.1 : 0.12) * resp)); g2.addColorStop(1, rgba(cB, 0));
          ctx.globalAlpha = 1; ctx.fillStyle = g2; ctx.fillRect(-r.w / 2, 0, r.w, H * 1.3); ctx.restore();
        });
      }

      // a sombra do dragão passa de tempos em tempos; cresce com o Sopro (6º, Grande) e o Tamanho Dracônico (11º, Enorme)
      if (!S.sombra) {
        S.prox -= dt;
        if (S.prox <= 0) {
          var dir = Math.random() < 0.5 ? 1 : -1, nv = nivel(), span = Math.min(W, H) * (nv >= 11 ? 0.62 : nv >= 6 ? 0.46 : 0.32);
          S.sombra = { dir: dir, span: span, x: dir > 0 ? -span * 0.6 : W + span * 0.6, y: H * rnd(0.18, 0.42), v: (W + span * 1.2) / rnd(16, 22), fase: rnd(0, 6.28) };
        }
      } else {
        var s = S.sombra;
        s.x += s.dir * s.v * dt;
        if ((s.dir > 0 && s.x > W + s.span * 0.6) || (s.dir < 0 && s.x < -s.span * 0.6)) { S.sombra = null; S.prox = rnd(22, 38); }
        else {
          var cd = COR_DRAGAO[d] || '#c8342c';
          silhuetaDragao(s, t, dark ? mistura(cd, '#ffffff', 0.35) : mistura(cd, '#000000', 0.45), dark ? 0.1 : 0.09);
        }
      }

      // partículas do elemento
      S.elem.forEach(function (p, k) {
        var a;
        switch (dano) {
          case 'Fogo':
            p.vida += dt; p.x += (Math.sin(t * 1.1 + p.fase) * 16 + 6) * dt * p.z; p.y += p.vy * dt;
            if (p.vida > p.dur || p.y < -20) { S.elem[k] = novoElem(false); return; }
            a = Math.sin(Math.PI * p.vida / p.dur) * (0.8 + 0.2 * Math.sin(t * 1.5 + p.fase));
            glow(cB, p.x, p.y, p.r * 7, a * 0.4); ctx.globalAlpha = a * 0.9; ctx.fillStyle = cA; dot(p.x, p.y, p.r);
            break;
          case 'Frio':
            p.y += p.vy * dt; p.x += Math.sin(t * 0.6 + p.fase) * 10 * dt; p.rot += p.vr * dt;
            if (p.y > H + 12) { S.elem[k] = novoElem(false); return; }
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = cA; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.globalAlpha = 0.75 * p.z;
            ctx.beginPath();
            for (var q = 0; q < 6; q++) { ctx.rotate(Math.PI / 3); ctx.moveTo(0, 0); ctx.lineTo(0, -p.r); ctx.moveTo(0, -p.r * 0.55); ctx.lineTo(p.r * 0.25, -p.r * 0.8); ctx.moveTo(0, -p.r * 0.55); ctx.lineTo(-p.r * 0.25, -p.r * 0.8); }
            ctx.stroke(); ctx.restore();
            break;
          case 'Ácido':
            p.vy += 20 * dt; p.y += p.vy * dt;
            if (p.y > p.chao) { S.extra.push({ tipo: 'respingo', x: p.x, y: p.y, vida: 0 }); S.elem[k] = novoElem(false); return; }
            ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = 0.8 * p.z; ctx.fillStyle = cB;
            ctx.beginPath(); ctx.moveTo(0, -p.r * 1.6); ctx.bezierCurveTo(p.r, -p.r * 0.2, p.r, p.r, 0, p.r); ctx.bezierCurveTo(-p.r, p.r, -p.r, -p.r * 0.2, 0, -p.r * 1.6); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.6 * p.z; ctx.beginPath(); ctx.ellipse(-p.r * 0.35, 0, p.r * 0.18, p.r * 0.35, 0.3, 0, TAU); ctx.fill();
            ctx.restore();
            break;
          case 'Veneno': case 'Necrótico':
            p.vida += dt; if (p.vida > p.dur) { S.elem[k] = novoElem(false); return; }
            p.y += p.vy * dt; p.x += Math.sin(t * 0.4 + p.fase) * 8 * dt;
            var rr = p.r + 5 * p.vida, al = Math.sin(Math.PI * p.vida / p.dur) * (dano === 'Veneno' ? (dark ? 0.11 : 0.1) : (dark ? 0.16 : 0.1));
            for (var tf = 0; tf < 3; tf++) {
              var ang = p.fase + tf * 2.09 + p.vida * 0.25;
              glow(dano === 'Necrótico' && !dark ? '#2a2233' : cB, p.x + Math.cos(ang) * rr * 0.35, p.y + Math.sin(ang) * rr * 0.2, rr * (0.7 + 0.15 * tf), al);
            }
            break;
          case 'Energia':
            p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
            if (p.x < -30) p.x = W + 30; else if (p.x > W + 30) p.x = -30;
            if (p.y < -30) p.y = H + 30; else if (p.y > H + 30) p.y = -30;
            glow(cB, p.x, p.y, p.r * 1.8, 0.14);
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.strokeStyle = cA; ctx.lineWidth = 1.2;
            ctx.globalAlpha = 0.6 * p.z; ctx.beginPath(); for (q = 0; q <= 6; q++) { a = q * TAU / 6; if (!q) ctx.moveTo(Math.cos(a) * p.r, Math.sin(a) * p.r); else ctx.lineTo(Math.cos(a) * p.r, Math.sin(a) * p.r); } ctx.stroke();
            ctx.globalAlpha = 0.3 * p.z; ctx.rotate(Math.PI / 6); ctx.beginPath(); for (q = 0; q <= 6; q++) { a = q * TAU / 6; if (!q) ctx.moveTo(Math.cos(a) * p.r * 0.55, Math.sin(a) * p.r * 0.55); else ctx.lineTo(Math.cos(a) * p.r * 0.55, Math.sin(a) * p.r * 0.55); } ctx.stroke();
            ctx.restore();
            break;
          case 'Psíquico':
            var aa = t * p.w + p.fase, x = p.cx + Math.cos(aa) * p.ra, y = p.cy + Math.sin(aa) * p.ra * 0.7;
            glow(cB, x, y, 9, 0.35); ctx.globalAlpha = 0.8; ctx.fillStyle = cA; dot(x, y, p.r);
            break;
          default: // poeira de energia (Elétrico, Radiante e Trovão)
            p.x += (p.vx + Math.sin(t * 0.5 + p.fase) * 5) * dt; p.y += p.vy * dt;
            if (p.y < -10) { p.y = H + 10; p.x = rnd(0, W); }
            a = dano === 'Radiante' ? 0.45 + 0.35 * Math.sin(t * 0.7 + p.fase) : 0.6;
            glow(cB, p.x, p.y, p.r * 5, a * 0.4); ctx.globalAlpha = a * p.z; ctx.fillStyle = cA; dot(p.x, p.y, p.r);
            if (dano === 'Radiante' && p.r > 1.6) { ctx.strokeStyle = cA; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p.x - p.r * 3, p.y); ctx.lineTo(p.x + p.r * 3, p.y); ctx.moveTo(p.x, p.y - p.r * 3); ctx.lineTo(p.x, p.y + p.r * 3); ctx.stroke(); }
        }
      });
      if (dano === 'Energia') {
        ctx.strokeStyle = cA; ctx.lineWidth = 0.8;
        for (i = 0; i < S.elem.length; i++) for (var j = i + 1; j < S.elem.length; j++) {
          var dd = Math.hypot(S.elem[i].x - S.elem[j].x, S.elem[i].y - S.elem[j].y);
          if (dd < 170) { ctx.globalAlpha = (1 - dd / 170) * 0.22; ctx.beginPath(); ctx.moveTo(S.elem[i].x, S.elem[i].y); ctx.lineTo(S.elem[j].x, S.elem[j].y); ctx.stroke(); }
        }
      }
      // esporos (Veneno) e cinzas (Necrótico)
      ctx.fillStyle = dano === 'Necrótico' ? (dark ? '#a497b5' : '#4a3a5e') : cA;
      S.miudos.forEach(function (p) {
        moverNatural(p, dt, t);
        if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.globalAlpha = 0.55 * p.z;
        if (dano === 'Necrótico') { ctx.scale(Math.max(0.2, Math.abs(Math.cos(p.giro))), 1); ctx.fillRect(-p.r * 1.4, -p.r, p.r * 2.8, p.r * 2); } else dot(0, 0, p.r);
        ctx.restore();
      });

      // acontecimentos: arcos elétricos, ondas psíquicas e de trovão
      S.acum += dt;
      if (S.acum > S.espera) {
        S.acum = 0;
        if (dano === 'Elétrico') {
          S.espera = rnd(1.6, 3.2);
          var x0 = rnd(W * 0.05, W * 0.95), y0 = rnd(H * 0.05, H * 0.95), an = rnd(0, TAU), L = rnd(90, 220), pts = raio(x0, y0, x0 + Math.cos(an) * L, y0 + Math.sin(an) * L, L * 0.18, 5), meio = pts[16];
          S.extra.push({ tipo: 'arco', pts: pts, ramo: raio(meio[0], meio[1], meio[0] + Math.cos(an + 0.7) * L * 0.4, meio[1] + Math.sin(an + 0.7) * L * 0.4, L * 0.08, 4), vida: 0 });
        } else if (dano === 'Psíquico') { S.espera = rnd(1.6, 2.6); S.extra.push({ tipo: 'onda', x: rnd(0, W), y: rnd(0, H), R: rnd(90, 170), vida: 0, dur: 5.5 }); }
        else if (dano === 'Trovão') { S.espera = rnd(2, 3); S.extra.push({ tipo: 'choque', x: rnd(0, W), y: rnd(H * 0.4, H), vida: 0, dur: 3.5 }); }
        else S.espera = 2;
      }
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      S.extra = S.extra.filter(function (e) {
        e.vida += dt;
        if (e.tipo === 'arco') {
          if (e.vida > 2.05) return false;
          var pr = Math.min(1, e.vida / 0.35), fa = e.vida < 0.75 ? 1 : Math.max(0, 1 - (e.vida - 0.75) / 1.3);
          [e.pts, e.ramo].forEach(function (pts, r) {
            var m = Math.ceil(pts.length * pr), k = r ? 0.6 : 1;
            ctx.strokeStyle = cB; ctx.lineWidth = 5; ctx.globalAlpha = 0.12 * fa * k; linhaAte(pts, m);
            ctx.lineWidth = 2.2; ctx.globalAlpha = 0.3 * fa * k; linhaAte(pts, m);
            ctx.strokeStyle = dark ? '#f4faff' : cB; ctx.lineWidth = 1; ctx.globalAlpha = 0.85 * fa * k; linhaAte(pts, m);
          });
        } else if (e.tipo === 'onda' || e.tipo === 'choque') {
          if (e.vida > e.dur) return false;
          ctx.strokeStyle = cA;
          for (var j = 0; j < 3; j++) {
            var q = (e.vida - j * 0.45) / e.dur; if (q <= 0) continue;
            var rr = (e.tipo === 'onda' ? e.R : 260) * suave(q);
            ctx.globalAlpha = (1 - q) * (e.tipo === 'onda' ? 0.35 : 0.4); ctx.lineWidth = e.tipo === 'onda' ? 1.2 : 2.5 * (1 - q) + 0.5;
            ctx.beginPath(); if (e.tipo === 'onda') ctx.arc(e.x, e.y, rr, 0, TAU); else ctx.arc(e.x, e.y, rr, Math.PI + 0.3, TAU - 0.3); ctx.stroke();
          }
        } else if (e.tipo === 'respingo') {
          if (e.vida > 1.2) return false;
          var q2 = e.vida / 0.6;
          if (q2 < 1) {
            ctx.strokeStyle = cB; ctx.lineWidth = 1; ctx.globalAlpha = (1 - q2) * 0.5;
            ctx.beginPath(); ctx.ellipse(e.x, e.y, 2 + q2 * 14, (2 + q2 * 14) * 0.3, 0, 0, TAU); ctx.stroke();
            ctx.fillStyle = cB; for (var b = -1.5; b <= 1.5; b++) dot(e.x + b * q2 * 9, e.y - Math.sin(q2 * Math.PI) * 9, 1.1);
          }
          // chiado: bolhinhas subindo de onde o ácido caiu
          ctx.strokeStyle = cA; ctx.lineWidth = 0.8;
          for (var h = 0; h < 3; h++) { var u = clamp(e.vida / 1.2 - h * 0.15); if (u <= 0) continue; ctx.globalAlpha = (1 - u) * 0.6; ctx.beginPath(); ctx.arc(e.x + (h - 1) * 5, e.y - u * 22, 1.6, 0, TAU); ctx.stroke(); }
        }
        return true;
      });

      // escamas da cor do dragão, caindo e virando
      var bmp = sprite('escama' + d, svgEscama(COR_DRAGAO[d] || '#c8342c'), 96);
      S.escamas.forEach(function (p, k) {
        moverNatural(p, dt, t);
        if (p.y > H + 30) { S.escamas[k] = novaEscama(false); return; }
        if (p.x < -30) p.x = W + 30; else if (p.x > W + 30) p.x = -30;
        var c = Math.cos(p.giro);
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.max(0.18, Math.abs(c)), 1);
        ctx.globalAlpha = (dark ? 0.8 : 0.85) * (0.6 + 0.4 * p.z) * (c < 0 ? 0.75 : 1); pinta(bmp, p.r * 2.6);
        ctx.restore();
      });
    };

    // ===== Aberrações =====
    var ANCORAS = [[-0.02, 0.95, -0.9], [1.02, 0.92, -2.25], [0.3, 1.03, -1.45], [0.72, 1.03, -1.7], [-0.03, 0.45, -0.2], [1.03, 0.5, -2.95], [-0.03, 0.12, 0.35], [1.03, 0.15, 2.8]];
    function novoTent(i) {
      return { i: i, k: S.novo ? 1 : 0, len: Math.min(W, H) * rnd(0.3, 0.45), larg: rnd(24, 40), fase: rnd(0, 6.28), f: rnd(0.25, 0.45), curl: rnd(0.6, 1.2) * (Math.random() < 0.5 ? -1 : 1) };
    }
    function tentaculo(tn, t, inst) {
      var A = ANCORAS[tn.i % 8], x = A[0] * W, y = A[1] * H, ang = A[2], N = 28, seg = tn.len * suave(tn.k) / N;
      var vel = 1 + 0.7 * inst, curl = tn.curl * Math.sin(t * 0.13 + tn.fase), pts = [[x, y]], i;
      for (i = 1; i <= N; i++) {
        var u = i / N;
        ang += Math.sin(t * tn.f * vel * Math.PI + tn.fase - u * 5) * 0.11 * u + curl * u * u * 0.09 + inst * Math.sin(t * 2.2 + i * 0.8) * 0.02 * u;
        x += Math.cos(ang) * seg; y += Math.sin(ang) * seg; pts.push([x, y]);
      }
      var esq = [], dir = [], nrm = [];
      for (i = 0; i <= N; i++) {
        var pa = pts[Math.max(0, i - 1)], pb = pts[Math.min(N, i + 1)], tx = pb[0] - pa[0], ty = pb[1] - pa[1], tl = Math.hypot(tx, ty) || 1;
        var hw = tn.larg * 0.5 * Math.pow(1 - i / N, 0.8) + 0.8, nx = -ty / tl, ny = tx / tl;
        esq.push([pts[i][0] + nx * hw, pts[i][1] + ny * hw]); dir.push([pts[i][0] - nx * hw, pts[i][1] - ny * hw]); nrm.push([nx, ny, hw]);
      }
      var base = dark ? emberCor : accentCor, k = Math.min(1, tn.k * 1.5);
      ctx.beginPath(); ctx.moveTo(esq[0][0], esq[0][1]);
      for (i = 1; i <= N; i++) ctx.lineTo(esq[i][0], esq[i][1]);
      for (i = N; i >= 0; i--) ctx.lineTo(dir[i][0], dir[i][1]);
      ctx.closePath();
      ctx.globalAlpha = (dark ? 0.3 : 0.22) * k; ctx.fillStyle = base; ctx.fill();
      ctx.globalAlpha = (dark ? 0.5 : 0.45) * k; ctx.strokeStyle = base; ctx.lineWidth = 1; ctx.stroke();
      // brilho úmido ao longo das costas
      ctx.beginPath();
      for (i = 0; i <= N - 2; i++) { var px = pts[i][0] + nrm[i][0] * nrm[i][2] * 0.5, py = pts[i][1] + nrm[i][1] * nrm[i][2] * 0.5; if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.globalAlpha = 0.2 * k; ctx.strokeStyle = dark ? hotCor : '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
      // ventosas na parte de baixo
      for (i = 3; i < N - 3; i += 2) {
        var sx = pts[i][0] - nrm[i][0] * nrm[i][2] * 0.55, sy = pts[i][1] - nrm[i][1] * nrm[i][2] * 0.55, sr = nrm[i][2] * 0.32;
        ctx.globalAlpha = 0.35 * k; ctx.fillStyle = dark ? hotCor : emberCor; dot(sx, sy, sr);
        ctx.globalAlpha = 0.4 * k; ctx.strokeStyle = base; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.stroke();
      }
    }
    function amendoa(r, h) { ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(0, -r * 1.25 * h, r, 0); ctx.quadraticCurveTo(0, r * 1.25 * h, -r, 0); ctx.closePath(); }
    function olho(x, y, o, inst, verdade) {
      var r = o.r, h = suave(o.ab) * 0.72, k;
      ctx.save(); ctx.translate(x, y);
      glow(dark ? accentCor : emberCor, 0, 0, r * 2.2, dark ? 0.14 : 0.12);
      if (h > 0.03) {
        amendoa(r, h); ctx.save(); ctx.clip();
        ctx.globalAlpha = dark ? 0.85 : 0.92; ctx.fillStyle = dark ? '#e9dfe2' : '#fbf6f7'; ctx.fillRect(-r, -r, r * 2, r * 2);
        // veias, que aumentam com mutação negativa
        ctx.strokeStyle = '#c2414f'; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.35 + 0.4 * inst;
        for (k = 0; k < 4 + Math.round(inst * 4); k++) {
          var a = o.veias[k];
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.7);
          ctx.quadraticCurveTo(Math.cos(a + 0.25) * r * 0.7, Math.sin(a + 0.25) * r * 0.5, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.35); ctx.stroke();
        }
        var ix = o.olhar.x * r * 0.38, iy = o.olhar.y * r * 0.22, ri = r * 0.5, corI = mistura(emberCor, '#c0202a', 0.6 * inst);
        if (verdade) glow(hotCor, ix, iy, ri * 2.4, 0.6);
        var gi = ctx.createRadialGradient(ix - ri * 0.2, iy - ri * 0.2, ri * 0.1, ix, iy, ri);
        gi.addColorStop(0, mistura(corI, '#ffffff', 0.45)); gi.addColorStop(0.6, corI); gi.addColorStop(1, mistura(corI, '#000000', 0.55));
        ctx.globalAlpha = 0.95; ctx.fillStyle = gi; dot(ix, iy, ri);
        ctx.fillStyle = '#0c060a';
        if (o.fenda) { ctx.beginPath(); ctx.ellipse(ix, iy, ri * 0.18, ri * 0.75, 0, 0, TAU); ctx.fill(); } else dot(ix, iy, ri * 0.42);
        ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.85; dot(ix - ri * 0.35, iy - ri * 0.35, ri * 0.16);
        // sombra da pálpebra de cima
        var gs = ctx.createLinearGradient(0, -r * h, 0, 0); gs.addColorStop(0, 'rgba(40,0,20,0.35)'); gs.addColorStop(1, 'rgba(40,0,20,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = gs; ctx.fillRect(-r, -r, r * 2, r);
        ctx.restore();
      }
      // contorno das pálpebras: fechado, vira um risco
      ctx.strokeStyle = tinta; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.7; amendoa(r, Math.max(h, 0.03)); ctx.stroke();
      ctx.restore();
    }
    INICIO.aberracoes = function () {
      var no = Math.max(3, Math.min(10, Math.round(W * H / 150000 * dens()))), i, esc = Math.min(W, H) < 500 ? 0.75 : 1;
      S.olhos = [];
      for (i = 0; i < no; i++) {
        var veias = []; for (var k = 0; k < 8; k++) veias.push(rnd(0, TAU));
        var aberto = Math.random() < 0.7;
        S.olhos.push({ x: W * (0.08 + 0.84 * ((i * 0.618 + 0.1) % 1)) + rnd(-30, 30), y: H * (0.1 + 0.8 * ((i * 0.382 + 0.3) % 1)) + rnd(-20, 20), r: rnd(18, 34) * esc,
          ab: aberto ? 1 : 0, alvo: aberto ? 1 : 0, timer: rnd(2, 10), olhar: { x: 0, y: 0 }, alvoO: { x: rnd(-1, 1), y: rnd(-0.7, 0.7) }, tO: rnd(1, 3), fenda: Math.random() < 0.5, f: rnd(0.08, 0.16), p: rnd(0, 6.28), veias: veias });
      }
      S.tent = []; S.inst = 0; S.foco = { x: 0, y: 0 }; S.focoT = 0; S.massas = [];
      for (i = 0; i < 3; i++) S.massas.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(160, 280), f: rnd(0.02, 0.05), p: rnd(0, 6.28) });
    };
    QUADRO.aberracoes = function (dt, t) {
      var muts = (est && est.mutacoes) || [];
      var inst = muts.some(function (m) { return typeof mutacaoNegativa === 'function' && mutacaoNegativa(m); });
      var cega = muts.some(function (m) { return m && m.t === 'sentidos' && m.valor === 1; });
      var verdade = muts.some(function (m) { return m && m.t === 'sentidos' && m.valor === 4; });
      S.inst += ((inst ? 1 : 0) - S.inst) * Math.min(1, dt * 0.8);
      if (S.novo) S.inst = inst ? 1 : 0;
      // massas escuras que mudam de forma devagar, ao fundo
      S.massas.forEach(function (m) {
        glowE(dark ? accentCor : emberCor, m.x + Math.sin(t * m.f + m.p) * 80, m.y + Math.cos(t * m.f * 0.8 + m.p) * 60, m.r * (1 + 0.15 * Math.sin(t * 0.2 + m.p)), m.r * (1 - 0.15 * Math.sin(t * 0.2 + m.p)), dark ? 0.07 : 0.09);
      });
      // um tentáculo por mutação (o arquétipo começa com 2)
      var nt = Math.max(2, Math.min(8, muts.length));
      while (S.tent.length < nt) S.tent.push(novoTent(S.tent.length));
      S.tent.forEach(function (tn, j) { tn.k += ((j < nt ? 1 : 0) - tn.k) * Math.min(1, dt * 0.5); });
      S.tent = S.tent.filter(function (tn, j) { return j < nt || tn.k > 0.02; });
      S.tent.forEach(function (tn) { tentaculo(tn, t, S.inst); });
      // olhos: abrem e fecham devagar e olham em volta; às vezes todos olham para o mesmo ponto
      S.focoT -= dt; if (S.focoT <= 0) { S.focoT = rnd(4, 7); S.foco = { x: rnd(-1, 1), y: rnd(-0.6, 0.6) }; }
      S.olhos.forEach(function (o) {
        o.timer -= dt;
        if (cega) o.alvo = 0;
        else if (o.timer <= 0) { if (o.alvo) { o.alvo = 0; o.timer = rnd(1.2, 3); } else { o.alvo = 1; o.timer = rnd(6, 13); } }
        o.ab += (o.alvo - o.ab) * Math.min(1, dt * (o.alvo ? 2.2 : 3));
        if (S.novo && cega) o.ab = 0;
        o.tO -= dt; if (o.tO <= 0) { o.tO = rnd(2, 4.5); o.alvoO = Math.random() < 0.35 ? S.foco : { x: rnd(-1, 1), y: rnd(-0.7, 0.7) }; }
        o.olhar.x += (o.alvoO.x - o.olhar.x) * Math.min(1, dt * 2.5); o.olhar.y += (o.alvoO.y - o.olhar.y) * Math.min(1, dt * 2.5);
        olho(o.x + Math.sin(t * o.f + o.p) * 10, o.y + Math.cos(t * o.f * 0.8 + o.p) * 8, o, S.inst, verdade);
      });
    };

    // ===== Limos =====
    // A masmorra é desenhada uma vez por tamanho e tema (parede, chão, celas, limo escorrendo) e vira uma imagem só
    var MASMORRA = { chave: '', cv: null };
    function chaoMasmorra() { return H * 0.78; }
    function tochas() { return [[W * 0.06, H * 0.36], [W * 0.94, H * 0.36]]; }
    function retArred(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
    function masmorra() {
      var chave = W + 'x' + H + (dark ? 'E' : 'C') + emberCor;
      if (MASMORRA.chave === chave) return MASMORRA.cv;
      var esc = Math.min(DPR, 1.5), cv = document.createElement('canvas');
      cv.width = Math.ceil(W * esc); cv.height = Math.ceil(H * esc);
      var g = cv.getContext('2d'); g.scale(esc, esc);
      var r = semente(23), chao = chaoMasmorra(), i, k, x, y;
      var bg = getComputedStyle(root).getPropertyValue('--bg').trim() || (dark ? '#111511' : '#eef2ef');
      var pedra = dark ? mistura(bg, '#9aa8a2', 0.13) : mistura(bg, '#4a5a55', 0.09);
      var junta = dark ? mistura(bg, '#000000', 0.4) : mistura(bg, '#3a4a45', 0.2);
      var ferro = dark ? '#2c3134' : '#646b70';
      // parede: argamassa e tijolos irregulares, cada um com tom próprio, luz em cima e sombra embaixo
      g.fillStyle = junta; g.fillRect(0, 0, W, chao);
      var alt = 34;
      for (y = 0, k = 0; y < chao; y += alt, k++) {
        x = -r() * 60;
        while (x < W) {
          var w = 56 + r() * 64, hh = Math.min(alt, chao - y) - 4;
          if (hh > 4) {
            var tom = (r() - 0.5) * 0.1;
            g.fillStyle = mistura(pedra, tom > 0 ? '#ffffff' : '#000000', Math.abs(tom));
            retArred(g, x + 2, y + 2, w - 4, hh, 4); g.fill();
            g.globalAlpha = dark ? 0.1 : 0.4; g.fillStyle = '#ffffff'; g.fillRect(x + 5, y + 2.5, w - 10, 1.6);
            g.globalAlpha = dark ? 0.35 : 0.1; g.fillStyle = '#000000'; g.fillRect(x + 5, y + hh, w - 10, 1.8);
            g.globalAlpha = 0.3; g.fillStyle = junta;
            for (i = 0; i < 3; i++) { g.beginPath(); g.arc(x + 6 + r() * (w - 12), y + 5 + r() * (hh - 6), 0.7 + r(), 0, TAU); g.fill(); }
            if (r() < 0.12) { g.globalAlpha = 0.5; g.strokeStyle = junta; g.lineWidth = 1; g.beginPath(); var cx0 = x + 8 + r() * (w - 16), cy0 = y + 3; g.moveTo(cx0, cy0); for (i = 0; i < 3; i++) { cx0 += r() * 10 - 5; cy0 += hh / 3; g.lineTo(cx0, cy0); } g.stroke(); }
            // musgo nas juntas de baixo
            if (y > chao - 170 && r() < 0.35) { g.globalAlpha = dark ? 0.3 : 0.25; g.fillStyle = emberCor; g.beginPath(); g.ellipse(x + r() * w, y + hh + 1, 6 + r() * 12, 2 + r() * 2.5, 0, 0, TAU); g.fill(); }
            g.globalAlpha = 1;
          }
          x += w;
        }
      }
      // celas com arco e grade
      [W * 0.2, W * 0.8].forEach(function (cx, j) {
        var cw = Math.min(120, W * 0.14), ch = Math.min(170, chao * 0.42), topo = chao - ch;
        g.fillStyle = dark ? 'rgba(0,0,0,0.6)' : mistura(bg, '#1e2a26', 0.3);
        g.beginPath(); g.moveTo(cx - cw / 2, chao); g.lineTo(cx - cw / 2, topo + cw / 2); g.arc(cx, topo + cw / 2, cw / 2, Math.PI, 0); g.lineTo(cx + cw / 2, chao); g.closePath(); g.fill();
        g.strokeStyle = mistura(pedra, '#ffffff', dark ? 0.08 : 0.2); g.lineWidth = 9; g.stroke();
        g.strokeStyle = junta; g.lineWidth = 1.2;
        for (i = 0; i <= 8; i++) { var an = Math.PI + i * Math.PI / 8; g.beginPath(); g.moveTo(cx + Math.cos(an) * (cw / 2 - 4.5), topo + cw / 2 + Math.sin(an) * (cw / 2 - 4.5)); g.lineTo(cx + Math.cos(an) * (cw / 2 + 4.5), topo + cw / 2 + Math.sin(an) * (cw / 2 + 4.5)); g.stroke(); }
        g.save(); g.beginPath(); g.moveTo(cx - cw / 2, chao); g.lineTo(cx - cw / 2, topo + cw / 2); g.arc(cx, topo + cw / 2, cw / 2, Math.PI, 0); g.lineTo(cx + cw / 2, chao); g.closePath(); g.clip();
        g.strokeStyle = ferro; g.lineWidth = 4;
        for (i = 1; i < 6; i++) { g.beginPath(); g.moveTo(cx - cw / 2 + i * cw / 6, topo); g.lineTo(cx - cw / 2 + i * cw / 6, chao); g.stroke(); }
        [topo + cw * 0.45, chao - ch * 0.3].forEach(function (yy) { g.lineWidth = 5; g.beginPath(); g.moveTo(cx - cw / 2, yy); g.lineTo(cx + cw / 2, yy); g.stroke(); });
        g.restore();
        if (j === 0) { g.globalAlpha = 0.6; g.fillStyle = dark ? '#d8d2bc' : '#ffffff'; g.beginPath(); g.ellipse(cx - cw * 0.15, chao - 6, 9, 4, 0.2, 0, TAU); g.fill(); g.beginPath(); g.arc(cx + cw * 0.12, chao - 8, 6, 0, TAU); g.fill(); g.globalAlpha = 1; }
      });
      // suportes das tochas
      tochas().forEach(function (p) {
        g.strokeStyle = dark ? '#3b2a1c' : '#7a5a3a'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 2, p[1] + 30); g.stroke();
        g.fillStyle = ferro; retArred(g, p[0] - 9, p[1] + 24, 18, 22, 3); g.fill();
        g.beginPath(); g.moveTo(p[0] - 8, p[1] + 2); g.lineTo(p[0] + 8, p[1] + 2); g.lineTo(p[0] + 5, p[1] + 9); g.lineTo(p[0] - 5, p[1] + 9); g.closePath(); g.fill();
      });
      // chão de lajes em perspectiva
      g.fillStyle = dark ? mistura(bg, '#000000', 0.25) : mistura(bg, '#3a4a45', 0.13); g.fillRect(0, chao, W, H - chao);
      var vx = W / 2, vy = chao - H * 0.9;
      g.strokeStyle = junta; g.lineWidth = 1.6;
      for (k = 1; k <= 6; k++) { y = chao + (H - chao) * Math.pow(k / 6, 1.6); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (i = -14; i <= 14; i++) { var xb = vx + i * 110; g.beginPath(); g.moveTo(vx + (xb - vx) * (chao - vy) / (H - vy), chao); g.lineTo(xb, H); g.stroke(); }
      var gb = g.createLinearGradient(0, chao - 40, 0, chao + 10); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, dark ? 'rgba(0,0,0,0.35)' : 'rgba(20,40,35,0.1)');
      g.fillStyle = gb; g.fillRect(0, chao - 40, W, 50);
      // limo escorrendo do teto pela parede, e poças no chão
      for (i = 0; i < Math.max(6, Math.round(W / 110)); i++) {
        x = r() * W; var len = 50 + r() * 200, lw = 4 + r() * 9;
        var gs = g.createLinearGradient(0, 0, 0, len); gs.addColorStop(0, rgba(emberCor, dark ? 0.4 : 0.35)); gs.addColorStop(1, rgba(emberCor, 0.12));
        g.fillStyle = gs; g.beginPath(); g.moveTo(x - lw, 0); g.quadraticCurveTo(x - lw * 0.4, len * 0.5, x - lw * 0.45, len); g.arc(x, len, lw * 0.5, Math.PI, 0, true); g.quadraticCurveTo(x + lw * 0.4, len * 0.5, x + lw, 0); g.closePath(); g.fill();
      }
      for (i = 0; i < 5; i++) {
        x = r() * W; y = chao + 15 + r() * (H - chao - 25); var pw = 30 + r() * 60;
        g.fillStyle = rgba(emberCor, dark ? 0.25 : 0.22); g.beginPath(); g.ellipse(x, y, pw, pw * 0.22, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(x - pw * 0.3, y - pw * 0.05, pw * 0.3, pw * 0.05, 0, 0, TAU); g.fill();
      }
      // sombra no teto e nos cantos
      var gv = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.3, W / 2, H * 0.55, Math.max(W, H) * 0.8);
      gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(1, dark ? 'rgba(0,0,0,0.5)' : 'rgba(30,50,45,0.14)');
      g.fillStyle = gv; g.fillRect(0, 0, W, H);
      MASMORRA = { chave: chave, cv: cv };
      return cv;
    }
    // chama de tocha: balança e muda de altura devagar, sem piscar
    function tocha(x, y, t, f) {
      var br = 0.9 + 0.1 * Math.sin(t * 0.9 + f);
      glow('#ff9a3c', x, y - 8, Math.min(W, H) * 0.24, (dark ? 0.16 : 0.1) * br);
      glow('#ffcf6a', x, y - 10, 38, (dark ? 0.35 : 0.25) * br);
      var sway = Math.sin(t * 1.3 + f) * 0.12 + Math.sin(t * 2.1 + f * 2) * 0.05, hh = 24 * (0.92 + 0.08 * Math.sin(t * 1.7 + f));
      ctx.save(); ctx.translate(x, y);
      [['#d9481a', 1], ['#ff9a3c', 0.72], ['#ffe08a', 0.42]].forEach(function (c) {
        var h2 = hh * c[1], w2 = 7 * c[1] + 1;
        ctx.globalAlpha = 0.88; ctx.fillStyle = c[0]; ctx.beginPath(); ctx.moveTo(-w2, 0);
        ctx.quadraticCurveTo(-w2, -h2 * 0.55, sway * h2, -h2); ctx.quadraticCurveTo(w2, -h2 * 0.55, w2, 0); ctx.quadraticCurveTo(0, w2 * 0.6, -w2, 0); ctx.fill();
      });
      ctx.restore();
    }
    function corrente(x, len, t, f) {
      ctx.save(); ctx.translate(x, -4); ctx.rotate(Math.sin(t * 0.4 + f) * 0.05);
      ctx.strokeStyle = dark ? '#4a5055' : '#6a7176'; ctx.lineWidth = 2; ctx.globalAlpha = dark ? 0.8 : 0.6;
      for (var k = 0; k * 9 < len; k++) { ctx.beginPath(); if (k % 2) ctx.ellipse(0, k * 9 + 4.5, 1.4, 5.5, 0, 0, TAU); else ctx.ellipse(0, k * 9 + 4.5, 4, 6, 0, 0, TAU); ctx.stroke(); }
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, len + 12, 9, -0.3, Math.PI + 0.3); ctx.stroke();
      ctx.restore();
    }
    function caminhoGosma(g, c, t) {
      g.beginPath();
      for (var i = 0; i <= 32; i++) {
        var a = i / 32 * TAU, rr = c.r * (1 + 0.07 * Math.sin(3 * a + t * 0.8 + c.f) + 0.04 * Math.sin(5 * a - t * 1.1 + c.f * 2));
        var yy = Math.sin(a) * rr * 0.8;
        if (yy > c.r * 0.45) yy = c.r * 0.45 + (yy - c.r * 0.45) * 0.35; // a base achata no chão
        var px = c.x + Math.cos(a) * rr * 1.08, py = c.y + yy;
        if (!i) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
    }
    INICIO.limos = function () {
      S.div = ((est && est.gosmas) || []).length >= 2 ? 1 : 0; S.fase = rnd(0, 6.28);
      S.pequenas = [];
      // as menores ficam grudadas na parede, rastejando devagar
      for (var i = 0; i < qtd(4); i++) S.pequenas.push({ x: rnd(0, W), y: rnd(H * 0.12, H * 0.62), r: rnd(16, 28), vx: rnd(-8, 8), f: rnd(0, 6.28) });
      S.faiscas = [];
      S.bolhas = []; S.pingos = []; S.respingos = []; S.ondas = []; S.ondaT = 1.5; S.pingoT = 0.5; S.detritos = [];
    };
    QUADRO.limos = function (dt, t) {
      var n = nivel(), i;
      S.div += ((((est && est.gosmas) || []).length >= 2 ? 1 : 0) - S.div) * Math.min(1, dt * 0.5);
      // a masmorra ao fundo, com correntes e tochas
      ctx.globalAlpha = 1; ctx.drawImage(masmorra(), 0, 0, W, H);
      corrente(W * 0.14, 120, t, 0); corrente(W * 0.88, 90, t, 2);
      tochas().forEach(function (p, j) {
        tocha(p[0], p[1], t, j * 2.3);
        if (Math.random() < dt * 1.5) S.faiscas.push({ x: p[0] + rnd(-4, 4), y: p[1] - 18, vy: -rnd(18, 34), vida: 0, dur: rnd(1.5, 2.5), f: rnd(0, 6.28) });
      });
      ctx.fillStyle = '#ffc266';
      S.faiscas = S.faiscas.filter(function (c) {
        c.vida += dt; c.y += c.vy * dt; c.x += Math.sin(t * 2 + c.f) * 8 * dt;
        ctx.globalAlpha = (1 - c.vida / c.dur) * 0.8; dot(c.x, c.y, 1.1);
        return c.vida < c.dur;
      });
      var chao = chaoMasmorra(), R = Math.min(W, H) * 0.15, px = W * 0.5 + Math.sin(t * 0.035 + S.fase) * W * 0.28, py = chao + (H - chao) * 0.55 - R * 0.2 + Math.sin(t * 0.05 + S.fase) * H * 0.012;
      // Forma Estranha: com gosmas na ficha, o limo se divide em duas, um tamanho menor cada
      var dd = suave(S.div), sep = R * 1.25 * dd, r2 = R * (1 - 0.28 * dd);
      var corpos = [{ x: px - sep, y: py + sep * 0.1, r: r2, f: S.fase }, { x: px + sep, y: py - sep * 0.1, r: r2, f: S.fase + 2 }];
      S.pequenas.forEach(function (s) {
        s.x += (s.vx + Math.sin(t * 0.3 + s.f) * 6) * dt; s.y += Math.sin(t * 0.15 + s.f) * 7 * dt;
        if (s.x < -s.r * 2) s.x = W + s.r * 2; else if (s.x > W + s.r * 2) s.x = -s.r * 2;
        corpos.push(s);
      });
      // película de limo no alto da tela, de onde o ácido pinga
      var gt = ctx.createLinearGradient(0, 0, 0, 22); gt.addColorStop(0, rgba(emberCor, dark ? 0.22 : 0.2)); gt.addColorStop(1, rgba(emberCor, 0));
      ctx.globalAlpha = 1; ctx.fillStyle = gt; ctx.fillRect(0, 0, W, 22);
      // percepção às cegas (18 m): uma onda sai do limo de tempos em tempos
      S.ondaT -= dt;
      if (S.ondaT <= 0) { S.ondaT = rnd(5, 7); S.ondas.push({ x: px, y: py, vida: 0 }); }
      ctx.strokeStyle = tinta;
      S.ondas = S.ondas.filter(function (o) {
        o.vida += dt;
        for (var j = 0; j < 2; j++) { var q = (o.vida - j * 0.4) / 4.5; if (q <= 0 || q >= 1) continue; ctx.globalAlpha = (1 - q) * 0.3; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(o.x, o.y, Math.min(W, H) * 0.55 * suave(q), Math.min(W, H) * 0.47 * suave(q), 0, 0, TAU); ctx.stroke(); }
        return o.vida < 5;
      });
      // as gosmas vão numa camada só, para se fundirem onde se tocam
      var g = camada();
      corpos.forEach(function (c) {
        caminhoGosma(g, c, t);
        var gr = g.createRadialGradient(c.x - c.r * 0.3, c.y - c.r * 0.35, c.r * 0.1, c.x, c.y, c.r * 1.1);
        gr.addColorStop(0, hotCor); gr.addColorStop(0.55, emberCor); gr.addColorStop(1, accentCor);
        g.fillStyle = gr; g.fill();
      });
      ctx.globalAlpha = dark ? 0.34 : 0.32; ctx.drawImage(CAMADA, 0, 0, W, H);
      // Acidez (11º): metal que caiu dentro do limo e vai se desfazendo
      if (n >= 11 && S.detritos.length < 3 && Math.random() < dt * 0.5) {
        var tipos = ['moeda', 'prego', 'fivela'];
        S.detritos.push({ tipo: tipos[Math.floor(rnd(0, 3))], c: S.detritos.length % 2, ox: rnd(-0.45, 0.45), oy: rnd(-0.3, 0.25), rot: rnd(0, 6.28), vr: rnd(-0.2, 0.2), vida: 0, dur: rnd(8, 12), tam: rnd(7, 11) });
      }
      S.detritos = S.detritos.filter(function (d) {
        d.vida += dt; if (d.vida > d.dur || n < 11) return false;
        var c = corpos[d.c], pr = d.vida / d.dur, x = c.x + d.ox * c.r, y = c.y + d.oy * c.r, s = d.tam * (1 - 0.7 * pr);
        ctx.save(); ctx.translate(x, y); ctx.rotate(d.rot + d.vida * d.vr);
        ctx.globalAlpha = Math.min(1, d.vida) * (1 - pr) * 0.85; ctx.strokeStyle = '#5e6266'; ctx.fillStyle = '#a7acb1'; ctx.lineWidth = 1.2;
        if (d.tipo === 'moeda') { ctx.fillStyle = '#c2aa62'; dot(0, 0, s * 0.6); ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, TAU); ctx.stroke(); }
        else if (d.tipo === 'prego') { ctx.beginPath(); ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.stroke(); ctx.fillRect(-s - 1.5, -s * 0.3, 2.5, s * 0.6); }
        else { ctx.strokeRect(-s * 0.7, -s * 0.5, s * 1.4, s); ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(0, s * 0.5); ctx.stroke(); }
        ctx.restore();
        if (Math.random() < dt * 3) S.bolhas.push({ c: d.c, ox: d.ox, oy: d.oy, r: rnd(1, 2), vida: 0 });
        return true;
      });
      // bolhas subindo por dentro das duas gosmas principais
      if (S.bolhas.length < qtd(24) && Math.random() < dt * 4) S.bolhas.push({ c: Math.random() < 0.5 ? 0 : 1, ox: rnd(-0.6, 0.6), oy: 0.35, r: rnd(1.2, 3.4), vida: 0 });
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8;
      S.bolhas = S.bolhas.filter(function (b) {
        b.vida += dt; b.oy -= dt * 0.12; var c = corpos[b.c];
        if (b.oy < -0.5 || b.vida > 7) return false;
        ctx.globalAlpha = Math.min(1, b.vida) * 0.45; ctx.beginPath(); ctx.arc(c.x + (b.ox + Math.sin(t + b.r * 3) * 0.03) * c.r, c.y + b.oy * c.r, b.r, 0, TAU); ctx.stroke();
        return true;
      });
      // brilho de gelatina em cada gosma
      corpos.forEach(function (c, j) {
        if (j === 1 && dd < 0.02) return;
        ctx.save(); ctx.translate(c.x - c.r * 0.42, c.y - c.r * 0.38); ctx.rotate(-0.5);
        ctx.globalAlpha = dark ? 0.3 : 0.5; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0, c.r * 0.26, c.r * 0.09, 0, 0, TAU); ctx.fill();
        ctx.restore();
        ctx.globalAlpha = dark ? 0.45 : 0.6; ctx.fillStyle = '#ffffff'; dot(c.x - c.r * 0.12, c.y - c.r * 0.52, Math.max(1, c.r * 0.04));
      });
      // ácido pingando: a gota cresce pendurada, se solta e respinga
      S.pingoT -= dt;
      if (S.pingoT <= 0 && S.pingos.length < qtd(6)) { S.pingoT = rnd(1.5, 3.2); S.pingos.push({ x: rnd(W * 0.03, W * 0.97), cresce: S.novo ? rnd(0.2, 0.9) : 0, L: rnd(14, 30), r: rnd(3.5, 6), y: 0, vy: 0, solto: false, chao: rnd(chao + 8, H * 0.98) }); }
      S.pingos = S.pingos.filter(function (p) {
        ctx.fillStyle = emberCor;
        if (!p.solto) {
          p.cresce += dt / 2.8;
          if (p.cresce >= 1) { p.solto = true; p.y = p.L; p.vy = 10; }
          var c = suave(p.cresce), yb = p.L * c, rb = p.r * (0.4 + 0.6 * c);
          ctx.globalAlpha = dark ? 0.7 : 0.75;
          ctx.beginPath(); ctx.moveTo(p.x - p.r * 1.1, 0); ctx.quadraticCurveTo(p.x - rb * 0.3, yb * 0.5, p.x - rb, yb); ctx.arc(p.x, yb, rb, Math.PI, 0, true); ctx.quadraticCurveTo(p.x + rb * 0.3, yb * 0.5, p.x + p.r * 1.1, 0); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = 0.55; ctx.fillStyle = '#ffffff'; dot(p.x - rb * 0.35, yb - rb * 0.1, Math.max(0.8, rb * 0.22));
          return true;
        }
        p.vy = Math.min(240, p.vy + 260 * dt); p.y += p.vy * dt;
        if (p.y > p.chao) { S.respingos.push({ x: p.x, y: p.y, vida: 0 }); return false; }
        var est2 = 1 + Math.min(0.5, p.vy / 400);
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1 / Math.sqrt(est2), est2); ctx.globalAlpha = dark ? 0.7 : 0.75;
        ctx.beginPath(); ctx.moveTo(0, -p.r * 1.6); ctx.bezierCurveTo(p.r, -p.r * 0.2, p.r, p.r, 0, p.r); ctx.bezierCurveTo(-p.r, p.r, -p.r, -p.r * 0.2, 0, -p.r * 1.6); ctx.fill();
        ctx.restore();
        return true;
      });
      S.respingos = S.respingos.filter(function (e) {
        e.vida += dt; if (e.vida > 1.2) return false;
        var q = e.vida / 0.6;
        if (q < 1) {
          ctx.strokeStyle = tinta; ctx.lineWidth = 1; ctx.globalAlpha = (1 - q) * 0.5;
          ctx.beginPath(); ctx.ellipse(e.x, e.y, 2 + q * 14, (2 + q * 14) * 0.3, 0, 0, TAU); ctx.stroke();
          ctx.fillStyle = emberCor; for (var b = -1.5; b <= 1.5; b++) dot(e.x + b * q * 9, e.y - Math.sin(q * Math.PI) * 9, 1.1);
        }
        ctx.strokeStyle = tinta; ctx.lineWidth = 0.8;
        for (var h = 0; h < 3; h++) { var u = clamp(e.vida / 1.2 - h * 0.15); if (u <= 0) continue; ctx.globalAlpha = (1 - u) * 0.6; ctx.beginPath(); ctx.arc(e.x + (h - 1) * 5, e.y - u * 22, 1.6, 0, TAU); ctx.stroke(); }
        return true;
      });
    };

    // ===== Motor =====
    function montar() { S = { novo: true }; if (INICIO[cena]) INICIO[cena](); }
    // Transição: o último quadro da cena que sai some em 0,6 s enquanto a nova aparece
    var FADE = null, DUR_FADE = 0.6;
    function guardarFade() {
      if (reduz || !rodando || !canvas.width) { FADE = null; return; }
      var c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      c.getContext('2d').drawImage(canvas, 0, 0);
      FADE = { cv: c, t: 0 };
    }
    function draw(dt, t) {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (QUADRO[cena]) QUADRO[cena](dt, t);
      S.novo = false;
      ctx.globalAlpha = 1; ctx.setLineDash([]);
      if (FADE) {
        FADE.t += dt;
        var p = suave(FADE.t / DUR_FADE);
        if (p >= 1) FADE = null;
        else {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = 'rgba(0,0,0,' + p + ')'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (FADE.cv) { ctx.globalCompositeOperation = 'destination-over'; ctx.globalAlpha = 1 - p; ctx.drawImage(FADE.cv, 0, 0); }
          ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        }
      }
    }
    function tamanho() {
      W = window.innerWidth; H = window.innerHeight;
      // no celular o canvas vai em no máximo 1,5x: quase não se nota e pesa bem menos
      DPR = Math.min(window.devicePixelRatio || 1, W * H < 500000 ? 1.5 : 2);
      canvas.width = W * DPR; canvas.height = H * DPR;
      FADE = null;
      montar();
    }
    function aplicarForca() {
      canvas.style.opacity = FORCAS[forca].op === 1 ? '' : String(FORCAS[forca].op);
      var b = document.getElementById('fundo-forca-btn');
      if (b) { b.textContent = 'Fundo: ' + FORCAS[forca].nome; b.title = 'Força do fundo animado: discreto, normal ou vivo (tem efeito com o Modo invocação ligado)'; }
    }
    function definirForca(f, semSalvar) {
      if (!FORCAS[f] || f === forca) return;
      forca = f; aplicarForca();
      if (!semSalvar) safeStorageSet(KEY_FORCA, f);
      if (ativo) { guardarFade(); montar(); if (reduz) quadroParado(); }
    }
    // Movimento reduzido: um quadro parado. Os desenhos carregam aos poucos, então o quadro é refeito duas vezes.
    function quadroParado() {
      draw(0, 7);
      [700, 1800].forEach(function (ms) { setTimeout(function () { if (ativo && reduz) draw(0, 7); }, ms); });
    }
    function iniciar() {
      if (!ativo) return;
      if (reduz) { quadroParado(); return; }
      if (rodando) return;
      rodando = true; ultimo = 0;
      var id = ++laco;
      requestAnimationFrame(function quadro(agora) {
        if (!rodando || id !== laco) return;
        draw(Math.min(0.05, (agora - (ultimo || agora)) / 1000), agora / 1000);
        ultimo = agora;
        requestAnimationFrame(quadro);
      });
    }
    function parar() { rodando = false; laco++; ctx.clearRect(0, 0, W, H); }
    function ligar(on, semSalvar) {
      ativo = !!on;
      root.classList.toggle('forja-on', ativo);
      sw.setAttribute('aria-checked', ativo ? 'true' : 'false');
      if (!semSalvar) safeStorageSet(KEY, ativo ? '1' : '0');
      if (ativo) { lerEstado(); lerPagina(); preaquecer(); tamanho(); if (!reduz) FADE = { cv: null, t: 0 }; iniciar(); } else parar();
    }
    // carrega antes os desenhos em SVG, para a troca de cena não esperar por eles
    function preaquecer() {
      sprite('maoE', svgMao(true), 160); sprite('maoC', svgMao(false), 160);
      Object.keys(COR_DRAGAO).forEach(function (d) { sprite('escama' + d, svgEscama(COR_DRAGAO[d]), 96); });
      for (var k = 0; k < 5; k++) { sprite('lapide' + k + 'E', svgLapide(k, true), 160); sprite('lapide' + k + 'C', svgLapide(k, false), 160); }
      var cs = corSil(); Object.keys(SIL).forEach(function (q) { spriteSil(q, cs); });
    }
    function trocou() {
      var antes = cena + dark + emberCor;
      lerPagina();
      if (ativo && cena + dark + emberCor !== antes) { guardarFade(); montar(); if (reduz) quadroParado(); }
    }

    sw.addEventListener('click', function () { ligar(sw.getAttribute('aria-checked') !== 'true'); });
    window.addEventListener('resize', function () { if (ativo) { tamanho(); if (reduz) quadroParado(); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); else if (ativo) iniciar(); });
    // a ficha mudou (gastou espaço, caiu, ganhou servo...): a cena acompanha sozinha
    window.addEventListener('invocador-salvo', function () { lerEstado(); if (ativo && reduz) { montar(); quadroParado(); } });
    new MutationObserver(trocou).observe(root, { attributes: true, attributeFilter: ['data-oficina', 'data-theme', 'data-arquetipo'] });
    if (mqEscuro && mqEscuro.addEventListener) mqEscuro.addEventListener('change', trocou);

    var btnForca = document.getElementById('fundo-forca-btn');
    if (btnForca) btnForca.addEventListener('click', function () {
      var ordem = ['discreto', 'normal', 'vivo'];
      definirForca(ordem[(ordem.indexOf(forca) + 1) % 3]);
      var lr = document.getElementById('live-result'); if (lr) lr.textContent = 'Fundo animado ' + FORCAS[forca].nome + '.';
    });
    aplicarForca();

    if (ESTUDIO) {
      // a cena vem na URL; tema, força e a ficha de teste chegam por mensagem do estúdio
      var cenaUrl = (location.search.match(/[?&]cena=(\w+)/) || [])[1] || 'aba1';
      if (cenaUrl === 'aba1' || cenaUrl === 'aba2') root.setAttribute('data-oficina', cenaUrl);
      else { root.setAttribute('data-oficina', 'aba3'); root.setAttribute('data-arquetipo', cenaUrl); }
      var estiloSoFundo = document.createElement('style');
      estiloSoFundo.textContent = 'body > *:not(#embers) { visibility: hidden !important; } html, body { overflow: hidden !important; }';
      document.head.appendChild(estiloSoFundo);
      window.addEventListener('message', function (ev) {
        var m = ev.data;
        if (!m || m.tipo !== 'invocador:estudio') return;
        if (m.tema) root.setAttribute('data-theme', m.tema);
        if (m.forca) definirForca(m.forca, true);
        estiloSoFundo.disabled = m.soFundo === false;
        if (m.ficha) { FICHA_ESTUDIO = m.ficha; lerEstado(); if (ativo && reduz) { montar(); quadroParado(); } }
      });
    }

    lerEstado(); lerPagina();
    var salvo = null;
    try { salvo = localStorage.getItem(KEY); } catch (e) {}
    if (ESTUDIO) ligar(true, true);
    else if (salvo === '1') ligar(true); else sw.setAttribute('aria-checked', 'false');
  })();
