# Sitio público de SHAAH (dominio propio)

Página principal y política de privacidad para la verificación OAuth de Google
(correo del 3 de diciembre de 2026: no se aceptan en un subdominio de terceros
como `github.io`). La app sigue en `trypartylol-max.github.io/shaah`: no se
mueve para no romper la app de Android (assetlinks en ese origen), la sesión
compartida con Cocina y Escritorio ni las instalaciones de la PWA.

- `index.html`: qué es SHAAH, por qué pide entrar con Google y enlace a la app.
- `privacy.html`: copia de `../privacy.html` con enlaces absolutos a la app.
  Si cambia la política, actualiza las dos.

La app solo pide los permisos básicos de Google (correo, nombre, id), así que la
revisión es de marca, sin auditoría de permisos sensibles.

## Dominio: shaah.dafhq.com
Dominio general `dafhq.com` (comprado en Porkbun el 21 dic 2026), una app por
subdominio. SHAAH: `https://shaah.dafhq.com/`. El archivo `CNAME` de esta
carpeta ya lo indica.

Esta carpeta se publica desde un repo aparte (GitHub Pages solo admite un
dominio propio por repo, y poner uno en este repo movería la app entera).

## Pasos
1. Repo nuevo público (ej. `trypartylol-max/shaah-web`) con el contenido de
   esta carpeta en la raíz de `main`, incluido `CNAME`.
2. GitHub → ese repo → Settings → Pages: Source "Deploy from a branch",
   `main` / `(root)`. Custom domain: `shaah.dafhq.com`. Cuando el DNS
   responda, activar "Enforce HTTPS".
3. Porkbun → dafhq.com → DNS:
   - Añadir: tipo `CNAME`, host `shaah`, respuesta `trypartylol-max.github.io`.
   - Borrar el registro `CNAME` con host `*` (comodín de aparcamiento), si existe.
4. Google Search Console → Añadir propiedad → "Dominio" → `dafhq.com`.
   Copiar el valor TXT y en Porkbun añadir: tipo `TXT`, host vacío, respuesta
   ese valor. Volver y pulsar Verificar. Usar la misma cuenta de Google que es
   propietaria del proyecto de Cloud.
5. Google Cloud Console → Google Auth Platform → Branding:
   - Página principal: `https://shaah.dafhq.com/`
   - Política de privacidad: `https://shaah.dafhq.com/privacy.html`
   - Dominios autorizados: añadir `dafhq.com`.
   Guardar.
6. Responder al correo de Google (borrador en `reply-to-google.txt`).
