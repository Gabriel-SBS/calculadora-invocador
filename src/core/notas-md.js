  // Formatação leve de anotações (Markdown compatível com Discord) + barra de edição e pré-visualização segura.
  // Sem dependências de Forjador ou Cozinheiro — compartilhado entre as ferramentas.

  function _escHtmlNota(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function _fmtInlineNota(escaped) {
    // 1) Protege trechos de código inline para não formatar * ou ~ dentro deles
    var codes = [];
    var s = escaped.replace(/`([^`\n]+)`/g, function (_, inner) {
      var idx = codes.length;
      codes.push('<code>' + inner + '</code>');
      return '\u0000CODE' + idx + '\u0000';
    });
    // 2) Negrito (**texto**), tachado (~~texto~~), itálico (*texto*)
    s = s.replace(/\*\*([^\n*]+(?:\*(?!\*)[^\n*]*)*)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/~~([^\n~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^*])\*([^\n*]+)\*(?!\*)/g, '$1<em>$2</em>');
    // 3) Restaura código inline
    s = s.replace(/\u0000CODE(\d+)\u0000/g, function (_, idx) {
      return codes[Number(idx)] || '';
    });
    return s;
  }

  function renderMarkdownNotas(raw) {
    var txt = String(raw == null ? '' : raw).replace(/\r\n?/g, '\n');
    if (!txt.trim()) {
      return '<p class="notas-preview-empty">Nenhuma anotação ainda. Clique em <strong>Editar</strong> para escrever.</p>';
    }
    var lines = txt.split('\n');
    var out = [];
    var listType = ''; // 'ul' | 'ol' | ''
    var para = [];

    function flushPara() {
      if (!para.length) return;
      out.push('<p>' + para.map(function (l) { return _fmtInlineNota(_escHtmlNota(l)); }).join('<br>') + '</p>');
      para = [];
    }
    function closeList() {
      if (!listType) return;
      out.push('</' + listType + '>');
      listType = '';
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var trimmed = line.trim();

      if (!trimmed) {
        flushPara();
        closeList();
        continue;
      }

      if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
        flushPara();
        closeList();
        out.push('<hr>');
        continue;
      }

      var hMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (hMatch) {
        flushPara();
        closeList();
        var lvl = hMatch[1].length;
        var tag = lvl === 1 ? 'h3' : (lvl === 2 ? 'h4' : 'h5');
        out.push('<' + tag + '>' + _fmtInlineNota(_escHtmlNota(hMatch[2].trim())) + '</' + tag + '>');
        continue;
      }

      var qMatch = line.match(/^>\s?(.*)$/);
      if (qMatch) {
        flushPara();
        closeList();
        out.push('<blockquote>' + _fmtInlineNota(_escHtmlNota(qMatch[1])) + '</blockquote>');
        continue;
      }

      var ulMatch = line.match(/^\s*[-*•]\s+(.+)$/);
      if (ulMatch) {
        flushPara();
        if (listType && listType !== 'ul') closeList();
        if (!listType) { out.push('<ul>'); listType = 'ul'; }
        out.push('<li>' + _fmtInlineNota(_escHtmlNota(ulMatch[1])) + '</li>');
        continue;
      }

      var olMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (olMatch) {
        flushPara();
        if (listType && listType !== 'ol') closeList();
        if (!listType) { out.push('<ol>'); listType = 'ol'; }
        out.push('<li>' + _fmtInlineNota(_escHtmlNota(olMatch[1])) + '</li>');
        continue;
      }

      closeList();
      para.push(line);
    }

    flushPara();
    closeList();
    return out.join('');
  }

  function aplicarAcaoNota(ta, acao, onChange) {
    if (!ta) return;
    var val = ta.value || '';
    var start = ta.selectionStart != null ? ta.selectionStart : val.length;
    var end = ta.selectionEnd != null ? ta.selectionEnd : start;
    var sel = val.slice(start, end);
    var novoVal = val;
    var novoStart = start;
    var novoEnd = end;

    function envolver(pre, pos, placeholder) {
      var corpo = sel || placeholder;
      novoVal = val.slice(0, start) + pre + corpo + pos + val.slice(end);
      novoStart = start + pre.length;
      novoEnd = novoStart + corpo.length;
    }

    function prefixarLinhas(fnPrefix) {
      var lineStart = val.lastIndexOf('\n', start - 1) + 1;
      var lineEnd = val.indexOf('\n', end);
      if (lineEnd === -1) lineEnd = val.length;
      var bloco = val.slice(lineStart, lineEnd);
      var linhas = bloco.split('\n');
      var transformadas = linhas.map(fnPrefix);
      var joined = transformadas.join('\n');
      novoVal = val.slice(0, lineStart) + joined + val.slice(lineEnd);
      novoStart = lineStart;
      novoEnd = lineStart + joined.length;
    }

    if (acao === 'bold') {
      envolver('**', '**', 'negrito');
    } else if (acao === 'italic') {
      envolver('*', '*', 'itálico');
    } else if (acao === 'strike') {
      envolver('~~', '~~', 'tachado');
    } else if (acao === 'code') {
      envolver('`', '`', 'código');
    } else if (acao === 'h1') {
      prefixarLinhas(function (l) {
        return /^#\s+/.test(l) ? l.replace(/^#\s+/, '') : ('# ' + (l.replace(/^#{2,3}\s+/, '') || 'Título'));
      });
    } else if (acao === 'heading') {
      prefixarLinhas(function (l) {
        return /^#{2,3}\s+/.test(l) ? l.replace(/^#{2,3}\s+/, '') : ('## ' + (l.replace(/^#\s+/, '') || 'Subtítulo'));
      });
    } else if (acao === 'ul') {
      prefixarLinhas(function (l) {
        return /^\s*[-*•]\s+/.test(l) ? l.replace(/^\s*[-*•]\s+/, '') : ('- ' + l);
      });
    } else if (acao === 'ol') {
      prefixarLinhas(function (l, i) {
        return /^\s*\d+[.)]\s+/.test(l) ? l.replace(/^\s*\d+[.)]\s+/, '') : ((i + 1) + '. ' + l);
      });
    } else if (acao === 'quote') {
      prefixarLinhas(function (l) {
        return /^>\s?/.test(l) ? l.replace(/^>\s?/, '') : ('> ' + l);
      });
    } else if (acao === 'hr') {
      var sep = (start > 0 && val[start - 1] !== '\n' ? '\n' : '') + '---\n';
      novoVal = val.slice(0, start) + sep + val.slice(end);
      novoStart = novoEnd = start + sep.length;
    } else if (acao === 'br') {
      novoVal = val.slice(0, start) + '\n' + val.slice(end);
      novoStart = novoEnd = start + 1;
    } else {
      return;
    }

    ta.value = novoVal;
    ta.focus();
    if (typeof ta.setSelectionRange === 'function') {
      ta.setSelectionRange(novoStart, novoEnd);
    }
    if (typeof onChange === 'function') onChange();
    else ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function ligarEditorNotas(opts) {
    if (!opts || !opts.textarea) return null;
    var ta = opts.textarea;
    var toolbar = opts.toolbar;
    var preview = opts.preview;
    var toggleBtn = opts.toggleBtn;
    var modoPreview = false;

    function atualizarPreview() {
      if (preview) preview.innerHTML = renderMarkdownNotas(ta.value);
    }

    function setModoPreview(on) {
      modoPreview = !!on;
      if (modoPreview) atualizarPreview();
      ta.hidden = modoPreview;
      if (preview) preview.hidden = !modoPreview;
      if (toolbar) {
        var fmtBtns = toolbar.querySelectorAll('[data-nota-fmt]');
        fmtBtns.forEach(function (b) { b.disabled = modoPreview; });
      }
      if (toggleBtn) {
        toggleBtn.textContent = modoPreview ? 'Editar' : 'Visualizar';
        toggleBtn.setAttribute('aria-pressed', modoPreview ? 'true' : 'false');
      }
    }

    if (toolbar) {
      toolbar.addEventListener('click', function (ev) {
        var btn = ev.target && ev.target.closest ? ev.target.closest('[data-nota-fmt]') : null;
        if (!btn || btn.disabled) return;
        aplicarAcaoNota(ta, btn.getAttribute('data-nota-fmt'));
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        setModoPreview(!modoPreview);
      });
    }

    ta.addEventListener('keydown', function (ev) {
      var mod = ev.ctrlKey || ev.metaKey;
      if (mod && !ev.altKey) {
        var k = String(ev.key || '').toLowerCase();
        if (k === 'b') { ev.preventDefault(); aplicarAcaoNota(ta, 'bold'); return; }
        if (k === 'i') { ev.preventDefault(); aplicarAcaoNota(ta, 'italic'); return; }
      }
      // Enter inteligente em listas (- , 1. , > )
      if (ev.key === 'Enter' && !ev.shiftKey && !mod && !ev.altKey) {
        var pos = ta.selectionStart;
        if (pos !== ta.selectionEnd) return;
        var val = ta.value || '';
        var lineStart = val.lastIndexOf('\n', pos - 1) + 1;
        var line = val.slice(lineStart, pos);
        var mUl = line.match(/^(\s*[-*•]\s+)(.*)$/);
        var mOl = line.match(/^(\s*)(\d+)([.)]\s+)(.*)$/);
        var mQt = line.match(/^(>\s+)(.*)$/);
        if (mUl) {
          ev.preventDefault();
          if (!mUl[2].trim()) {
            ta.value = val.slice(0, lineStart) + val.slice(pos);
            ta.setSelectionRange(lineStart, lineStart);
          } else {
            var insUl = '\n' + mUl[1];
            ta.value = val.slice(0, pos) + insUl + val.slice(pos);
            ta.setSelectionRange(pos + insUl.length, pos + insUl.length);
          }
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (mOl) {
          ev.preventDefault();
          if (!mOl[4].trim()) {
            ta.value = val.slice(0, lineStart) + val.slice(pos);
            ta.setSelectionRange(lineStart, lineStart);
          } else {
            var prox = Number(mOl[2]) + 1;
            var insOl = '\n' + mOl[1] + prox + mOl[3];
            ta.value = val.slice(0, pos) + insOl + val.slice(pos);
            ta.setSelectionRange(pos + insOl.length, pos + insOl.length);
          }
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        } else if (mQt) {
          ev.preventDefault();
          if (!mQt[2].trim()) {
            ta.value = val.slice(0, lineStart) + val.slice(pos);
            ta.setSelectionRange(lineStart, lineStart);
          } else {
            var insQt = '\n> ';
            ta.value = val.slice(0, pos) + insQt + val.slice(pos);
            ta.setSelectionRange(pos + insQt.length, pos + insQt.length);
          }
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    });

    return {
      syncPreview: function () { if (modoPreview) atualizarPreview(); },
      setModoPreview: setModoPreview
    };
  }
