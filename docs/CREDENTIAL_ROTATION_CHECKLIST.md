# Rotación manual de credenciales

Quitar un secreto del código actual no lo invalida. Sigue en el historial de Git y en cualquier copia que ya se haya desplegado o clonado. No reescribas el historial sin una decisión explícita. No pegues los valores antiguos en tickets, chats ni en este archivo.

El escáner `physio-app/scripts/scan_secrets.py` revisa los archivos que Git sigue vigilando. No llama a ningún proveedor.

## 🔴 Hacer primero

1. **Contraseña SMTP de Brevo** (`MAIL_PASSWORD`), que estaba escrita en scripts y en documentación de despliegue.
   - Servicio: Brevo (SMTP `smtp-relay.brevo.com`).
   - En Brevo: SMTP y API → claves SMTP → revocar la clave expuesta → crear otra.
   - Guardarla solo en las variables de Railway (o del host que envíe el correo clínico), con el nombre `MAIL_PASSWORD`.
   - El usuario SMTP va en `MAIL_USERNAME`. No lo vuelvas a escribir en el repositorio.

2. **Contraseña de la base de Supabase**, que estaba dentro de una URL en `migrar_treatment.py` y `migrar_sqlite_a_supabase.py`.
   - Servicio: Supabase, pooler en `eu-central-1`.
   - En el proyecto de Supabase: Database → Database password → reset.
   - Actualiza `DATABASE_URL` en Railway con la URL nueva. No la copies al repositorio.
   - Los scripts de migración ahora leen `DATABASE_URL` del entorno y salen si falta.

3. **`SECRET_KEY` de Flask**, que estaba en `diagnose_pythonanywhere.py`.
   - Genera otra en local (`python -c "import secrets; print(secrets.token_hex(32))"`).
   - Ponla en `SECRET_KEY` del host. Las sesiones actuales dejarán de valer. Eso es esperado.

4. **`production.env` estaba versionado** aunque `.gitignore` ya lo nombraba. El índice local lo marca como fuera de Git; el archivo sigue en el disco y en el historial. El próximo commit que aceptes debe incluir esa baja. Hasta entonces, el remoto sigue teniendo el archivo si ya se había subido.
   - Rota cada valor de ese archivo que sea real: `DATABASE_URL`, `MAIL_PASSWORD`, `SECRET_KEY`, `FERNET_SECRET_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SENTRY_DSN`, `DEEPSEEK_API_KEY`.
   - Si un valor era un marcador de ejemplo, confírmalo en el panel del proveedor antes de darlo por bueno.

## 🟠 Con cuidado

5. **`FERNET_SECRET_KEY`** aparecía en `diagnose_encryption_issue.py`.
   - Rotarla sin re-cifrar deja ilegibles los tokens que ya se cifraron con la clave vieja (calendario, Calendly u otros secretos de la ficha).
   - No la cambies el mismo día que el resto si no tienes un plan de re-cifrado. Sí debes tratar la clave antigua como comprometida.

6. **DeepSeek, Stripe y Sentry.** Revoca en el panel del proveedor cualquier clave que estuviera en `production.env` o en el historial y que siga activa. El chat de IA del código actual responde desactivado; una clave antigua puede seguir viva en el proveedor.

7. **Historial de Git.** Los archivos afectados tienen commits. Borrar la línea hoy no borra esos commits. Si el repositorio se ha compartido o se ha subido, asume que las claves son públicas hasta que el proveedor las revoque. Reescribir historia (`git filter-repo` o similar) es un paso aparte y hace falta tu aprobación; también obliga a coordinar a quien tenga un clon.

## Archivos y variables

| Archivo | Qué había | ¿Seguido por Git? | ¿En el historial? | Variable que debe sustituirlo |
| --- | --- | --- | --- | --- |
| `production_email_fix.py` | Contraseña y usuario SMTP de Brevo | Sí | Sí | `MAIL_PASSWORD`, `MAIL_USERNAME` |
| `diagnose_pythonanywhere.py` | SMTP, URL de base de datos, `SECRET_KEY` | Sí | Sí | `MAIL_PASSWORD`, `MAIL_USERNAME`, `DATABASE_URL`, `SECRET_KEY` |
| `migrar_treatment.py` | URL de Supabase con contraseña | Sí | Sí | `DATABASE_URL` |
| `migrar_sqlite_a_supabase.py` | La misma URL | Sí | Sí | `DATABASE_URL` |
| `setup_stripe_live.py` | Contraseña SMTP en un ejemplo de export | Sí | Sí | `MAIL_PASSWORD` |
| `DEPLOYMENT_CHECKLIST.md` | Contraseña SMTP en un ejemplo | Sí | Sí | `MAIL_PASSWORD` |
| `diagnose_encryption_issue.py` | Clave Fernet | Sí | Sí | `FERNET_SECRET_KEY` |
| `production.env` | Conjunto de variables de entorno | Estaba seguido; el índice local ya no lo incluye | Sí | Las mismas claves, solo en el host |

`.env.example` solo tiene marcadores. `scripts/scan_secrets.py` debe seguir en verde antes de cada commit. Para engancharlo: `git config core.hooksPath .githooks` (no se ha cambiado la configuración de Git desde aquí).
