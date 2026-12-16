# JobMatch AI

Aplicación web mobile-first para organizar la búsqueda laboral, evaluar ofertas y llevar el seguimiento de postulaciones.

## Funcionalidades de esta primera versión
- Registro e inicio de sesión con Supabase Auth.
- Perfil profesional y preferencias editables.
- Alta y almacenamiento de ofertas en Supabase.
- Puntaje orientativo por coincidencia de palabras clave (no es todavía un modelo de IA).
- Creación y seguimiento de postulaciones.
- Estado `Pendiente de revisión` como paso previo a cualquier candidatura. La aplicación no envía postulaciones automáticamente.

## Requisitos
- Node.js 20 o superior.
- Proyecto Supabase ya creado y con el esquema inicial `profiles`, `job_offers`, `job_analyses` y `applications`.

## Configuración local
1. Copiar `.env.example` como `.env`.
2. Completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los datos del proyecto Supabase.
3. Ejecutar `npm install`.
4. Ejecutar `npm run dev`.

## Publicación en Render
Crear un **Static Site** conectado al repositorio GitHub:
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`

En Supabase, configurar la URL pública de Render en Authentication → URL Configuration → Site URL y agregarla también a Redirect URLs.

## Seguridad
- Nunca colocar `service_role` ni claves secretas en variables `VITE_*`.
- La clave publishable/anon puede estar en el cliente porque las tablas deben estar protegidas por RLS.
- No desactivar RLS para resolver errores.
- Las ofertas y postulaciones son privadas por usuario según las políticas RLS configuradas en el proyecto.

## Próximas integraciones
La búsqueda automática de vacantes y el análisis generativo con IA requieren integrar fuentes de empleo y un servicio backend seguro. No se debe exponer una clave de proveedor de IA en el navegador. Esta versión permite cargar ofertas y organizar el proceso mientras se prepara esa integración.
