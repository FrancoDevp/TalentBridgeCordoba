# Talent Bridge Córdoba

**Plataforma inteligente de vinculación entre talento internacional y empresas de los clústeres productivos de Córdoba Capital.**

Desarrollada para articular programas como **Prácticas Pre-Profesionales** e **Inside Córdoba · Digital Nomads**, conectando a estudiantes internacionales y nómades digitales con vacantes técnicas y proyectos reales en los 9 clústeres productivos de Córdoba y las 8 universidades de la ciudad.

---

## ¿Qué resuelve?

Reemplaza la gestión manual basada en correos individuales y planillas Excel por un flujo digital centralizado, explicable y trazable que escala de ~20–30 plazas a cientos de postulaciones por ciclo sin saturar al equipo de coordinación.

### Flujo de los 3 roles (V1 — Supervisado)

1. **Estudiante**
   - Completa su perfil en 4 pasos (datos personales, carrera de entrada manual, universidad en Córdoba, idiomas, disponibilidad y habilidades cuantificadas en **escala 1–10** con alta libre de herramientas propias).
   - Puede subir su **CV personalizado (PDF/DOC/DOCX)** para RRHH y descargar en cualquier momento su **CV generado automáticamente en PDF** con formato institucional.
   - Otorga consentimiento explícito (Ley 25.326) para que Coordinación y las empresas visualicen su perfil completo y CV.
   - Explora vacantes ordenadas por afinidad, postula en 1 clic, sigue cada etapa (`Postulación → Validación Lisandro → Veredicto empresa → Devolución / Entrevista`) y puede solicitar cancelación por correo prearmado en Gmail hacia Coordinación.

2. **Coordinación — Study Córdoba (Lisandro)**
   - **Bandeja operativa** enfocada en lo accionable: cola de validación previa (individual o masiva) con **vista de ficha completa idéntica a la de Empresa**, pop-up de confirmación al validar y respuestas de empresas listas para coordinar entrevistas o devolver feedback.
   - **Directorio global** buscable de vacantes, empresas y estudiantes, con importador CSV/planilla.
   - **Alertas por categoría** (SLA vencidos, vacantes con baja oferta, entrevistas/convenios y solicitudes de privacidad Ley 25.326).
   - **Indicadores y reportes** con gráficos, vista tabla accesible y exportación a CSV.

3. **Empresa (9 clústeres de Córdoba)**
   - Publica vacantes estructuradas (1 vacante = 1 rol concreto, cupos numéricos, habilidades 1–10 y tareas de la primera semana) con **simulador en vivo** de candidatos compatibles.
   - Recibe únicamente candidatos **ya validados por Coordinación**, con datos completos, contacto directo, CV adjunto y comparativo visual **`Pedido vs. Tiene` (1–10)**.
   - Compara hasta 3 candidatos lado a lado y envía su veredicto (`OK, avancemos`, `Pedir charla / prueba` o `Descartar`) con **motivos seleccionables + texto de feedback obligatorio**.

---

## Tecnologías utilizadas

- **Frontend**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite 6](https://vite.dev/)
- **Estilos y temas**: [Tailwind CSS v4](https://tailwindcss.com/) con *design tokens* para **Modo Claro / Modo Oscuro** y tipografía **Fira Sans**
- **Enrutamiento**: [React Router v7](https://reactrouter.com/)
- **Iconografía**: [Lucide React](https://lucide.dev/)
- **Generación de CV en PDF**: [jsPDF](https://github.com/parallax/jsPDF)
- **Internacionalización**: soporte nativo **ES / EN / PT**
- **Base de datos (Etapa 2)**: esquema relacional PostgreSQL listo para [Supabase](https://supabase.com/) en [`supabase/schema.sql`](./supabase/schema.sql)
- **Despliegue**: configurado para [Vercel](https://vercel.com/) (`vercel.json`)

---

## Ejecución local

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar servidor de desarrollo
npm run dev

# 3. Compilar versión de producción
npm run build
```

La aplicación cuenta con un **Modo Demo interactivo** que permite alternar entre los 3 roles (`Estudiante`, `Empresa` y `Coordinación`), cambiar de persona/empresa y simular el paso de días para probar alertas SLA.

---

## Estructura principal

```text
src/
├── components/        # Logo, layout de portales, ficha compartida, badges y controles globales
├── data/              # Datos semilla de clústeres, universidades, empresas y estudiantes de Córdoba
├── i18n/              # Diccionario completo ES / EN / PT y contexto
├── lib/               # Motor de matching 1–10, generador de CV PDF y redacción Gmail
├── pages/             # Landing, Acceso Portal, y vistas de Estudiante, Empresa y Coordinación
├── store/             # Estado desacoplado (localStorage en Etapa 1 -> Supabase en Etapa 2)
└── theme/             # Contexto de Modo Claro / Oscuro
supabase/
└── schema.sql         # Esquema relacional PostgreSQL listo para Supabase
```
