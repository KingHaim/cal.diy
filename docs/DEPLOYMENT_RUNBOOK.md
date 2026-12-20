# Orden de despliegue

No despliegues a producción hasta rotar las credenciales de `docs/CREDENTIAL_ROTATION_CHECKLIST.md` y hasta aplicar las migraciones en una copia que no sea la base de producción, si aún no lo has hecho ahí.

## Orden

1. Rotar secretos en los proveedores y actualizar solo las variables del host. El código nuevo no trae esos valores.
2. Copia de seguridad de la base de reservas y de la base clínica.
3. En la base de reservas, aplicar Prisma migrate. Incluye, en este orden:
   - `20261217120000_add_legal_acknowledgement`
   - `20261217233000_legal_document_snapshots`
4. Arrancar la aplicación de reservas solo después de ese migrate. Si faltan las tablas, `POST /api/book/event` responde 503 `legal_storage_not_ready` y no crea la cita.
5. En Physio App, `flask db upgrade` hasta `a1c4e8b92d10` antes de arrancar el código que lee `withdrawn_at`.
6. No definas `FIRST_VISIT_CONSENT_STAGING=1` ni `FIRST_VISIT_CONSENT_ALLOW_PRODUCTION=1` en `https://book.haimphysio.com`.

La reserva y sus dos filas legales se escriben en la misma transacción de base de datos, antes del correo y del calendario. Si la fila legal falla, la cita no queda confirmada y no se llega al envío.

## Comprobar después

- Una reserva sintética de paciente, con las dos casillas, en inglés, español y francés.
- Una reserva hecha con la sesión de administrador: el panel de la cita debe decir que el paciente no ha aceptado. No debe figurar como aceptación del paciente.
- Cancelar y reprogramar esa cita sintética desde el enlace del correo.
- Abrir el evento de calendario y el correo del paciente: la dirección puede estar; un código de acceso no debe ir en el correo del paciente; no debe haber historia clínica ni firma.

## Vuelta atrás

1. Vuelve a desplegar la aplicación anterior.
2. No borres `LegalAcknowledgement` ni `LegalDocumentSnapshot` si ya hay filas de pacientes.
3. Si el despliegue se aborta antes de cualquier reserva real, se pueden retirar las tablas nuevas en una ventana de mantenimiento:
   - `DROP TABLE "LegalAcknowledgement";`
   - `DROP TABLE "LegalDocumentSnapshot";`
4. En Physio App, la revisión `a1c4e8b92d10` tiene `downgrade`, que quita `withdrawn_at`. No lo ejecutes si ya hay fechas de retirada que quieras conservar.

El código anterior no conoce estas tablas. Dejarlas creadas no impide que la aplicación anterior lea las reservas.
