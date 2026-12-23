# API de clientes · propuesta (primera etapa)

Autor: Wimmer Román · Estado: **propuesta sujeta a revisión** (no está implementada).

El contrato completo está en [`openapi.yaml`](./openapi.yaml) (OpenAPI 3.0.3).
Se puede ver como página con `npx @redocly/cli build-docs docs/api/clientes/openapi.yaml`.

Corresponde al módulo `backend/src/modules/customers` de la arquitectura de `stack_crm.md`
(TypeScript sobre Node.js con Fastify o Express, PostgreSQL con `pg`).

## Endpoints

| Acción | Método y ruta | Éxito | Errores |
|---|---|---|---|
| Listar y buscar | `GET /api/clientes?busqueda=&estado=&pagina=&tamanoPagina=` | 200 | 400, 401 |
| Registrar | `POST /api/clientes` | 201 + `Location` | 400, 401, 403, 409 |
| Consultar uno | `GET /api/clientes/{id}` | 200 + `ETag` | 401, 404 |
| Actualizar | `PATCH /api/clientes/{id}` (opcional `If-Match`) | 200 | 400, 401, 403, 404, 409, 412 |
| Desactivar | `POST /api/clientes/{id}/desactivar` | 200 | 400, 401, 403, 404, 409 |
| Reactivar (opcional) | `POST /api/clientes/{id}/reactivar` | 200 | 401, 403, 404, 409 |

## Decisiones

1. **Independiente del framework.** El contrato sirve igual con Fastify o con Express. Los
   esquemas son JSON Schema, así que pueden ser **la única validación** del backend
   (Fastify los usa directamente), como pide el stack: una sola estrategia, sin duplicar.
2. **No se borra a nadie.** Desactivar cambia `estado` a `inactivo` y guarda el `motivo`, para
   conservar el historial de oportunidades, suscripciones y licencias. No hay `DELETE`.
3. **Identificador UUID.** El `id` es un UUID (PostgreSQL `uuid`), útil para identificar al
   mismo cliente entre el CRM y los productos licenciados sin exponer un contador.
4. **Documento único.** `tipoDocumento` + `numeroDocumento` no se repiten (409 si ya existe) y
   no se editan con `PATCH`.
   - DNI: 8 dígitos · RUC: 11 dígitos que empiezan con 10, 15, 17 o 20 · CE: 9 a 12 caracteres.
5. **`PATCH` solo con lo que cambia** (al menos un campo) y campos explícitos en las respuestas.
6. **Cambios a la vez:** `GET` devuelve un `ETag` (por ejemplo, una columna `version`); si se
   envía en `If-Match` y otra persona cambió el cliente, responde 412 en vez de pisar sus cambios.
7. **Errores** en `application/problem+json` (RFC 7807), con errores por campo en los 400.
8. **Sesión del personal interno** (401 sin sesión, 403 sin permiso por rol/acción). El mecanismo
   exacto (cookie o token) queda por definir; nunca es una credencial de los productos.
9. **Auditoría:** registrar, actualizar, desactivar y reactivar se guardan en el registro de
   auditoría (sección 6 del stack).
10. **Lista paginada:** `{ datos, pagina, tamanoPagina, total }`, de 20 en 20 (máximo 100).

## Preguntas abiertas

- ¿Qué roles pueden registrar, editar y desactivar clientes?
- ¿El cliente es la **organización** y sus **contactos autorizados** van en otro recurso
  (por ejemplo, `/api/clientes/{id}/contactos`)? El stack los menciona en "Administración de clientes".
- ¿Rutas y campos en español (`/api/clientes`) o en inglés como los módulos (`/api/customers`)?
- ¿Se necesitan más campos (rubro, país, distrito, etc.)?
- ¿Se versiona la API desde el inicio (`/api/v1/...`)?
