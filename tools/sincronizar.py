"""Copia o núcleo desta calculadora para as irmãs que estão na mesma pasta.

Uso (de dentro de uma calculadora, depois de mexer em algo do núcleo):
  python tools/sincronizar.py            mostra o que mudaria
  python tools/sincronizar.py --aplicar  copia, apaga o que sobrou e remonta o index.html de cada irmã

O núcleo é igual em todas: src/core/, tests/nucleo.test.js e os arquivos comuns de tools/.
O tests/nucleo.test.js falha se alguma cópia divergir.
"""
import shutil
import subprocess
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PASTAS = ["src/core"]
SOLTOS = ["tests/nucleo.test.js", "tools/sincronizar.py", "tools/marcas.js", "tools/navegador.js"]


def conteudo(p: Path) -> bytes:
    return p.read_bytes().replace(b"\r\n", b"\n")


def planejar(irma: Path):
    copiar, apagar = [], []
    for pasta in PASTAS:
        aqui, la = RAIZ / pasta, irma / pasta
        for f in sorted(aqui.iterdir()):
            if f.is_file() and (not (la / f.name).exists() or conteudo(la / f.name) != conteudo(f)):
                copiar.append((f, la / f.name))
        if la.exists():
            apagar += [f for f in sorted(la.iterdir()) if f.is_file() and not (aqui / f.name).exists()]
    for rel in SOLTOS:
        f, alvo = RAIZ / rel, irma / rel
        if f.exists() and (not alvo.exists() or conteudo(alvo) != conteudo(f)):
            copiar.append((f, alvo))
    return copiar, apagar


def main():
    aplicar = "--aplicar" in sys.argv
    irmas = [d for d in sorted(RAIZ.parent.iterdir()) if d != RAIZ and d.name.startswith("calculadora-") and (d / "src" / "core").is_dir()]
    if not irmas:
        print("Nenhuma calculadora irmã na pasta ao lado.")
        return
    for irma in irmas:
        copiar, apagar = planejar(irma)
        print(f"{irma.name}: {len(copiar)} para copiar, {len(apagar)} para apagar")
        for origem, alvo in copiar:
            print("  copia", alvo.relative_to(irma))
        for f in apagar:
            print("  apaga", f.relative_to(irma))
        if aplicar and (copiar or apagar):
            for origem, alvo in copiar:
                alvo.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(origem, alvo)
            for f in apagar:
                f.unlink()
            if (irma / "build.py").exists():
                subprocess.run([sys.executable, "build.py"], cwd=irma, check=True)
    if not aplicar:
        print("Nada foi alterado. Rode com --aplicar para copiar.")


if __name__ == "__main__":
    main()
