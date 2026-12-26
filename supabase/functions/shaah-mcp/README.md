# shaah-mcp — conector MCP de SHAAH

Servidor MCP (transporte Streamable HTTP, sin estado) para que un asistente de IA lea y anote días de SHAAH.

- Herramientas: `shaah_get_day`, `shaah_set_habits`, `shaah_log_income`, `shaah_log_sleep`, `shaah_set_social`, `shaah_set_note`, `shaah_history`.
- `logic.ts` replica las reglas de puntuación de `source/app.js` (`cfgForDate`, `calcScore`, hitos de Work, eventos de despertar/dormir). Si cambian allí, cambian aquí.
- Nunca escribe la fila `settings`. Solo filas de día (`YYYY-MM-DD`) de la cuenta del enlace.
- Ingresos: el importe se reparte en el hito más alto alcanzado (`_checks.work`) más el resto como Work extra (`_workCash`), que es lo que lee Plata (`plata26_work_days`).
- Acceso con cuenta: dirección única `https://<proyecto>.supabase.co/functions/v1/shaah-mcp`. Sin token responde 401 con `WWW-Authenticate`, que lleva a `…/shaah-mcp/oauth-protected-resource` y de ahí a Supabase Auth.
- Acceso con link personal (antiguo): token aleatorio (`shm_…`) al final de la URL; su SHA-256 vive en `shaah_private.mcp_links`. Un link anulado responde 401 sin ofrecer login.
- Despliegue: `verify_jwt = false` (la función hace su propia autenticación).

## Encender el acceso con cuenta (en este orden)
1. Aplicar `supabase/migrations/20261226160000_oauth_clients_only_through_mcp.sql`.
2. Desplegar `delete-account` y `shaah-mcp`.
3. Publicar el sitio (`connect-ai.html` debe responder).
4. Panel de Supabase → Authentication → OAuth Server: encender, Authorization Path hacia `connect-ai.html` y permitir Dynamic OAuth Apps. La URL final es Site URL + path, y su origen debe ser el mismo donde vive la app.
5. Probar con Claude: conectar, leer el día, desconectar desde Ajustes y comprobar que deja de tener acceso.

Para apagarlo: desactivar el servidor OAuth. Los links personales no dependen de él.
