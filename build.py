"""Empacota src/ em um único index.html (GitHub Pages + uso offline por duplo-clique).

Uso:
  python build.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

# Mesma ordem de camadas das calculadoras:
#   data/   catálogos do livro (sem lógica)
#   core/   igual em todas as calculadoras; não edite aqui, edite numa delas e rode tools/sincronizar.py
#   regras/ contas puras sobre o estado; são estas que os testes chamam
#   ui/     cada aba lê a tela, chama regras/ e desenha o resultado
APP_PARTS = [
    SRC / "core" / "ramos.js",
    SRC / "data" / "novidades.js",
    SRC / "data" / "invocador.js",
    SRC / "core" / "util.js",
    SRC / "core" / "icones.js",
    SRC / "core" / "rolador.js",
    SRC / "core" / "movimento.js",
    SRC / "regras" / "estado.js",
    SRC / "regras" / "invocador.js",
    SRC / "regras" / "ficha.js",
    SRC / "regras" / "mesas.js",
    SRC / "core" / "combo.js",
    SRC / "core" / "campo-moeda.js",
    SRC / "core" / "menu-sel.js",
    SRC / "core" / "notas-md.js",
    SRC / "ui" / "app.js",
    SRC / "ui" / "ficha.js",
    SRC / "ui" / "guia.js",
    SRC / "ui" / "particulas.js",
    SRC / "ui" / "extras.js",
    SRC / "core" / "novidades.js",
]

# CSS: cores da classe, telas do app e o bloco igual em todas (core/comum.css)
CSS_PARTS = ["tema.css", "styles.css", "core/comum.css"]


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def build() -> Path:
    template = read(SRC / "template.html")
    out = (
        template
        .replace("/* {{STYLES}} */", "".join(read(SRC / p) for p in CSS_PARTS), 1)
        .replace("/* {{APP_JS}} */", "\n".join(read(p).rstrip("\n") for p in APP_PARTS), 1)
        .replace("/* {{CONTROLES_JS}} */", read(SRC / "core" / "controles.js").rstrip("\n"), 1)
        .replace("/* {{TEMA_JS}} */", read(SRC / "core" / "tema.js").rstrip("\n"), 1)
    )
    for marker in ("{{STYLES}}", "{{APP_JS}}", "{{CONTROLES_JS}}", "{{TEMA_JS}}"):
        if marker in out:
            raise RuntimeError(f"Placeholder não substituído: {marker}")

    target = ROOT / "index.html"
    target.write_text(out, encoding="utf-8", newline="\n")
    print(f"Gerado: {target} ({target.stat().st_size:,} bytes, {out.count(chr(10)) + 1} linhas)")
    return target


if __name__ == "__main__":
    build()
