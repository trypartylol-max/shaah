# CLAUDE.md — SHAAH

Guía para sesiones futuras. Está escrita a partir del código en `68032b3` (2026-11-09). Si algo de aquí contradice el código, manda el código: verifícalo con `grep` y corrige este archivo.

## Qué es
PWA de seguimiento de hábitos, en JavaScript puro y sin framework. Cada día puntúa contra el plan vigente ese día y recibe una nota de F a S+. Incluye rutinas con temporizador, Day Log (actividades con hora), Social (personas y combo), Stats e Historial. Datos y login en Supabase (Google, PKCE). Se publica en GitHub Pages: https://trypartylol-max.github.io/shaah/

**El repositorio es público.** No escribas en el código, `docs/`, tests ni mensajes de commit emails, nombres de personas, tokens, rutas de equipos personales ni datos personales. Los detalles internos (entornos, panel del propietario, operación) viven en una guía privada; si te hacen falta, pídeselos al propietario.

## Qué NO es SHAAH (proyectos aparte)
SHAAH es solo SHAAH. Desde el 2026-11-25 estos proyectos viven en sus propios repos (mismo origen `trypartylol-max.github.io`, así que comparten la sesión de Google de Supabase):
- **Cocina** → `trypartylol-max/cocina` (`/cocina/`). `cocina/` aquí es solo una redirección.
- **Escritorio** (lanzador que une las apps) → `trypartylol-max/escritorio` (`/escritorio/`). `escritorio/` aquí es solo una redirección y un service worker que se da de baja.
- **Event Scorecard** → `trypartylol-max/scorecard` (`/scorecard/`). `scorecard/` aquí es solo una redirección (desde el 2026-11-25 sus datos viven en su propia hoja de Google; la tabla `scorecard_events` se borró ese día).
No registres sus cambios en la Bitácora de SHAAH ni los mezcles en PRs de SHAAH.

## Reglas de trabajo
- **Nunca cargues `source/app.js` entero** (6.900 líneas, 530 KB, ~150k tokens). Localiza con `grep -n 'function nombre' source/app.js` y lee con `sed -n 'A,Bp'`. Edita con la herramienta Edit.
- Se edita **solo `source/`** (`app.js`, `app.css`, `index.html`, `performance.js`, `sw-template.js`). Después hay que reconstruir.
- **No edites a mano**: `index.html` de la raíz, `sw.js`, `assets/app.<hash>.js|css`, `assets/performance.<hash>.js`. Los genera el build.
- **Todo el CSS vive en `source/app.css`** (unificado el 2026-11-15; antes había 20 hojas sueltas en `assets/`). Las antiguas hojas son secciones al final del archivo, en su orden de carga original: **el orden importa**, cada sección pisa a las anteriores, así que un estilo nuevo va dentro de la sección que le corresponde (o al final) y no se reordenan secciones sin comprobar el resultado. Cada sección empieza con una regla marcador `shaah-section[name="..."]{}` que no coincide con nada; los tests la usan para apagar una sección (`cssSection` en `tests/browser-helpers.cjs`). No crees hojas CSS nuevas en `assets/`.
- Los scripts sueltos de `assets/` (`aurora-skin.js`, `display-adaptation.js`, `today-mobile-disclosure-*.js`, `history-back-first-click-*.js`, `offline-register.js`) sí se editan a mano; el build les pone `?v=` y SRI.
- `AGENTS.md` manda: al cerrar una entrega significativa y autorizada, registrarla en `docs/bitacora.md` (conector Supabase, sin crear tareas periódicas). **Nunca declares algo publicado sin verificar el despliegue.**
- No modifiques datos de producción, ni migraciones ni `qa/` sin autorización explícita. El proyecto de pruebas es SHAAH-TEST (`qa/supabase/README.md`).

## Build, tests y despliegue
```
python3 scripts/build-production.py     # source/ -> assets/ hasheados, index.html, sw.js
npm ci
npm run test:unit                        # 318 tests, ~5 s, verdes a día 2026-11-18
npm run test:browser                     # Playwright; requiere CHROMIUM_PATH (ver abajo). ~13 min. En verde a 2026-11-15 (314 tests): sin omitidos ni fallos. Entre el 11 y el 15 de noviembre estuvo rota por cambios de diseño publicados sin correrla: corre al menos los archivos de la zona que tocas antes de publicar, y añade el flag de versión nuevo al fixture de tests/helpers.cjs cuando crees una migración `*Once`. Ojo: deja capturas modificadas en docs/ y en la raíz; revierte con git checkout -- docs y borra los .png sueltos de la raíz
SHAAH_SOURCE=source/app.js npm test      # probar el fuente sin reconstruir
```
- Los tests unitarios ejecutan el código real de `app.js` en un `vm` con DOM simulado (`tests/helpers.cjs`, `loadApp()`); sirven para llamar funciones concretas (`calcScore`, `cfgForDate`, `persistDay`…).
- Chromium en este entorno: `CHROMIUM_PATH=/opt/pw-browsers/chromium-1243/chrome-linux*/chrome`.
- Build reproducible: el nombre de `app.<16 hex>.js` es el SHA-256 del contenido. Reconstruir sin cambios no deja diff.
- Desde el 2026-12-31 el build minifica: `app.<hash>.js` sale de terser (`scripts/minify-js.cjs`, sin compress, nombres globales y de funciones intactos, comillas originales: `qa/supabase/guard.cjs` busca literales) y `app.<hash>.css` de un minificador propio que solo quita comentarios y espacios (conserva los marcadores `shaah-section[...]{}`). Por eso `tests/helpers.cjs` lee `source/app.js` por defecto. Para probar el build: `SHAAH_SOURCE=assets/app.<hash>.js` (añade un salto de línea antes del `boot();` final, que el harness busca como `\nboot();`).
- Las fuentes (@font-face) están al inicio de `source/app.css`; `index.html` precarga Bebas Neue 400 y DM Sans 400. `assets/fonts.*.css` ya no se carga (queda para cachés viejas).
- Despliegue: GitHub Pages sirve la raíz de `main` (workflow automático "pages build and deployment", ~2 min tras el merge; `gh api repos/trypartylol-max/shaah/actions/runs`). `gh` solo funciona por REST (`gh api`), no GraphQL (`gh pr view` falla). Verificar = comparar `index.html`, `sw.js` y cada archivo de `assets/` referenciado contra lo publicado. Desde el shell `github.io` está bloqueado; se hace con `fetch` + `crypto.subtle` desde el navegador integrado (pedir acceso al sitio). El 2026-11-09 coincidían los 31 archivos.
- `git clone` de GitHub por HTTPS funciona desde el shell. Supabase y `github.io` no.

## Cómo se publica
El propietario revisa los cambios **antes** de publicarlos. No hagas merge a `main` de un cambio visible o de comportamiento sin su OK explícito ("publica"). Los cambios sin efecto visible (docs, tests, limpieza) pueden publicarse directamente.
- Rama → tests → build → revisión del propietario → PR → merge → verificar lo publicado → registrar en la Bitácora.
- Prueba los cambios de puntuación, persistencia, sincronización o migraciones con datos ficticios, nunca con cuentas reales.

## Mapa de `source/app.js` (las líneas se mueven; usa grep)
| Zona | Dónde buscar |
|---|---|
| Cliente Supabase y constantes | líneas 1-25 (`SUPABASE_URL`, clave `anon`, `sb`) |
| Pieles y layout (4 pieles + Pro) | `applySkin`, `setSkin`, `setLayout`, `SKINS` |
| Day Log (actividades con hora) | `dayLog*` (466-950), `renderDayLogTab` |
| Bienvenida / tour / perfil "starter" | `arrival*`, `starter*`, `TOUR` |
| Configuración por defecto | `DEFAULT_CFG`, `LEGACY_CFG` |
| Acciones de UI permitidas (CSP) | `UI_ACTIONS`, `ui()`, `uiDispatch` |
| Puntuación por época | `cfgForDate`, `levelsFor`, `modePts`, `subsFor`, `calcScore`, `GRADE`, `nextMove` |
| Modo Work/Vacation | `travelMode`, `applyTravelMode`, `restoreLiveTravelMode` |
| Migraciones al cargar (`loadAccountRows`) | `ensureBaseline`, `widenBaseline`, `addFamilyOnce`, `addJunkFoodOnce`, `rebalanceOnce`, `runShaahSocialCoreMigration`. Reparación manual de historial (solo si la config de la cuenta tiene `repairWorkReturn2026: true`): `ensureWorkReturn2026`, `history*` |
| Persistencia de días | `persistDay`, `queueOfflineDay`, `sendDayItem`, `flushOfflineQueue` |
| Sincronización de configuración | `saveCfg`, `queueCfgSave`, `flushCfgSaves`, `mergeCfg`, `bak*` |
| Carga y Realtime | `loadAll`, `loadAccountRows`, `rowToState`, `subscribeRealtime` |
| Rutinas y temporizador | `startRoutine`, `advanceSession`, `*RoutineCloud`, `writeRoutineRecord` |
| Social y personas | `peopleStatus`, `toggleSub`, `social*`, `comboBlock` |
| Work por hitos (₪) | `workMilestone*`, `workPhase*`, `workWeeklyCash` |
| Pantallas | `renderToday`, `renderDayLogTab`, `renderSocial`, `renderStats`, `renderHistory`, `renderSettings` |
| Auth y arranque | `signIn`, `signOut`, `boot`, `activateAccountSession` |
| Textos EN/ES | `interfaceMessages` (`interfaceText(clave)`), `interfaceCopies` (`interfaceCopy("texto en inglés")`) |

## Modelo de datos (Supabase)
Una sola tabla `public.day_logs(id, created_at, date text, data jsonb, user_id, settings_revision)` con `UNIQUE(user_id, date)`. La columna `date` multiplexa varios tipos de fila:
- `YYYY-MM-DD`: un día. `data = {score, grade, l1, l2, l3, done, max, pct, _checks, _social, _people, _note, _daylog}`. Las claves con `_` son la fuente; las demás son un resumen.
- `settings`: `data._cfg` = configuración completa. Solo se escribe con la RPC `shaah_save_settings_v1(p_expected_revision, p_data)` (control de revisión, historial de 50 versiones en `shaah_private`). Los INSERT/UPDATE/DELETE directos sobre `settings` están denegados por políticas restrictivas.
- `cfgbak`: anillo de copias de configuración (upsert directo, con debounce).
- `routine:<id>`: estado compartido de una rutina entre dispositivos.
RLS: solo el propietario (`auth.uid() = user_id`). La clave `anon` embebida es pública por diseño. Las migraciones del repo (`supabase/`) describen el esquema previsto; no se pudo contrastar con la base real.

## Puntuación (resumen verificado)
- `checks[id]` es `true`, `false` o `0.5` ("light"). `0.5` solo se usa en hábitos de rutina y en `work`/`sleep` (`halfCreditItem`). `doneFrac()` lo convierte en fracción.
- Puntos de un hábito = `round(pts × fracción)`. El máximo del día es la suma de `pts` de los hábitos activos esa época.
- Combo social: si el hábito `social` está marcado, vale la suma de `p` de las partes marcadas; si no hay ninguna parte marcada, vale el total.
- Notas por porcentaje: S+ ≥95, S ≥85, A ≥72, B ≥45, C ≥30, D ≥15, F debajo. `GRADE(score, max)`.
- Racha: días consecutivos con ≥30 % (`STREAK_MIN`). Hoy sin marcar no la rompe.
- Configuración por defecto: máximo 112 (con `nofap` apagado). Cada cuenta puede usar otra configuración y otros máximos; no asumas un número fijo.

## Línea de tiempo de configuración (lo más delicado)
- Cada día se puntúa con la **época** (`CFG.log[]`, ordenada por `from`) vigente ese día. Cambiar el plan crea una época nueva desde hoy y nunca reescribe el pasado.
- El modo Work/Vacation es por época. En Vacation `work` queda fuera y los puntos salen de `pVacation`. Hoy se rige por el interruptor vivo (`CFG.travel.mode`); los días pasados por su época.
- `cfgForDate` cachea los días pasados en `_dayCfgCache`; `applyCfg()` la vacía.
- `CFG.workMilestones[]`: hitos de Work (importes en ₪ y puntos), con vigencia desde mañana.

## Invariantes que no se deben romper
1. `applyCfg()` solo se llama desde `boot()` y desde funciones ya en ejecución. Nada debe ejecutarse en el nivel superior del script (provocó un error TDZ el 13/09).
2. Toda escritura asíncrona comprueba `USER?.id === owner && _syncEpoch === epoch` antes y después del `await`.
3. Mientras un día tiene `_pending[key]`, un eco de Realtime **no** lo pisa (`rowToState`).
4. `settings` solo por la RPC. Nunca `upsert` directo ni filtros JSONB en la URL.
5. `saveCfg()` guarda copias de seguridad en cada llamada; las preferencias de interfaz (plegado de niveles, etc.) van por `saveCfgPref()`, que no las consume.
6. Un `settings` entrante sin `log` o con `log` más corto no puede borrar la historia (`rowToState` conserva el `log` previo).
7. `renderToday` sirve HOY y la edición de días pasados; `comboBlock` sirve también la pestaña Social. Una condición pensada para hoy se rompe en días pasados: revisar siempre ese caso.
8. CSP estricta: nada de `onclick=`, `style=` inline ni scripts inline. Los eventos van por `ui('click','accion',…args)` y la acción debe existir en `UI_ACTIONS`; los estilos por `uiStyle(...)`. Todo texto de usuario pasa por `esc()`.
9. `interfaceCopy("texto")` lanza `TypeError` si el texto no está en `interfaceCopies`; al añadir un texto, añade la entrada EN/ES. Los idiomas activos son `en` y `es` (las tablas traen una tercera columna sin usar).
10. Ya no quedan funciones declaradas dos veces (se retiraron las copias muertas de `settingsPeople`, `locationAdd` y `locationRename`). Si aparece un duplicado, gana la última declaración: edita esa.

## Modo demo (`?demo`, desde 2026-12-20)
Para enseñar SHAAH sin cuenta (por ejemplo en un CV): `https://trypartylol-max.github.io/shaah/?demo`. La pantalla de login también enlaza a él.
- `assets/demo-mode.js` (editado a mano, versionado y con SRI por el build) se carga entre el SDK de Supabase y `app.js`. Sin `?demo` ni la marca `shaah_demo_mode` en el `sessionStorage` de la pestaña no hace nada.
- En demo sustituye `window.supabase.createClient` por un cliente local en memoria (mismo contrato que el doble de `tests/browser-helpers.cjs`) y cambia `localStorage`/`sessionStorage` por almacenes en memoria: no lee ni escribe Supabase, tokens ni la caché real. Recargar empieza una demo nueva.
- Los datos se generan al primer acceso a partir de `DEFAULT_CFG` por el camino normal de una cuenta (corren sus migraciones, así que Hoy sale con el diseño actual "Core"); `junkV: 1` evita que `addJunkFoodOnce` duplique "No Junk Food". 5 meses de historial con tendencia al alza, contactos ficticios y Day Log en los últimos días. Usa `cfgCopy`, `todayKey` y `dayShift` de `app.js`.
- Ojo (no es de la demo): con un plan de cuenta nueva (`starterBuild('full')`) la tarjeta de rutinas de Hoy sale sin estilo, porque sus reglas solo existen bajo `.sf-today-v27` (diseño Core).
- La marca de pestaña existe porque `boot()` borra la query (`history.replaceState`) en cuanto hay sesión. El botón "Start for real" del aviso (antes "Exit") y "Sign out" la quitan y vuelven a `./`.
- Tests: `tests/demo-mode-regression.test.cjs`.

## Recordatorio diario (Web Push, desde 2026-11-17)
Opcional y por dispositivo: apagado hasta que la persona lo activa en Settings → Account & data (junto al globo del icono). En iPhone solo aparece dentro de la app instalada.
- **Cliente** (`push*` en `source/app.js`): pide permiso, suscribe el dispositivo con la clave pública VAPID (`PUSH_PUBLIC_KEY`) y llama a la RPC `shaah_push_subscribe` con hora, zona (`dayLogTz()`) e idioma. La preferencia local `shaah_push_<uid>` solo recuerda si está activo y la hora. `pushResync()` refresca la suscripción una vez por sesión. El service worker (`source/sw-template.js`) muestra la notificación y al tocarla abre o enfoca la app.
- **Servidor**: `supabase/migrations/20261117120000_push_reminders.sql` y la función `push-reminders`. Cada persona solo lee sus propias suscripciones.
- Los secretos nunca van en el repo. Si se rotan las claves VAPID hay que actualizar `PUSH_PUBLIC_KEY` y todas las suscripciones dejan de valer.

## Conectar mi IA (conector MCP con la cuenta de SHAAH)
Settings → Connect my AI (`ai*` en `source/app.js`) muestra una dirección única y pública, `…/functions/v1/shaah-mcp`. La IA recibe un 401, descubre Supabase Auth (servidor OAuth 2.1) y manda a la persona a `connect-ai.html`, que pide permiso.
- **`connect-ai.html` + `assets/connect-ai.js`** (editados a mano, fuera del build): usan la misma sesión que la app. Sin sesión, guardan la solicitud en `sessionStorage` (`shaah_connect_ai`, 10 min) y mandan a `./`; `connectAiResume()` vuelve tras el login. El nombre de la IA lo pone ella misma: siempre como texto y siempre con el dominio de destino a la vista.
- **`supabase/functions/shaah-mcp/auth.ts`**: acepta el token OAuth (validado con `auth.getUser`, y solo si lleva `client_id`) o un link personal antiguo (`shm_…`), que sigue funcionando hasta que se anula.
- **Candado**: un token OAuth de Supabase tiene los mismos permisos que la sesión de la persona. La migración `20261226160000_oauth_clients_only_through_mcp.sql` lo bloquea en la Data API (`pgrst.db_pre_request`) y en RLS. Aplícala **antes** de encender el servidor OAuth. Toda función Edge nueva que acepte el JWT del usuario debe rechazar los que lleven `client_id` (como `delete-account`).
- Pasos para encenderlo: `supabase/functions/shaah-mcp/README.md`. Tests: `tests/connect-ai-browser.test.cjs`, `tests/shaah-mcp-auth-regression.test.cjs`, `supabase/tests/oauth_clients_test.sql`.

## Panel del propietario (`control/`)
Página independiente y privada. No la cambies sin que el propietario lo pida. La seguridad está en el servidor, no en el cliente. Si cambias su script inline, recalcula el hash de la CSP; si actualizas el SDK, el `integrity`.

## Cosas conocidas
- No queda ningún test de navegador omitido. (El dock se oculta a propósito durante el arranque, `#nav.boot-nav`; su test lo comprueba.) Se eliminaron la suite de Glow y la de paridad CSP (comparaban contra builds congelados) y se reactivaron el resto con los valores actuales. Ojo: el panel "Pro shortcuts" va oculto en el DOM de todos los skins y duplica la nota y la tarjeta Work, así que en los tests usa selectores con `:visible`.
- El botón Collapse All / Expand All de Hoy cubre Core, niveles 1-3, Social combo y la nota; el anillo y el Day Log quedan fuera (`TODAY_ALL_EXCLUDED`).
- `assets/` conserva solo el build actual y los `app.*` antiguos que usan los tests (fixtures `production-*`; limpiados el 2026-11-10). El build no limpia los antiguos: al publicar uno nuevo, borra el anterior salvo que algún test lo use (`grep -r app.<hash> tests`).
- La carga de cuenta (`readAccountRows`) y `reconcileDeletedDays` leen `day_logs` por páginas de 500 filas (`readAllDayLogs`), así que el tope de 1000 filas de PostgREST ya no rompe la carga. Desde el 2026-12-31 la carga de cuenta excluye la fila `cfgbak` (`neq`): `bakFetchIfEmpty` la lee aparte si el dispositivo no tiene copias y `bakBefore` la vuelve a leer y une antes de subir. Los simuladores de `tests/` (y el cliente de `assets/demo-mode.js`) deben soportar `order`, `range` y `neq`.
- El respaldo de Realtime de las rutinas (`_routinePoll`) consulta cada 5 s solo con una rutina abierta o cambios pendientes; si no, cada 60 s.
