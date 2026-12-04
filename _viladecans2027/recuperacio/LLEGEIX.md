# Recuperació de l'espai Profiles

`pagina-2026-12-02.html` és una còpia exacta de la pàgina publicada el 02/12/2026 (commit `6f7a8af`), **xifrada** amb la
contrasenya del simulador. És la darrera compilada amb `private/perfils-29n.json`. Ja era pública a l'historial del
repositori: copiar-la aquí no exposa res de nou.

`scripts/perfils.mjs` (s'executa abans de cada `npm run build`) la desxifra amb la contrasenya de l'entorn (`PW` o el secret
`PW_VILADECANS` de GitHub), n'extreu les dades de Profiles i les desa a `private/` (fora del repositori). Primer prova la
pàgina publicada actual, de manera que cada nova publicació torna a portar les dades.

Si es canvia la contrasenya del simulador: abans de canviar el secret, publica una vegada amb la contrasenya antiga i
conserva aquesta còpia; o bé desa el fitxer `private/perfils-29n.json` en local.
