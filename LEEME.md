# Plataforma RIC · Red Internacional de Consultores (Goberna)

Prototipo funcional. Abra `index.html` en el navegador: no requiere instalación.

## Qué se edita y dónde

Todo el modelo de negocio está en `assets/js/data.js`:

- `cohort`: convocatoria vigente (fechas de cierre, decisión, inicio y cupos).
- `fees`: derecho de postulación (US$50 externos, US$30 estudiantes).
- `tiers`: los tres planes de membresía (Vitrina US$99, Profesional US$299, Élite US$599, precio ANUAL) con sus beneficios; `allPlans` y `compare` son lo común a todos y la tabla comparativa.
- `ethics`: los tres compromisos del Código de ética (Confidencialidad, Ética y Exclusividad).
- `areas`: las siete áreas de especialización; cada una es una medalla en el perfil del consultor.
- `jobs`: ofertas de ejemplo de la bolsa de trabajo.
- `index` y `threshold`: rúbrica del Índice RIC y puntaje mínimo de admisión (70).
- `links`: URLs reales de la Escuela de Gobierno, la Librería, Publicaciones y Contacto.
- `consultants`: **perfiles de ejemplo**. Reemplácelos por la base real.

## Rutas

| Ruta | Para quién |
|---|---|
| `#/` | Página principal de la RIC |
| `#/bolsa` | Bolsa de trabajo (encargos para consultores) |
| `#/directorio` | Directorio con mapa de la red y filtros |
| `#/consultor/:id` | Perfil público del consultor, con foto o con carnet (`?v=carnet`) |
| `#/membresia` | Niveles, comparación y Código de Ética |
| `#/postular` | Formulario de postulación en 7 pasos |
| `#/seguimiento/:id` | Estado de la postulación y activación de la membresía |
| `#/expediente/:id` | Expediente de postulación en formato A4, listo para imprimir o guardar en PDF (modelos en `muestras/`) |
| `#/portal` | Portal del miembro: publicaciones, beneficios, credencial y pagos |
| `#/comite` | Panel interno del Comité de Admisión |
| `#/verificar/:codigo` | Verificación pública de la credencial |

## Pendiente para producción

En el prototipo los datos se guardan en el navegador (`localStorage`). Para operar de verdad hace falta:

1. **Backend y base de datos**: postulaciones, miembros, artículos y solicitudes de clientes.
2. **Autenticación**: cuentas de miembros (portal) y del Comité (panel interno).
3. **Almacenamiento de archivos**: hoy solo se registra el nombre del CV y de los títulos.
4. **Pasarela de pagos** con cobro recurrente (Stripe, PayPal, Niubiz o Mercado Pago) para la postulación y la membresía mensual o anual.
5. **Correos automáticos** en cada cambio de etapa (recibida, entrevista, decisión, renovación).
