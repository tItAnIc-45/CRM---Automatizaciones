# API de clientes · propuesta (primera etapa)

Autor: Wimmer Román · Estado: **propuesta sujeta a revisión** (no está implementada).

El contrato completo está en [`openapi.yaml`](./openapi.yaml) (OpenAPI 3.0.3).
Se puede ver como página con `npx @redocly/cli build-docs docs/api/clientes/openapi.yaml`.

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

1. **Sigue el stack del CRM** (ASP.NET Core 8, EF Core, SQL Server): rutas `api/...` como
   `N8nController`, JSON en camelCase y errores `ProblemDetails` (RFC 7807), que ASP.NET Core
   devuelve por defecto con `[ApiController]`.
2. **No se borra a nadie.** Desactivar cambia `estado` a `inactivo` y guarda el `motivo`, para
   conservar el historial de oportunidades y licencias. No hay `DELETE`.
3. **Documento único.** `tipoDocumento` + `numeroDocumento` no se repiten (409 si ya existe) y
   no se editan con `PATCH`.
   - DNI: 8 dígitos · RUC: 11 dígitos que empiezan con 10, 15, 17 o 20 · CE: 9 a 12 caracteres.
4. **`PATCH` solo con lo que cambia** (al menos un campo).
5. **Cambios a la vez:** `GET` devuelve un `ETag`; si se envía en `If-Match` y otra persona
   cambió el cliente, responde 412 en vez de pisar sus cambios.
6. **Sesión:** la misma cookie de ASP.NET Identity del CRM (401 sin sesión, 403 sin permiso).
7. **Lista paginada:** `{ datos, pagina, tamanoPagina, total }`, de 20 en 20 (máximo 100).

## Relación con lo que ya existe

- El modelo `Contacto` actual sirve para campañas y mensajes (WhatsApp, segmentos). El
  **cliente** es quien compra productos y licencias; un contacto puede convertirse en cliente
  más adelante (por ejemplo con un `contactoId` opcional). Queda para conversarlo.

## Preguntas abiertas

- ¿Qué roles pueden registrar y desactivar clientes?
- ¿El cliente se enlaza con `Contacto` o es una tabla aparte?
- ¿Se necesitan más campos (distrito, rubro, fecha de nacimiento, etc.)?
