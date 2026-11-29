# Supabase auth email templates (Spanish)

Paste in Supabase > Authentication > Emails > Templates. Sender (custom SMTP via Resend):
`Path <no-responder@mail.pathcareers.app>`. Keep `{{ .ConfirmationURL }}` exactly as written:
it carries the PKCE code back to `/auth/callback` on the URL our server action sends
(`emailRedirectTo`, canonical `https://pathcareers.app`). No images, no tracking pixels, no
external fonts. New accounts get **Confirm signup**; existing accounts get **Magic Link**.

## Confirm signup

Subject: `Confirma tu cuenta en Path`

```html
<div
  style="font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #171c24; max-width: 480px; line-height: 1.5"
>
  <p style="font-size: 20px; font-weight: 600; margin: 0 0 16px">path</p>
  <h1 style="font-size: 22px; margin: 0 0 12px">Confirma tu cuenta</h1>
  <p>
    Has pedido crear una cuenta en Path con este correo. Pulsa el botón para confirmarla y entrar:
  </p>
  <p style="margin: 24px 0">
    <a
      href="{{ .ConfirmationURL }}"
      style="background: #171c24; color: #ffffff; padding: 12px 20px; border-radius: 999px; text-decoration: none; display: inline-block"
      >Confirmar y entrar</a
    >
  </p>
  <p style="font-size: 14px; color: #4a5361">
    El enlace caduca en una hora y solo sirve una vez. Si no has sido tú, ignora este correo: no se
    creará ninguna cuenta.
  </p>
  <p style="font-size: 14px; color: #4a5361">
    Path es una guía gratuita y abierta para empezar tu carrera en España. Nunca te pediremos tu
    contraseña.
  </p>
</div>
```

## Magic Link

Subject: `Tu enlace para entrar en Path`

```html
<div
  style="font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #171c24; max-width: 480px; line-height: 1.5"
>
  <p style="font-size: 20px; font-weight: 600; margin: 0 0 16px">path</p>
  <h1 style="font-size: 22px; margin: 0 0 12px">Entra en Path</h1>
  <p>Pulsa el botón para entrar en tu cuenta. No hace falta contraseña.</p>
  <p style="margin: 24px 0">
    <a
      href="{{ .ConfirmationURL }}"
      style="background: #171c24; color: #ffffff; padding: 12px 20px; border-radius: 999px; text-decoration: none; display: inline-block"
      >Entrar en Path</a
    >
  </p>
  <p style="font-size: 14px; color: #4a5361">
    El enlace caduca en una hora y solo sirve una vez. Si no has pedido entrar, ignora este correo:
    tu cuenta sigue igual.
  </p>
</div>
```

## Change email address (optional)

Subject: `Confirma tu nuevo correo en Path`

```html
<div
  style="font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #171c24; max-width: 480px; line-height: 1.5"
>
  <p style="font-size: 20px; font-weight: 600; margin: 0 0 16px">path</p>
  <h1 style="font-size: 22px; margin: 0 0 12px">Confirma tu nuevo correo</h1>
  <p>Has pedido cambiar el correo de tu cuenta de {{ .Email }} a {{ .NewEmail }}.</p>
  <p style="margin: 24px 0">
    <a
      href="{{ .ConfirmationURL }}"
      style="background: #171c24; color: #ffffff; padding: 12px 20px; border-radius: 999px; text-decoration: none; display: inline-block"
      >Confirmar el cambio</a
    >
  </p>
  <p style="font-size: 14px; color: #4a5361">
    Si no has sido tú, ignora este correo y tu cuenta seguirá con el correo de siempre.
  </p>
</div>
```

Check after pasting: request a link from `/entrar` on https://pathcareers.app with a non-org
email; the button must open `https://pathcareers.app/auth/callback?...` and land on `/cuenta`.
