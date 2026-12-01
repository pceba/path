<!-- Neon stage 3 output (product map), brought back by Pablo on 2026-12-01. Spanish because it is
     an input from an outside assistant, kept verbatim. Review and decisions: nav-ux-decisions.md. -->

# Arquitectura de producto de Path

Documento de arquitectura de información y producto para **Path** (`pathcareers.app`), una guía y caja de herramientas gratuita y de código abierto en español para universitarios (España primero, con estructura abierta a expansión internacional) que quieren entrar en seis industrias exigentes: **banca de inversión, consultoría, big law, private equity, data science e inteligencia artificial**.

## Contexto y reglas fijas

- **Alcance:** Solo estas seis industrias; España primero, sin atar la arquitectura de datos a un único país.
- **Coste cero al mes:** Solo planes gratuitos (Vercel, Supabase en la UE, Resend). Sin servicios de pago.
- **IA siempre BYOK:** La clave API es del usuario y permanece en su navegador; las llamadas van directas del navegador al proveedor.
- **Sin scraping:** Solo APIs y fuentes oficiales cuyos términos permitan su uso.
- **Edades:** Cuentas a partir de 16 años; cualquier interacción 1-a-1 con otras personas adultas o mentores (p. ej. práctica en pareja), estrictamente 18+.
- **Privacidad y RGPD:** Mínimos datos personales, servidores en la UE, sin analítica sin consentimiento, exportación y borrado de datos.
- **Reglas editoriales:** Nunca segmentar por curso de carrera; nunca nombrar universidades «target»; salarios solo de estudios citados; nunca inventar fechas; todo dato lleva fuente (y el contenido comunitario va separado visualmente de las fuentes oficiales).
- **Decisiones acordadas en diseño:** Se elimina `/semana` (_Mi semana_); se elimina el cajón plano «Herramientas» del menú principal; se añade un bloque dedicado a preparación de CV y carta, mapa de subsectores y mapa de perfiles/grados en cada industria, radar de eventos (ferias, _open days_, hackathons), ejercicios sin IA para las 6 industrias, banco de preguntas con rúbrica imprimible, puerta única de triaje (`/empezar`) y el pilar completo de Comunidad.

## 1. Pilares

Cinco bloques: cuatro pilares funcionales (los del menú principal) y una capa transversal de entrada y cuenta. Cada herramienta vive dentro del pilar donde resuelve un problema concreto.

1. **Industrias**
   - **Promesa:** Entiende cómo funciona cada una de las seis industrias, sus subsectores y qué perfiles entran, desde un hub propio por sector.
   - **Contiene:** Mapa y comparador de las 6 industrias, Diagnóstico (test de 8 preguntas) y los 6 hubs de industria (guía por capítulos con fuentes, subsectores, perfiles/grados, ejercicio práctico propio y accesos filtrados al resto de Path).
2. **Preparación**
   - **Promesa:** Prepara tu CV, las pruebas y las entrevistas paso a paso —con guías, ejercicios sin IA y práctica con tu propia clave.
   - **Contiene:** Bloque de preparación de CV y carta (guía + plantillas ATS + Revisar CV con IA), 6 guías transversales de selección, índice de ejercicios interactivos sin IA, banco de preguntas con rúbrica imprimible, Práctica con IA y biblioteca de recursos revisados.
3. **Oportunidades**
   - **Promesa:** Encuentra ofertas y eventos oficiales, cruza tu CV con ellos y sigue todas tus candidaturas y alertas en un solo sitio.
   - **Contiene:** Ofertas junior y prácticas, Encaje (motor WASM local de CV frente a industrias y ofertas), Eventos (ferias, _open days_, hackathons), Calendario de procesos (ventanas de programas con fuente oficial), Candidaturas (tablero Kanban) y Alertas por email.
4. **Comunidad**
   - **Promesa:** Aprende de otros estudiantes, encuentra clubes y comunidades en tu entorno y practica entrevistas en pareja.
   - **Contiene:** Preguntas y respuestas (Q&A sin mensajes privados), Práctica en pareja (18+), Directorio de asociaciones y comunidades (universitarias y abiertas), Universidades (vistas combinadas de ecosistema local) y Contribuir (revisión profesional, fuentes, clubes y eventos).
5. **Inicio y cuenta (capa transversal)**
   - **Promesa:** Ubica tu punto de partida en un clic y sincroniza tu progreso sin entregar más datos de los necesarios.
   - **Contiene:** Portada, puerta única de triaje («Empezar»), acceso por enlace mágico (16+), Mi cuenta (perfil, sincronización de candidaturas/alertas/guardados, perfil de práctica 18+, exportación y borrado RGPD) y páginas legales.

## 2. Mapa del sitio

Marcas: `[existe]` ya funciona en producción, `[ampliar]` existe pero cambia en estructura o alcance, `[nuevo]` no existe todavía.

```text
/                                       [ampliar]  Portada (simplificada, sin promesas falsas)
├── /empezar                            [ampliar]  Puerta única de triaje («¿En qué punto estás?»)
├── /diagnostico                        [existe]   Test de 8 preguntas para ordenar industrias
│
├── /industrias                         [ampliar]  Mapa y comparador de las 6 industrias
│   └── /industrias/[industria]         [ampliar]  Hub de industria (6 slugs: banca-de-inversion,
│       │                                          consultoria, big-law, private-equity,
│       │                                          data-science, inteligencia-artificial)
│       ├── /como-funciona              [ampliar]  Capítulo 1 (existe en 3, nuevo en 3)
│       ├── /subsectores                [nuevo]    Capítulo 2: áreas y roles (absorbe /estrategia)
│       ├── /el-trabajo                 [ampliar]  Capítulo 3 (existe en 3, nuevo en 3)
│       ├── /perfiles                   [nuevo]    Capítulo 4: grados, perfiles y requisitos
│       ├── /empresas                   [ampliar]  Capítulo 5: tipos de firmas (existe en 3, nuevo en 3)
│       ├── /sueldos                    [ampliar]  Capítulo 6: solo estudios citados (existe en 2, nuevo en 4)
│       ├── /proceso                    [ampliar]  Capítulo 7: proceso de selección (existe en 3, nuevo en 3)
│       ├── /ejercicio                  [ampliar]  Ejercicio interactivo sin IA (hoy /caso-practico en 1)
│       ├── /recursos                   [ampliar]  Recursos citados del sector (existe en 3, nuevo en 3)
│       └── /personas                   [ampliar]  Testimonios/perfiles citados (existe en 3, nuevo en 3)
│
├── /preparacion                        [ampliar]  Portada de Preparación (muestra qué está listo)
│   ├── /preparacion/cv                 [nuevo]    Bloque de CV y carta: guía, reglas por sector, plantillas ATS
│   │   └── /preparacion/cv/revisar     [ampliar]  Revisar CV con IA BYOK (redirige 308 desde /cv)
│   ├── /preparacion/guias/[guia]       [ampliar]  6 guías transversales (entrevistas-de-caso,
│   │                                              entrevistas-tecnicas, pruebas-de-modelizacion,
│   │                                              assessment-centres, fit-y-comportamiento, networking)
│   ├── /preparacion/ejercicios         [nuevo]    Índice de ejercicios sin IA (enlaza a /industrias/*/ejercicio)
│   ├── /preparacion/preguntas          [nuevo]    Banco de preguntas tipo + rúbrica imprimible
│   ├── /preparacion/practica-ia        [ampliar]  Simulador de entrevistas con IA BYOK (redirige 308 desde /practica)
│   └── /recursos                       [existe]   Biblioteca de recursos externos revisados
│
├── /ofertas                            [ampliar]  Ofertas junior y prácticas (+ guardar en cuenta y crear alerta)
├── /encaje                             [ampliar]  Motor WASM local: tu CV frente a industrias y ofertas
├── /eventos                            [nuevo]    Radar de ferias, open days y hackathons (ciudad y formato)
├── /calendario                         [ampliar]  Calendario de ventanas de apertura de programas (.ics)
├── /candidaturas                       [ampliar]  Tablero Kanban de candidaturas (local o cuenta)
├── /alertas                            [nuevo]    Página pública de alertas por email (entrada a /cuenta/alertas)
│   ├── /alertas/baja                   [existe]   Baja por token
│   └── /alertas/baja/unsubscribe       [existe]   Baja RFC 8058 (POST)
│
├── /comunidad                          [nuevo]    Portada de Comunidad (normas y separación frente a fuentes)
│   ├── /comunidad/preguntas            [nuevo]    Q&A comunitario filtrable por industria y tema (sin DMs)
│   │   └── /comunidad/preguntas/[id]   [nuevo]    Hilo de pregunta y respuestas
│   ├── /comunidad/practica-en-pareja   [nuevo]    Emparejamiento de práctica entre pares (estricto 18+)
│   ├── /comunidad/asociaciones         [nuevo]    Directorio verificado de clubes y comunidades abiertas
│   ├── /comunidad/universidades        [nuevo]    Buscador de ecosistemas locales por universidad/ciudad
│   │   └── /comunidad/universidades/[slug] [nuevo] Vista combinada: clubes + comunidades abiertas + eventos
│   └── /contribuir                     [ampliar]  Revisar páginas, proponer fuentes, clubes o eventos oficiales
│
├── /entrar                             [ampliar]  Acceso por enlace mágico (entrar / crear cuenta 16+)
├── /auth/callback                      [existe]   Intercambio de sesión
├── /cuenta                             [ampliar]  Mi cuenta (resumen, perfil, datos, cerrar/borrar cuenta)
│   ├── /cuenta/bienvenida              [ampliar]  Onboarding básico (sin campo de curso de carrera)
│   ├── /cuenta/alertas                 [ampliar]  Gestión de alertas por email
│   ├── /cuenta/practica                [nuevo]    Perfil y franjas de práctica en pareja (solo 18+)
│   └── /cuenta/exportar                [existe]   Exportación JSON RGPD
│
└── /legal                              [ampliar]  Pasar de borrador a versión definitiva (incluir 18+ y comunidad)
    ├── /legal/privacidad               [ampliar]
    ├── /legal/terminos                 [ampliar]
    ├── /legal/cookies                  [ampliar]
    └── /legal/aviso-legal              [ampliar]

Rutas retiradas / bloqueadas:
- /semana            → eliminada (301/410 según convenga)
- /cuenta/encaje     → mantener 308 a /encaje y borrar carpeta muerta
- /dev/ui, /dev/art  → bloquear en producción (notFound)
```

## 3. Hub de industria

### Plantilla común (idéntica en las 6 industrias)

Cada `/industrias/[industria]` actúa como centro de operaciones del sector, con cuatro bandas fijas en este orden:

1. **Cabecera y estado editorial:** nombre de la industria, promesa en una línea, fecha de última revisión, número de fuentes citadas y etiqueta honesta de estado (`Guía completa` o `En preparación`).
2. **La guía en orden (estructura homogénea en las 6):**
   - 01 Cómo funciona
   - 02 Subsectores y roles
   - 03 El trabajo
   - 04 Perfiles y grados
   - 05 Tipos de empresas
   - 06 Sueldos (solo estudios citados; si no hay estudio, se indica explícitamente)
   - 07 Proceso de selección
   - Anexos del sector: Recursos citados y Personas
3. **Herramientas comunes filtradas para esta industria (accesos directos con `?industria=[slug]`):**
   - **Encaje:** comprobar tu CV contra las ofertas de esta industria (`/encaje?industria=[slug]`).
   - **Ofertas:** vacantes abiertas ahora (`/ofertas?industria=[slug]`) + acceso a crear alerta del sector.
   - **Eventos y calendario:** próximos eventos y ventanas de programas (`/eventos?industria=[slug]`, `/calendario?industria=[slug]`).
   - **Preparación del sector:** bloque de CV con foco en este sector (`/preparacion/cv?industria=[slug]`), banco de preguntas (`/preparacion/preguntas?industria=[slug]`) y Práctica con IA preconfigurada (`/preparacion/practica-ia?industria=[slug]`).
   - **Comunidad del sector:** dudas recientes en Q&A (`/comunidad/preguntas?industria=[slug]`), parejas de práctica (`/comunidad/practica-en-pareja?industria=[slug]`) y asociaciones (`/comunidad/asociaciones?industria=[slug]`).
4. **Módulo propio de la industria:** su **ejercicio interactivo sin IA ni cuenta** (`/industrias/[industria]/ejercicio`).

### Qué es propio de cada industria

| Industria                   | Subsectores clave (cap. 2)                              | Particularidades en perfiles/requisitos (cap. 4)                                                     | Ejercicio interactivo propio sin IA (`/ejercicio`)                         | Foco en entrevistas (enlaza a Preparación)            |
| :-------------------------- | :------------------------------------------------------ | :--------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------- | :---------------------------------------------------- |
| **Consultoría**             | Estrategia, operaciones, tecnología, transformación     | Perfiles muy diversos (ADE, ingeniería, ciencias, derecho); inglés y resolución estructurada         | Caso práctico guiado (estimación de mercado / rentabilidad, ya existe)     | Entrevistas de caso + _fit_                           |
| **Banca de inversión**      | M&A, ECM/DCM, mercados, reestructuración                | Finanzas, ADE, economía, ingeniería; contabilidad y valoración                                       | Lectura guiada de cuenta de resultados y valoración básica (múltiplos/DCF) | Entrevistas técnicas + modelización                   |
| **Big Law**                 | Mercantil/M&A, bancario, fiscal, procesal, laboral      | Requisito legal en España: Grado en Derecho + Máster de Acceso a la Abogacía (citando BOE/normativa) | Análisis guiado de una cláusula o supuesto mercantil                       | Entrevistas técnicas jurídicas + _fit_ + caso escrito |
| **Private equity**          | _Buyout_, _growth_, _venture capital_, infraestructuras | Experiencia previa habitual o analista junior; modelización LBO y criterio de inversión              | Mini-caso guiado de inversión (palancas de retorno de un LBO sencillo)     | Pruebas de modelización + entrevistas técnicas        |
| **Data science**            | _Analytics_, _product data science_, ML aplicado        | Matemáticas, estadística, física, informática, ingeniería; SQL, Python y estadística aplicada        | Ejercicio guiado de SQL + interpretación de un experimento A/B             | Entrevistas técnicas + casos de producto/datos        |
| **Inteligencia artificial** | _Applied AI_, _ML Engineering_, _Research_, MLOps       | Informática, matemáticas, ingeniería; portfolio en GitHub, fundamentos de ML y sistemas              | Diseño guiado de un sistema ML/LLM (datos, evaluación, latencia y fallos)  | Entrevistas técnicas + diseño de sistemas             |

### Cómo se cruza con Preparación sin duplicar contenido

Regla editorial única:

- **La técnica base vive una sola vez en `/preparacion`** (cómo estructurar un CV, cómo abordar una entrevista de caso, cómo funciona un _assessment centre_, qué es el método STAR en _fit_).
- **La adaptación sectorial vive en `/industrias/[industria]/proceso` y `/ejercicio`** (qué rondas hace este sector, qué peso tiene cada prueba y ejemplos propios).
- **Conexión bidireccional sin copias:** cada guía transversal de `/preparacion/guias/[guia]` muestra un bloque automático «Dónde se usa esta prueba» apuntando a los capítulos `/proceso` de las industrias aplicables; y cada `/industrias/[industria]/proceso` enlaza a las guías transversales, al bloque de CV filtrado (`?industria=`) y al banco de preguntas filtrado.

## 4. Modelo de navegación (ordenador)

### Menú principal (una sola fila, sin cajón «Herramientas»)

`[Logo Path]` | `Industrias ▾` | `Preparación ▾` | `Oportunidades ▾` | `Comunidad ▾` | `[Buscar ⌘K]` | `[Empezar]` | `[Entrar / Mi cuenta]`

- **Interacción de submenús:** apertura **solo por clic** (o teclado con `Enter`/`Space`/`ArrowDown`, cierre con `Escape` o clic fuera). Se elimina el `pointerenter` que provocaba el fallo _hover abre → clic cierra_ (F9).
- **Estado de sesión visible:** si no hay sesión, aparece un único botón `Entrar` (dentro de `/entrar` están las pestañas Entrar / Crear cuenta). Si hay sesión, cambia a `Mi cuenta` (con acceso a perfil y cerrar sesión).

### Submenús (ordenados por flujo lógico, con descripción en una línea)

- **Industrias ▾**
  - Mapa de las 6 industrias (`/industrias`)
  - Las 6 industrias en lista: primero las que tienen guía completa y después las etiquetadas `En preparación` de forma visible.
  - Separador → **Diagnóstico** (`/diagnostico` — _Descubre qué industria encaja contigo en 8 preguntas_)
- **Preparación ▾**
  - Portada de Preparación (`/preparacion`)
  - **CV y carta** (`/preparacion/cv` — _Guía, plantillas y revisión con IA_)
  - **Guías de selección** (`/preparacion` — _Las 6 pruebas habituales_)
  - **Ejercicios sin IA** (`/preparacion/ejercicios` — _Practica sin cuenta ni clave_)
  - **Banco de preguntas** (`/preparacion/preguntas` — _Preguntas tipo y rúbrica imprimible_)
  - **Práctica con IA** (`/preparacion/practica-ia` — _Entrevistas simuladas con tu clave_)
  - **Recursos** (`/recursos` — _Biblioteca de material externo revisado_)
- **Oportunidades ▾**
  - **Ofertas** (`/ofertas` — _Prácticas y puestos junior de fuentes oficiales_)
  - **Encaje** (`/encaje` — _Tu CV frente a industrias y ofertas, en tu navegador_)
  - **Eventos** (`/eventos` — _Ferias, open days y hackathons_)
  - **Calendario** (`/calendario` — _Cuándo abre cada programa_)
  - **Candidaturas** (`/candidaturas` — _Sigue tus solicitudes de guardada a oferta_)
  - **Alertas** (`/alertas` — _Avisos por email cuando salgan ofertas nuevas_)
- **Comunidad ▾**
  - **Preguntas y respuestas** (`/comunidad/preguntas` — _Dudas de estudiantes por industria_)
  - **Práctica en pareja** (`/comunidad/practica-en-pareja` — _Encuentra pareja para simular entrevistas · 18+_)
  - **Asociaciones y comunidades** (`/comunidad/asociaciones` — _Clubes universitarios y comunidades abiertas_)
  - **Universidades** (`/comunidad/universidades` — _Clubes, comunidades y eventos en tu entorno_)
  - **Contribuir** (`/contribuir` — _Revisa guías o propón fuentes, clubes y eventos_)

### Buscador global (`Ctrl+K` / `⌘K`)

- **Placeholder:** `Busca industrias, guías, ofertas, herramientas o alertas…`
- **Qué indexa:** `Empezar`, las 6 industrias y sus capítulos, las 6 guías de preparación, bloque de CV, ejercicios, banco de preguntas, todas las herramientas (`Diagnóstico`, `Encaje`, `Revisar CV`, `Práctica con IA`, `Ofertas`, `Eventos`, `Calendario`, `Candidaturas`, `Alertas`), las secciones de `Comunidad`, `Contribuir`, `Mi cuenta` y páginas legales.
- **Etiquetas de estado:** las páginas aún vacías muestran la insignia `En preparación` también dentro del buscador.

### Pie de página (4 columnas limpias)

1. **Explorar:** Empezar, Industrias, Diagnóstico, Encaje.
2. **Preparar y aplicar:** Preparación, CV y carta, Ofertas, Eventos, Calendario, Candidaturas, Alertas.
3. **Comunidad:** Preguntas y respuestas, Práctica en pareja (18+), Asociaciones, Universidades, Contribuir.
4. **Path y legal:** Mi cuenta (o Entrar), Privacidad, Términos de uso, Cookies, Aviso legal, Código en GitHub.

### Patrón «Siguiente paso» al final de cada página

Todas las páginas de contenido y herramientas cierran con una banda fija de 1–2 acciones concretas según el momento del usuario:

| Página actual                           | «Siguiente paso» al pie                                                                  |
| :-------------------------------------- | :--------------------------------------------------------------------------------------- |
| `/diagnostico` (resultado)              | Ir al hub de tu industria #1 · Comprobar tu CV en **Encaje**                             |
| `/industrias/[industria]/*` (capítulos) | Siguiente capítulo · Probar el **Ejercicio sin IA** o ver **Ofertas** de esta industria  |
| `/preparacion/cv`                       | **Revisar CV** con IA · Ver tu **Encaje** frente a ofertas reales                        |
| `/preparacion/cv/revisar`               | Ir a **Encaje** para cruzar el CV con ofertas · Abrir **Ofertas**                        |
| `/industrias/[industria]/ejercicio`     | Abrir **Banco de preguntas** · Ensayar en **Práctica con IA** o **Práctica en pareja**   |
| `/preparacion/preguntas`                | Ensayar en **Práctica con IA** · Buscar pareja en **Práctica en pareja** (18+)           |
| `/encaje` (tras subir CV)               | Guardar ofertas en **Candidaturas** · Activar **Alertas** para tus industrias            |
| `/ofertas`                              | Activar **Alertas** con estos filtros · Abrir **Candidaturas**                           |
| `/candidaturas`                         | Revisar **Eventos** y **Calendario** · Preparar la próxima entrevista en **Preparación** |
| `/comunidad/universidades/[slug]`       | Explorar **Asociaciones** · Ver **Eventos** próximos                                     |

### Por qué se agrupa así

- **Coincide con el modelo mental del estudiante, no con la arquitectura técnica.** Un estudiante piensa en tareas («entender una industria», «preparar CV o entrevista», «buscar ofertas y seguir candidaturas», «encontrar gente con quien practicar»), no en «usar una herramienta».
- **Separa inequívocamente `Encaje` de `Revisar CV`.** `Encaje` vive en **Oportunidades** (cruzar tu CV con industrias y ofertas); `Revisar CV` vive en **Preparación → CV y carta** (mejorar la redacción del CV).
- **Una sola fuente de verdad en escritorio y móvil.** El mismo objeto (`site-data.ts`) alimenta header, menú móvil, buscador y footer; los 4 pilares encajan directamente en una barra inferior móvil (`Industrias`, `Preparación`, `Oportunidades`, `Comunidad` + `Buscar`).

## 5. Recorridos clave

### 1. Primera visita sin saber qué industria elegir

1. `/` → pulsa **Empezar** (`/empezar`).
2. Elige «No sé qué industria encaja conmigo» → `/diagnostico`.
3. Responde 8 preguntas → ve sus industrias ordenadas y entra a la primera (`/industrias/consultoria`).
4. Lee 01 _Cómo funciona_ y 02 _Subsectores_ → en «Siguiente paso» abre `/industrias` para compararla con su segunda opción o vuelve a `/encaje` cuando tenga CV.

### 2. Tengo CV y quiero aplicar

1. `/` (o header) → **Empezar** → elige «Ya tengo CV y busco ofertas» → `/encaje`.
2. Sube el CV en el navegador (WASM local) → revisa el resumen arriba y ve ofertas ordenadas por encaje.
3. Si quiere pulir el CV primero, salta a `/preparacion/cv` (plantillas/guía) o `/preparacion/cv/revisar` (IA BYOK).
4. Desde `/encaje` o `/ofertas`, pulsa **Guardar en candidaturas** (local o Supabase si hay sesión) y **Crear alerta con estos filtros** (`/alertas` → `/entrar?next=/cuenta/alertas`).
5. Abre `/candidaturas` para seguir cada proceso.

### 3. Tengo una entrevista la semana que viene

1. Header → **Empezar** → elige «Tengo una entrevista pronto» → `/preparacion` (con selector rápido de industria).
2. Entra a `/industrias/[industria]/proceso` para confirmar el formato de rondas y a la guía transversal correspondiente (`/preparacion/guias/entrevistas-de-caso`).
3. Hace el ejercicio interactivo sin IA (`/industrias/[industria]/ejercicio`) y consulta el banco de preguntas con rúbrica (`/preparacion/preguntas?industria=consultoria`).
4. Ensaya en voz alta en `/preparacion/practica-ia` (con su clave BYOK) o busca pareja en `/comunidad/practica-en-pareja` (si es 18+).

### 4. Busco compañero de práctica (18+)

1. Header → **Comunidad** → **Práctica en pareja** (`/comunidad/practica-en-pareja`).
2. Ve el listado de disponibilidad filtrado por industria, tipo de entrevista e idioma (sin emails visibles).
3. Pulsa **Solicitar práctica** → si no tiene sesión, va a `/entrar?next=/cuenta/practica`; si tiene menos de 18 años, ve aviso claro de restricción 18+ y enlace alternativo a **Práctica con IA** y **Ejercicios sin IA**.
4. Con cuenta 18+, completa su perfil mínimo y franjas en `/cuenta/practica`, envía la solicitud y recibe confirmación por email cuando la otra persona acepta.

### 5. Busco clubes y eventos en mi universidad

1. Header → **Comunidad** → **Universidades** (`/comunidad/universidades`).
2. Busca su universidad o ciudad → entra a `/comunidad/universidades/[slug]`.
3. Ve en una misma vista: clubes verificados de su campus, comunidades abiertas de su ciudad/online y eventos próximos en su zona (o enlace para proponer un club en `/contribuir` si falta).
4. Entra a un evento (`/eventos`) y lo añade a su calendario (`.ics`).

### 6. Vuelvo cada semana con cuenta

1. Header → **Mi cuenta** (`/cuenta`) o directo a **Candidaturas** (`/candidaturas`).
2. Actualiza estados de sus candidaturas sincronizadas en Supabase.
3. Revisa `/ofertas` (filtradas por sus industrias) y `/eventos` para ver novedades de la semana.
4. Ajusta o pausa sus alertas en `/cuenta/alertas` y revisa respuestas a sus dudas en `/comunidad/preguntas`.

## 6. Tabla de nombres

Un único nombre por concepto en menú, título, botón y URL. Eyebrow único para herramientas: **`Herramienta`** (o el nombre del pilar padre, nunca alternar singular/plural).

| Concepto             | Nombre único                                                                                                             | Menú / Enlace                                    | Título de página (H1)           | Botón / CTA principal | URL                             |
| :------------------- | :----------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------- | :------------------------------ | :-------------------- | :------------------------------ |
| Puerta de entrada    | **Empezar**                                                                                                              | Empezar                                          | ¿En qué punto estás?            | Empezar               | `/empezar`                      |
| Test de industrias   | **Diagnóstico**                                                                                                          | Diagnóstico                                      | Diagnóstico de industrias       | Hacer el diagnóstico  | `/diagnostico`                  |
| Mapa de industrias   | **Industrias**                                                                                                           | Industrias                                       | Seis industrias, paso a paso    | Explorar industrias   | `/industrias`                   |
| Hub de industria     | **[Nombre oficial]** _(Big Law, Banca de inversión, Consultoría, Private equity, Data science, Inteligencia artificial)_ | [Nombre oficial]                                 | [Nombre oficial]                | Abrir guía            | `/industrias/[industria]`       |
| Preparación          | **Preparación**                                                                                                          | Preparación                                      | Preparación de procesos         | Ver preparación       | `/preparacion`                  |
| Bloque de CV         | **CV y carta**                                                                                                           | CV y carta                                       | Prepara tu CV y carta           | Preparar mi CV        | `/preparacion/cv`               |
| Revisión IA de CV    | **Revisar CV**                                                                                                           | Revisar CV                                       | Revisar CV con IA               | Revisar mi CV         | `/preparacion/cv/revisar`       |
| Ejercicios sin IA    | **Ejercicios**                                                                                                           | Ejercicios sin IA                                | Ejercicios prácticos sin IA     | Hacer ejercicio       | `/preparacion/ejercicios`       |
| Banco de preguntas   | **Banco de preguntas**                                                                                                   | Banco de preguntas                               | Banco de preguntas y rúbricas   | Ver preguntas         | `/preparacion/preguntas`        |
| Simulador IA         | **Práctica con IA**                                                                                                      | Práctica con IA                                  | Práctica de entrevistas con IA  | Practicar con IA      | `/preparacion/practica-ia`      |
| Biblioteca externa   | **Recursos**                                                                                                             | Recursos                                         | Recursos revisados              | Ver recursos          | `/recursos`                     |
| Ofertas de empleo    | **Ofertas**                                                                                                              | Ofertas                                          | Ofertas junior y prácticas      | Ver ofertas           | `/ofertas`                      |
| Motor WASM de CV     | **Encaje**                                                                                                               | Encaje                                           | Encaje de tu CV                 | Comprobar mi encaje   | `/encaje`                       |
| Agenda de eventos    | **Eventos**                                                                                                              | Eventos                                          | Eventos, open days y hackathons | Ver eventos           | `/eventos`                      |
| Ventanas anuales     | **Calendario**                                                                                                           | Calendario                                       | Calendario de procesos          | Ver calendario        | `/calendario`                   |
| Tablero Kanban       | **Candidaturas**                                                                                                         | Candidaturas                                     | Mis candidaturas                | Abrir candidaturas    | `/candidaturas`                 |
| Avisos de ofertas    | **Alertas**                                                                                                              | Alertas                                          | Alertas de ofertas por email    | Activar alertas       | `/alertas` / `/cuenta/alertas`  |
| Foro comunitario     | **Preguntas y respuestas**                                                                                               | Preguntas y respuestas                           | Preguntas y respuestas          | Hacer una pregunta    | `/comunidad/preguntas`          |
| Emparejamiento 1-a-1 | **Práctica en pareja**                                                                                                   | Práctica en pareja                               | Práctica en pareja (18+)        | Buscar pareja         | `/comunidad/practica-en-pareja` |
| Clubes y comunidades | **Asociaciones**                                                                                                         | Asociaciones y comunidades                       | Asociaciones y comunidades      | Ver asociaciones      | `/comunidad/asociaciones`       |
| Vistas por campus    | **Universidades**                                                                                                        | Universidades                                    | Tu universidad y entorno        | Buscar universidad    | `/comunidad/universidades`      |
| Colaboración         | **Contribuir**                                                                                                           | Contribuir                                       | Contribuir a Path               | Contribuir            | `/contribuir`                   |
| Acceso / Cuenta      | **Entrar** / **Mi cuenta**                                                                                               | Entrar _(sin sesión)_ · Mi cuenta _(con sesión)_ | Entrar / Mi cuenta              | Entrar · Mi cuenta    | `/entrar` / `/cuenta`           |

## 7. Qué necesita cuenta y qué no

| Funcionalidad                                                       | Sin cuenta (público / local)                  | Con cuenta (16+)                                                | Con cuenta (18+)                                                            | Dónde viven los datos                                                          |
| :------------------------------------------------------------------ | :-------------------------------------------- | :-------------------------------------------------------------- | :-------------------------------------------------------------------------- | :----------------------------------------------------------------------------- |
| Industrias, guías, subsectores, perfiles, CV y plantillas, recursos | Completo                                      | Completo                                                        | Completo                                                                    | Estático (sin datos personales)                                                |
| Diagnóstico (test 8 preguntas)                                      | Completo                                      | Completo                                                        | Completo                                                                    | No se guarda                                                                   |
| Ejercicios interactivos sin IA y banco de preguntas                 | Completo                                      | Completo                                                        | Completo                                                                    | Solo en navegador (sin envío)                                                  |
| Encaje (CV frente a industrias y ofertas)                           | Completo (hasta 3 perfiles locales)           | Igual _(opcional: sincronizar perfil sin guardar texto del CV)_ | Igual                                                                       | Navegador (WASM; el CV nunca sale del dispositivo)                             |
| Revisar CV con IA y Práctica con IA (BYOK)                          | Completo (clave API y notas en navegador)     | Igual                                                           | Igual                                                                       | Navegador (`sessionStorage`/`localStorage`; llamadas directas al proveedor IA) |
| Ofertas, Eventos y Calendario (`.ics`)                              | Completo (consulta y filtros)                 | Completo                                                        | Completo                                                                    | Lectura pública desde Supabase / catálogo                                      |
| Guardados (guías y recursos)                                        | Local en navegador                            | Sincronizado (`saved_items` en Supabase)                        | Sincronizado                                                                | Local o Supabase UE                                                            |
| Candidaturas (tablero Kanban)                                       | Local en navegador                            | Sincronizado (`applications` + importación local)               | Sincronizado                                                                | Local o Supabase UE                                                            |
| Alertas por email                                                   | Solo consulta en `/alertas`                   | Completo (crear, pausar, borrar)                                | Completo                                                                    | Supabase UE + envíos vía Resend                                                |
| Asociaciones y Universidades (consulta)                             | Completo                                      | Completo                                                        | Completo                                                                    | Estático / catálogo moderado                                                   |
| Contribuir (revisar guías, proponer fuentes/clubes/eventos)         | Completo (vía GitHub o formulario moderado)   | Completo                                                        | Completo                                                                    | GitHub / cola de revisión                                                      |
| Preguntas y respuestas (Q&A)                                        | Solo lectura                                  | Publicar y responder bajo alias (sin DMs, con reportes)         | Igual                                                                       | Supabase UE (datos mínimos, borrable RGPD)                                     |
| Práctica en pareja (_Peer Practice_)                                | Solo ver explicación y disponibilidad anónima | **Bloqueado** (redirige a Práctica con IA y Ejercicios sin IA)  | **Completo** (perfil mínimo, franjas, solicitudes y confirmación por email) | Supabase UE + Resend (email compartido solo tras aceptación mutua)             |
| Exportar y borrar datos RGPD                                        | Borrado local en navegador                    | Exportación JSON y borrado total de cuenta                      | Igual                                                                       | Supabase UE (`delete_my_account`)                                              |

## 8. Fases

Orden pensado para construir primero el esqueleto completo y limpio (todas las secciones visibles con estados honestos) y luego rellenar por impacto y menor riesgo operativo.

### Fase 0 — Higiene técnica antes de tocar el mapa

- Arreglar el bloqueo **CSP/WASM (F1)** en navegación interna para `/encaje` y `/preparacion/cv/revisar`.
- Eliminar `/semana` y bloquear `/dev/ui` y `/dev/art` en producción.
- Arreglar el bug _hover+click_ del header (F9), el guardado de `/ofertas` → `/candidaturas` con sesión iniciada y mostrar el estado logueado en el header.
- Revisar `/cuenta/bienvenida` para eliminar el campo de curso de carrera (`year`) si contradice la regla fija.

### Fase 1 — Esqueleto completo y navegación definitiva

- Aplicar la **Tabla de nombres** única en `site-data.ts`, header (4 pilares + `Empezar` + `Buscar` + `Entrar/Mi cuenta`), barra móvil, buscador `Ctrl+K` y footer.
- Construir la puerta única `/empezar` y el patrón de «Siguiente paso» al pie de todas las páginas.
- Crear todas las rutas del árbol (incluidas las vacías de Preparación, Eventos, Alertas y Comunidad) con estados honestos `En preparación`, explicando qué contendrá cada una y ofreciendo un enlace útil activo.
- Implantar redirecciones 308 (`/cv` → `/preparacion/cv/revisar`, `/practica` → `/preparacion/practica-ia`, mantener `/cuenta/encaje` → `/encaje`).

### Fase 2 — Rellenar el núcleo de valor (sin moderación de comunidad)

- Publicar el bloque **CV y carta** (`/preparacion/cv` + plantillas descargables ATS) y homogeneizar los capítulos de las 3 industrias vivas (añadir `subsectores`, `perfiles` y `sueldos` citado en consultoría).
- Completar las 3 industrias pendientes (`private-equity`, `data-science`, `inteligencia-artificial`) y sus ejercicios interactivos sin IA (`/ejercicio`), más los de banca de inversión y big law.
- Redactar las 6 guías transversales de `/preparacion/guias/*` y publicar el **Banco de preguntas** con rúbrica imprimible.
- Activar **Alertas** en producción (`ALERTS_LIVE=true`), conectar «Crear alerta con estos filtros» en `/ofertas`, conectar `saved_items` en Supabase y lanzar `/eventos` (ferias, _open days_, hackathons).

### Fase 3 — Comunidad de bajo riesgo (contenido curado y moderado)

- Lanzar **Asociaciones y comunidades** (`/comunidad/asociaciones`) y las vistas combinadas de **Universidades** (`/comunidad/universidades/[slug]`).
- Habilitar en `/contribuir` los formularios revisados para que clubes y organizadores propongan asociaciones o eventos oficiales.

### Fase 4 — Comunidad interactiva (requiere moderación y control 18+)

- Lanzar **Preguntas y respuestas** (`/comunidad/preguntas`) con alias, sin DMs, límites diarios, botón de reporte y etiqueta fija separándolo del contenido con fuente.
- Lanzar **Práctica en pareja** (`/comunidad/practica-en-pareja` y `/cuenta/practica`) con barrera estricta 18+, ocultación de email hasta aceptación mutua, sistema de reportes y pausa automática ante _no-shows_.

## 9. Preguntas abiertas que debes decidir tú

1. **Campo `year` en `/cuenta/bienvenida`:** hoy el onboarding recoge el año/curso. ¿Lo eliminamos por completo para cumplir a rajatabla la regla de no segmentar por curso, o te refieres solo a no segmentar contenido ni recomendaciones por curso?
2. **Verificación de 18+ sin pedir DNI:** para cumplir mínimos datos y RGPD, en **Práctica en pareja** basta el año de nacimiento que ya pides al crear cuenta + una declaración explícita 18+ antes de activar el perfil de práctica (sin pedir documentos de identidad). ¿Te vale ese nivel de barrera o prefieres alguna capa adicional?
3. **Edad mínima en Q&A (`/comunidad/preguntas`):** el diseño propuesto permite publicar desde los 16+ porque no hay mensajes privados y es público bajo alias. Sin embargo, en un hilo público un adulto puede responder a un menor de 16–17. ¿Prefieres dejar Q&A en **16+ solo lectura / 18+ para publicar** para ir 100 % blindado con tu regla de contacto con adultos?
4. **URLs de las herramientas de IA:** ¿prefieres anidarlas bajo Preparación (`/preparacion/cv/revisar` y `/preparacion/practica-ia`, con redirección 308 desde `/cv` y `/practica`) para que el árbol sea más limpio, o prefieres mantener las URLs cortas actuales (`/cv` y `/practica`)?
5. **Nombre visible de la industria jurídica:** en el código conviven «Big Law» y «derecho de negocios». ¿Fijamos **Big Law** como nombre oficial en menús y títulos (explicando «grandes despachos de negocios» en el subtítulo) o preferimos **Derecho de negocios**?
6. **Frecuencia de alertas para proteger el plan gratuito de Resend:** hoy `/cuenta/alertas` habla de avisos diarios. Con el límite gratuito de Resend, ¿pasamos el valor por defecto a **resumen semanal** (y solo cuando haya ofertas nuevas que encajen con los filtros) en lugar de envío diario?
7. **Sincronización del perfil de Encaje:** hoy `/encaje` dice «guardarlo también en tu cuenta llegará pronto», pero el CV no sale del navegador. ¿Quieres sincronizar solo las etiquetas/industrias detectadas en Supabase cuando haya cuenta, o prefieres dejar Encaje 100 % local y quitar esa promesa del texto?
8. **Moderación inicial de Comunidad (Fase 4):** antes de abrir Q&A y Práctica en pareja, ¿vas a moderar tú los reportes manualmente al principio o quieres exigir aprobación previa de la primera publicación de cada cuenta nueva para frenar spam desde el día 1?
