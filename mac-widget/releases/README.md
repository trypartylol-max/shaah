# Release staging — SHAAH Today

The production release channel stays disabled until the actual ZIP is hosted and checked.

## 0.6.4 (31 dic 2026, instalación manual)

- Package: `SHAAH-TODAY-v0.6.4-RELEASE.zip`
- SHA-256: `accb1e30e073cbf36b05af88e228dda88e94d5ca54fc33470ae11ce5f58dfdb4`
- Changes: `fetch.py` reutiliza la sesión de acceso (~1 h, guardada en el Llavero como `shaah-today-access`) en vez de renovarla en cada lectura; si una lectura da 401/403, la renueva una vez y repite. `live_agent.py`: respaldo cada 5 min (antes 90 s); Realtime sigue avisando al instante.
- Motivo: la versión anterior pedía una sesión nueva cada ~16 s (~5.500 al día) y llenaba `auth.refresh_tokens`.
- Tested: Python compile; prueba con dobles (5 lecturas = 1 renovación; renueva al acercarse la caducidad y con `force`).
- Not tested: en el Mac real.

## Candidate 0.6.3 (not published)

- Package: `SHAAH-TODAY-v0.6.3-RELEASE.zip`
- SHA-256: `235021a13f411659bc659d1b0f68714ea688962673804077d35d159d396edb11`
- Changes: correct manifest path to `/shaah/mac-widget/manifest.json`, fix missing `update-config.json` crash, ship disabled opt-in template, avoid scheduling update checks by default.
- Tested: Python compile, ZIP structure and ZIP CRC.
- Not tested: production Google OAuth session, Supabase Realtime, scoring parity, macOS notifications.

Do **not** publish a stable `manifest.json` referring to this candidate until the release ZIP is present at `mac-widget/releases/SHAAH-TODAY-v0.6.3-RELEASE.zip` and SHA-256 matches after HTTPS download.

Future publishing steps: upload binary release to this directory, verify GitHub Pages, then publish manifest **last**, configure optional 72-hour notifications. No automatic download or install.
