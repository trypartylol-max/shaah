// Google Analytics (Google tag GTM-WDX98KZT, propiedad SHAAH).
// Va en archivo aparte porque la CSP de SHAAH no permite scripts inline.
// Solo en el dominio publicado: no mide localhost (modos local y TEST) ni los tests.
(function () {
  'use strict';
  var host = location.hostname;
  if (host !== 'shaah.dafhq.com' && host !== 'trypartylol-max.github.io') return;
  // Incrustada en otra página no mide: quien visita esa página no aceptó las cookies de SHAAH.
  if (window.top !== window) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'});
  // Google Tag pesa ~180 KB: se pide cuando la app ya se pintó (tras "load" y un momento libre),
  // para que no compita con app.js en la primera carga del móvil.
  function loadTag() {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-WDX98KZT';
    document.head.appendChild(s);
  }
  function whenIdle() {
    if (window.requestIdleCallback) window.requestIdleCallback(loadTag, {timeout: 3000});
    else setTimeout(loadTag, 1500);
  }
  if (document.readyState === 'complete') whenIdle();
  else window.addEventListener('load', whenIdle, {once: true});
})();
