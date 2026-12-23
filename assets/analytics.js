// Google Analytics (Google tag GTM-TQ3QJR78, propiedad Dafhq).
// Va en archivo aparte porque la CSP de SHAAH no permite scripts inline.
// Solo en el dominio publicado: no mide localhost (modos local y TEST) ni los tests.
(function () {
  'use strict';
  var host = location.hostname;
  if (host !== 'shaah.dafhq.com' && host !== 'trypartylol-max.github.io') return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-TQ3QJR78';
  document.head.appendChild(s);
})();
