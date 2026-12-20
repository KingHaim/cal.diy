# Resultados de pruebas — 17 de diciembre de 2026

Datos sintéticos. No se ha escrito en la base de producción, no se ha enviado correo y no se ha desplegado.

## Hecho

- Vitest: `bookingAcknowledgement.test.ts`, `persistLegalRecord.test.ts`, `omitClinicalCalendarField.test.ts`, `content.test.ts`. 17 pruebas, 4 archivos, todas correctas.
  - El paciente sin casillas o con una versión vieja no queda aceptado.
  - La sesión de administrador produce un registro pendiente, aunque el cuerpo traiga las casillas marcadas.
  - Si el hash guardado del documento no coincide, la escritura se detiene antes de la fila de acuse.
  - Las instrucciones de acceso se omiten del correo del paciente y se mantienen para el calendario.
- `prisma migrate deploy` contra una base local vacía (`booking_legal_phase2` en Postgres del propio Mac). Las dos migraciones legales quedaron aplicadas al final de la cadena. Esa base se ha borrado al terminar.
- En esa misma base, una transacción insertó una reserva sintética, la copia del documento y el acuse. Un segundo acuse del mismo tipo no creó otra fila (`ON CONFLICT DO NOTHING`). `ROLLBACK` dejó cero reservas y cero copias.
- SQL equivalente a `a1c4e8b92d10` sobre tablas mínimas en `physio_legal_phase2`: la fila previa siguió legible y `withdrawn_at` quedó nulo. Esa base también se ha borrado. No había un entorno Flask en esta máquina, así que no se ejecutó `flask db upgrade` de toda la cadena.
- `python3 scripts/scan_secrets.py` en physio-app: ningún secreto con aspecto real en 217 archivos seguidos por Git.
- `py_compile` de los scripts de physio-app tocados: correcto.

## No hecho

- Playwright, capturas a 320, 390, 768 y 1440 px, y un build de producción de Next. No hay `.env` de la web en este checkout y no se ha levantado el servidor contra una base remota.
- El `type-check` de `@calcom/web` sigue fallando por errores de tipos de tRPC que ya existían en archivos que este cambio no toca (`app/_trpc`, componentes de apps). No se ha apagado el chequeo de tipos.
- No se ha publicado un release de Sentry ni se han subido source maps.
- No se ha recorrido el consentimiento de staging con un paciente sintético de punta a punta: el flujo sigue apagado y no hay instancia de Physio App levantada aquí.
