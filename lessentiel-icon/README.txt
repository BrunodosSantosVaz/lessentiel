L'Essentiel — ícone (Livro aberto)

Pastas: dark/ (fundo escuro) e light/ (fundo claro). Cada uma tem PNGs em 16, 19, 32, 38, 48, 96 e 128 px e o SVG original.

Uso no manifest.json (Chrome, Edge, Firefox – Manifest V3):

"icons": {
  "16": "icons/icon-16.png",
  "32": "icons/icon-32.png",
  "48": "icons/icon-48.png",
  "128": "icons/icon-128.png"
},
"action": {
  "default_icon": {
    "16": "icons/icon-16.png",
    "19": "icons/icon-19.png",
    "32": "icons/icon-32.png",
    "38": "icons/icon-38.png"
  }
}

96 px é usado pela Firefox Add-ons; 128 px pela Chrome Web Store.
