# Verificación del paciente antes de un consentimiento clínico

Estado: diseño. No está implementado y no debe activarse en `book.haimphysio.com`.

`FIRST_VISIT_CONSENT_STAGING` y `FIRST_VISIT_CONSENT_ALLOW_PRODUCTION` siguen sin definirse. El recibo HMAC actual liga el correo, la hora, el tipo de cita y un secreto del servidor. Tener acceso a ese correo no demuestra quién es el paciente, y el formulario no debe mostrar historia clínica previa.

## Qué se comprueba

1. La persona controla el buzón indicado en esa reserva.
2. La reserva es la que se está confirmando, no otra del mismo correo.
3. Si ya existe una historia, el correo no basta: hace falta un dato que el paciente conoce y que no se muestra en la pantalla.

## Código de un solo uso

- Se genera al pedir el consentimiento, asociado a `bookingUid`, no a un paciente.
- 6 dígitos, 10 minutos, un solo uso. Al acertar o al expirar se invalida.
- Se guarda solo el hash del código, más `bookingUid`, caducidad y número de intentos.
- Máximo 3 intentos por código y 5 solicitudes por reserva y hora.
- La respuesta es siempre la misma, exista o no la reserva y exista o no el correo. No se dice si hay una historia.
- El enlace mágico alternativo lleva un token aleatorio de 32 bytes, con el mismo plazo, un solo uso y la misma reserva. No va el código en la URL si se usa el código numérico.

## Cuando el correo no identifica

Si el correo de la reserva coincide con una historia ya cifrada:

- No se devuelve nombre, teléfono, diagnósticos ni visitas.
- Se pide un segundo dato que el paciente aporta: la fecha de nacimiento ya registrada o los últimos dígitos del teléfono de esa historia.
- La comparación se hace en el servidor sobre el valor descifrado, en tiempo constante, sin devolver cuál de los dos falló.
- Si no coincide, la respuesta es la misma que si el código fuera incorrecto.

Si el correo no coincide con ninguna historia, el segundo dato no se pide: no hay nada previo que proteger y el código demuestra el control del buzón de esa reserva.

## Qué no hace este flujo

- No abre el consentimiento en producción.
- No copia la aceptación de una reserva anterior.
- No permite a la persona profesional aceptar el consentimiento clínico en nombre del paciente.
- No usa el HMAC del borrador como prueba de identidad.
