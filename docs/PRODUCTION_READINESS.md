# Preparación para producción

Fecha: 17 de diciembre de 2026. Esto no es un dictamen jurídico ni una declaración de cumplimiento del RGPD.

Veredicto: **no está listo para producción.** El código de reservas ya no confirma una cita de paciente sin el acuse, y ya no escribe los secretos que estaban en los scripts, pero las claves siguen en el historial, la región y los contratos de los proveedores no se han comprobado, y no hay una pasada de navegador ni de Playwright.

## Qué queda bloqueando

- Rotar Brevo, Supabase, `SECRET_KEY` y el resto de `production.env`. Ver `docs/CREDENTIAL_ROTATION_CHECKLIST.md`.
- Decidir si se reescribe el historial de Git. Hasta entonces las claves antiguas cuentan como expuestas.
- Aplicar las migraciones en la base que vaya a servir el tráfico, en el orden de `docs/DEPLOYMENT_RUNBOOK.md`.
- Publicar dirección completa y NIF en el aviso legal cuando exista una dirección que se pueda mostrar.
- Revisión de un abogado de los textos y de las plantillas clínicas que ya estaban en Physio App.

## Consentimiento clínico

Sigue desactivado en el sitio público. `stagingWebappBlocked` impide el flujo cuando `NEXT_PUBLIC_WEBAPP_URL` es `https://book.haimphysio.com`, salvo `FIRST_VISIT_CONSENT_ALLOW_PRODUCTION=1`. Esa variable no debe activarse todavía.

Antes de activarlo hace falta, como mínimo:

- Un entorno que no sea el de producción, con su propia base, sin copiar historias reales.
- `FIRST_VISIT_CONSENT_STAGING=1`, `FIRST_VISIT_CONSENT_STAGING_RECEIPT_KEY` (43–128 caracteres de URL) y `FIRST_VISIT_CONSENT_STAGING_EVENT_TYPE_ID`.
- Dejar `FIRST_VISIT_CONSENT_ALLOW_PRODUCTION` sin definir.
- El recibo ata el correo que la persona ha escrito, la hora y el tipo de cita. No demuestra por sí solo que esa persona controle el buzón ni que sea el paciente de la historia. No actives el flujo hasta que el emparejamiento con Physio App no dependa solo de ese correo.
- Probar con pacientes sintéticos: alta, firma, PDF, segunda firma que no pisa la anterior, retirada con `withdrawn_at` y sin borrar el archivo.
- Menores: el texto clínico debe decir quién firma en representación. Este cambio no reescribe esas plantillas.

## Reservas y documentos

- Paciente: las dos casillas y la versión vigente. Si la versión del formulario no es la del servidor, la respuesta es 409 `legal_document_changed` y no hay cita.
- Administrador (`role === ADMIN`): no se le piden las casillas y la fila queda `TERMS_PENDING` / `PRIVACY_PENDING` con `actor = ADMINISTRATOR`. No es una aceptación del paciente.
- Reprogramar crea otra reserva. No se copia la aceptación anterior. El paciente debe volver a aceptar; el administrador queda en pendiente.
- La copia del texto va a `LegalDocumentSnapshot`. Si el mismo número de versión cambia de contenido, la transacción aborta en lugar de sobrescribir.
- API v2 sin sesión de propietario exige el mismo acuse. Con el propietario del tipo de cita, o con `role === ADMIN` en una reprogramación de API, queda pendiente. No fabrica aceptación.

## Configuración que hay que leer en el host, no en el repositorio

No anotes aquí los valores.

| Qué | Dónde mirarlo |
| --- | --- |
| Región de Railway y de Postgres | Railway → proyecto de reservas y proyecto de Physio App → Settings → Region. En Supabase, la URL antigua apuntaba a `eu-central-1`; confirma si esa base sigue en uso. |
| Correo de reservas | Variables `RESEND_API_KEY`, `EMAIL_SERVER`, `EMAIL_SERVER_HOST`. Si existe la clave de Resend, el código la usa. |
| Correo clínico | `MAIL_SERVER`, `MAIL_USERNAME`, `MAIL_PASSWORD`. El valor por defecto del código, si no hay variable, es `smtp.gmail.com`. |
| Calendario | Ajustes de la cuenta de Cal.com → Calendars. El evento del profesional puede llevar el acceso al domicilio. El correo del paciente no. |
| Sentry | `SENTRY_DSN` y `NEXT_PUBLIC_SENTRY_DSN_CLIENT`. Vacío significa apagado. |
| Turnstile | `NEXT_PUBLIC_CLOUDFLARE_USE_TURNSTILE_IN_BOOKER=1` lo enciende. |
| Consentimiento | `FIRST_VISIT_CONSENT_STAGING` y `FIRST_VISIT_CONSENT_ALLOW_PRODUCTION` deben quedar vacíos en producción. |
| Analítica | Que PostHog y GA4 no estén instalados en los tipos de cita públicos. |
| Lista de espera | Quién opera `https://waitlist.haimphysio.com` y qué aviso muestra. |

## Retrato

La portada usa `/haim-physio-portrait.jpg`, copiado del archivo que ya servía CloudFront. Si ese archivo no es tuyo para alojarlo aquí, quítalo y sustituye la imagen.
