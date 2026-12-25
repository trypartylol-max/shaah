# shaah-mcp — conector MCP de SHAAH

Servidor MCP (transporte Streamable HTTP, sin estado) para que un asistente de IA lea y anote días de SHAAH.

- Herramientas: `shaah_get_day`, `shaah_set_habits`, `shaah_log_income`, `shaah_log_sleep`, `shaah_set_social`, `shaah_set_note`, `shaah_history`.
- `logic.ts` replica las reglas de puntuación de `source/app.js` (`cfgForDate`, `calcScore`, hitos de Work, eventos de despertar/dormir). Si cambian allí, cambian aquí.
- Nunca escribe la fila `settings`. Solo filas de día (`YYYY-MM-DD`) de la cuenta del enlace.
- Ingresos: el importe se reparte en el hito más alto alcanzado (`_checks.work`) más el resto como Work extra (`_workCash`), que es lo que lee Plata (`plata26_work_days`).
- Acceso: cada enlace es un token aleatorio (`shm_…`) cuyo SHA-256 vive en `shaah_private.mcp_links` (migración `20261225120000_mcp_links.sql`). La URL del conector es `https://<proyecto>.supabase.co/functions/v1/shaah-mcp/<token>`. `shaah_mcp_create_link()` y `shaah_mcp_revoke_links()` dejan a cada persona crear y anular sus propios enlaces.
- Despliegue: `verify_jwt = false` (la función hace su propia autenticación).
