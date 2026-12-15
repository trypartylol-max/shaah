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

## Pasos (los hace el propietario)
1. Elegir y comprar un dominio (ej. `shaah.app`).
2. Publicar esta carpeta en ese dominio. Opción simple: un repo nuevo solo con
   estos archivos + un `CNAME` con el dominio, GitHub Pages activado, y en el
   registrador los registros DNS de GitHub Pages
   (https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site).
   Activar "Enforce HTTPS".
3. Verificar el dominio en Google Search Console con la misma cuenta de Google
   que es propietaria del proyecto de Cloud (registro TXT en el DNS).
4. Google Cloud Console → Google Auth Platform → Branding:
   - Página principal: `https://DOMINIO/`
   - Política de privacidad: `https://DOMINIO/privacy.html`
   - Dominios autorizados: añadir `DOMINIO`.
   Guardar y "Submit for verification" si lo pide.
5. Responder al correo de Google confirmando los tres puntos.
