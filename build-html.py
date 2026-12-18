#!/usr/bin/env python3
"""Empaqueta Sala Esmeralda (www/) en un unico archivo SalaEsmeralda.html
autocontenido que funciona con doble clic (file://) en cualquier PC sin servidor."""

import base64
import json
import os
import posixpath
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WWW = ROOT / "www"
DIST = ROOT / "dist"
OUT_DIST = DIST / "SalaEsmeralda.html"
OUT_DOWNLOADS = Path.home() / "Descargas" / "SalaEsmeralda.html"

IMPORT_RE = re.compile(
    r"""(?P<prefix>(?:import|export)\s+[^'"]*?from\s*|import\s*\(\s*)(?P<q>["'])(?P<spec>\.\.?/[^"']+\.js)(?P=q)"""
)


def b64_data_uri(path: Path, mime: str) -> str:
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"


def resolve_rel(module_id: str, spec: str) -> str:
    base_dir = posixpath.dirname(module_id)
    return posixpath.normpath(posixpath.join(base_dir, spec))


def collect_modules(entry: str, logo_uri: str) -> tuple[list[str], dict[str, str], dict[str, list[tuple[str, str]]]]:
    visited: set[str] = set()
    order: list[str] = []
    sources: dict[str, str] = {}
    deps_map: dict[str, list[tuple[str, str]]] = {}

    def visit(mod_id: str) -> None:
        if mod_id in visited:
            return
        visited.add(mod_id)
        path = WWW / mod_id
        src = path.read_text(encoding="utf-8")
        if "assets/logo-sala-esmeralda.png" in src:
            src = src.replace("assets/logo-sala-esmeralda.png", logo_uri)

        mod_deps: list[tuple[str, str]] = []
        seen_specs: set[str] = set()
        for m in IMPORT_RE.finditer(src):
            spec = m.group("spec")
            target = resolve_rel(mod_id, spec)
            if spec not in seen_specs:
                seen_specs.add(spec)
                mod_deps.append((spec, target))
            visit(target)

        sources[mod_id] = src
        deps_map[mod_id] = mod_deps
        order.append(mod_id)

    visit(entry)
    return order, sources, deps_map


def inline_css(css_text: str) -> str:
    def repl(m: re.Match) -> str:
        rel = m.group(1)
        font_path = WWW / rel
        if not font_path.exists():
            return m.group(0)
        uri = b64_data_uri(font_path, "font/woff2")
        return f'url("{uri}")'

    return re.sub(r'url\(["\']?(fonts/[^"\')]+)["\']?\)', repl, css_text)


def build() -> None:
    DIST.mkdir(parents=True, exist_ok=True)
    html = (WWW / "index.html").read_text(encoding="utf-8")
    css = inline_css((WWW / "style.css").read_text(encoding="utf-8"))
    logo_uri = b64_data_uri(WWW / "assets" / "logo-sala-esmeralda.png", "image/png")

    order, sources, deps_map = collect_modules("app.js", logo_uri)

    # Reemplazar <link rel="icon">, <img> y <link rel="stylesheet">
    html = html.replace("assets/logo-sala-esmeralda.png", logo_uri)
    html = html.replace(
        '<link rel="stylesheet" href="style.css">',
        f"<style>\n{css}\n</style>",
    )

    payload = {
        "order": order,
        "deps": deps_map,
        "sources": sources,
    }
    # Evitar cierre prematuro de <script> en literales HTML/JS
    payload_json = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")

    bootstrap = f"""<script>
(function () {{
  const BUNDLE = {payload_json};
  const urls = Object.create(null);

  for (const id of BUNDLE.order) {{
    let src = BUNDLE.sources[id];
    const deps = BUNDLE.deps[id] || [];
    for (const [spec, target] of deps) {{
      const targetUrl = urls[target];
      src = src.split('"' + spec + '"').join('"' + targetUrl + '"');
      src = src.split("'" + spec + "'").join("'" + targetUrl + "'");
    }}
    const blob = new Blob([src], {{ type: "text/javascript" }});
    urls[id] = URL.createObjectURL(blob);
  }}

  import(urls["app.js"]).catch(function (err) {{
    console.error("Error cargando Sala Esmeralda:", err);
    document.body.innerHTML =
      '<div style="padding:24px;font-family:system-ui,sans-serif;max-width:480px;margin:40px auto">' +
      '<h2>No se pudo iniciar Sala Esmeralda</h2>' +
      '<p>Proba abrir este archivo con Chrome, Edge, Brave o Firefox actualizado.</p>' +
      '<pre style="white-space:pre-wrap;font-size:12px;opacity:.75">' + String(err) + '</pre></div>';
  }});
}})();
</script>"""

    html = html.replace('<script type="module" src="app.js"></script>', bootstrap)
    OUT_DIST.write_text(html, encoding="utf-8")
    shutil.copy2(OUT_DIST, OUT_DOWNLOADS)

    size_kb = OUT_DIST.stat().st_size / 1024
    print(f"OK: {len(order)} modulos empaquetados -> {OUT_DIST} ({size_kb:.1f} KB)")
    print(f"Copia lista en: {OUT_DOWNLOADS}")


if __name__ == "__main__":
    build()
