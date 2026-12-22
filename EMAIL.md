# Correos de los formularios (EmailJS)

La web está en GitHub Pages, que no ejecuta código de servidor. Por eso los formularios envían el correo con **EmailJS**, un servicio que manda el correo directo desde el navegador usando una plantilla propia.

Los dos formularios (sección Contacto y panel «Diagnóstico sin costo») envían a la misma plantilla. El campo «Origen» del correo indica desde cuál llegó.

## Pasos (una sola vez)

1. **Crear la cuenta** en https://www.emailjs.com. El plan gratis incluye 200 correos al mes.
2. **Conectar el correo** en *Email Services → Add New Service*:
   - Si contacto@b-ram.cl está en Google Workspace, elige **Gmail** e inicia sesión con esa cuenta.
   - Si es de otro proveedor (hosting, Zoho, Outlook), elige **SMTP**. Usa el servidor, puerto, usuario y contraseña de esa casilla.
   - Anota el **Service ID**.
3. **Crear la plantilla** en *Email Templates → Create New Template*:
   - **To Email:** `contacto@b-ram.cl`
   - **From Name:** `Web B-RAM`
   - **Reply To:** `{{reply_to}}`. Así, al responder el correo, la respuesta le llega a quien escribió.
   - **Subject:** `Nueva solicitud: {{nombre}} · {{empresa}}`
   - **Content:** abre el editor en modo código y pega todo el contenido de `emails/plantilla-solicitud.html`.
   - Guarda y anota el **Template ID**.
4. **Copiar la Public Key** desde *Account → General*.
5. **Pegar los tres valores** en `js/script.js`, en el bloque `EMAILJS`:

   ```js
   var EMAILJS = {
     publicKey: 'xxxxxxxxxxxx',
     serviceId: 'service_xxxxx',
     templateId: 'template_xxxxx'
   };
   ```

   La Public Key está hecha para ir visible en la web. No es una contraseña.
6. **Proteger la cuenta:**
   - En *Account → Security*, agrega `b-ram.cl` en **Allowed origins**, para que solo la web pueda usar tu cuenta.
   - Activa el límite de envíos por usuario, si quieres.
7. **Confirmación para el cliente** (correo automático a quien completa el formulario):
   - Crea una segunda plantilla en *Email Templates → Create New Template*.
   - **To Email:** `{{email}}`
   - **From Name:** `B-RAM`
   - **Reply To:** `contacto@b-ram.cl`
   - **Subject:** `Recibimos tu solicitud · B-RAM`
   - **Content:** pega todo `emails/plantilla-confirmacion.html`.
   - Luego abre la plantilla de la solicitud (paso 3) → pestaña **Auto-Reply** → elige esta plantilla y guarda. Desde ahí, cada envío del formulario manda los dos correos: la solicitud a ti y la confirmación al cliente. Cada envío cuenta 2 correos del plan gratis (200 al mes, unas 100 solicitudes).
8. **Publicar y probar:** sube los cambios y envía un formulario de prueba desde b-ram.cl.

## Notas

- El logo del correo se carga desde `https://b-ram.cl/assets/img/LogoWhite.png`, el mismo archivo que ya usa la web publicada.
- Cada solicitud lleva una referencia (`SOL-AAMMDD-HHMM`) para identificarla al responder.
- Si EmailJS falla o aún no está configurado, el formulario muestra un aviso con el correo contacto@b-ram.cl para escribir directo.
- Hay un campo oculto que atrapa bots de spam. Si un bot lo completa, no se envía nada.
