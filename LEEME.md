# Plataforma RIC · Red Internacional de Consultores (Goberna)

Prototipo funcional. Abra `index.html` en el navegador: no requiere instalación.

## Qué se edita y dónde

Todo el modelo de negocio está en `assets/js/data.js`:

- `cohort`: datos de la antigua convocatoria por cohortes. Ya no se muestran en el sitio público; solo los usa el panel interno.
- `fees`: antiguo derecho de postulación. Ya no se cobra: se paga solo el plan anual. Queda para los expedientes de ejemplo.
- `tiers`: los cuatro planes oficiales de membresía (RIC Profesional US$99, RIC Internacional US$299, RIC Premium US$599 y Círculo Goberna US$999, precio ANUAL) con sus beneficios; `books` es el % de descuento en libros de cada plan. `plansNote` es la nota del asterisco; `allPlans` y `compare` son lo común a todos y la tabla comparativa (una columna por plan, en el mismo orden que `tiers`). Los ids de plan son `profesional`, `internacional`, `premium` y `circulo`, y son también el `level` de cada consultor.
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
| `#/bolsa` | Aviso público de la bolsa de trabajo (contenido bloqueado). Los miembros van a `#/portal/bolsa`, donde están los encargos |
| `#/directorio` | Directorio con mapa de la red y filtros |
| `#/consultor/:id` | Perfil público del consultor, con su carné y código de verificación |
| `#/membresia` | Niveles, comparación y Código de Ética |
| `#/postular` | «Sé parte de la RIC»: formulario en 7 pasos (`?plan=premium` deja el plan marcado). El último paso firma el código de ética y paga el plan; al pagar se crea el miembro |
| `#/seguimiento/:id` | Interno (sin enlace público): estado de postulaciones de ejemplo |
| `#/expediente/:id` | Expediente de postulación en formato A4, listo para imprimir o guardar en PDF (modelos en `muestras/`) |
| `#/portal` | Portal del miembro: publicaciones, beneficios, credencial y pagos |
| `#/comite` | Interno (sin enlace público): panel de evaluación de ejemplo |
| `#/verificar/:codigo` | Verificación pública de la credencial |

## Pendiente para producción

En el prototipo los datos se guardan en el navegador (`localStorage`). Para operar de verdad hace falta:

1. **Backend y base de datos**: postulaciones, miembros, artículos y solicitudes de clientes.
2. **Autenticación**: cuentas de miembros (portal) y del Comité (panel interno).
3. **Almacenamiento de archivos**: hoy solo se registra el nombre del CV y de los títulos.
4. **Pasarela de pagos** con cobro recurrente (Stripe, PayPal, Niubiz o Mercado Pago) para la postulación y la membresía mensual o anual.
5. **Correos automáticos** en cada cambio de etapa (recibida, entrevista, decisión, renovación).
