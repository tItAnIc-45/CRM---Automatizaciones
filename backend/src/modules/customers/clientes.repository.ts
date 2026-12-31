// Consultas SQL de clientes (PostgreSQL, SQL parametrizado como pide stack_crm.md).
//
// No importa `pg` directamente: recibe cualquier objeto con un método `query` igual al de
// `pg.Pool`. Así se puede probar sin base de datos y conectar después a la de Kevin.
// Los nombres de tabla y columnas son una propuesta: se confirman con Sebastián (modelo ER).

export interface Db {
  query<Fila>(sql: string, valores?: unknown[]): Promise<{ rows: Fila[] }>
}

export type TipoDocumento = 'DNI' | 'RUC' | 'CE'

/** Fila de la tabla `clientes`, tal como la devuelve PostgreSQL. */
export interface FilaCliente {
  id: string
  tipo_documento: TipoDocumento
  numero_documento: string
  nombre: string
  nombre_comercial: string | null
  email: string | null
  telefono: string | null
  direccion: string | null
  contacto_principal: string | null
  estado: 'activo' | 'inactivo'
  motivo_desactivacion: string | null
  fecha_registro: Date
  fecha_actualizacion: Date
  version: number
}

/** Datos para registrar un cliente (ya validados con el esquema del contrato). */
export interface ClienteNuevo {
  tipoDocumento: TipoDocumento
  numeroDocumento: string
  nombre: string
  nombreComercial?: string | null
  email?: string | null
  telefono?: string | null
  direccion?: string | null
  contactoPrincipal?: string | null
}

// Columnas explícitas: nunca `SELECT *` (sección 6 del stack: respuestas con campos explícitos).
const COLUMNAS = `id, tipo_documento, numero_documento, nombre, nombre_comercial, email, telefono,
  direccion, contacto_principal, estado, motivo_desactivacion, fecha_registro,
  fecha_actualizacion, version`

/** Inserta un cliente activo. Si el documento ya existe, PostgreSQL lanza el error 23505. */
export async function insertarCliente(db: Db, datos: ClienteNuevo): Promise<FilaCliente> {
  const { rows } = await db.query<FilaCliente>(
    `INSERT INTO clientes (tipo_documento, numero_documento, nombre, nombre_comercial, email,
       telefono, direccion, contacto_principal)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${COLUMNAS}`,
    [
      datos.tipoDocumento,
      datos.numeroDocumento,
      datos.nombre,
      datos.nombreComercial ?? null,
      datos.email ?? null,
      datos.telefono ?? null,
      datos.direccion ?? null,
      datos.contactoPrincipal ?? null,
    ],
  )
  return rows[0]
}

/** Busca un cliente por su id. Devuelve `null` si no existe. */
export async function buscarClientePorId(db: Db, id: string): Promise<FilaCliente | null> {
  const { rows } = await db.query<FilaCliente>(`SELECT ${COLUMNAS} FROM clientes WHERE id = $1`, [id])
  return rows[0] ?? null
}

/** Busca el id del cliente que ya tiene ese documento (para responder el 409). */
export async function buscarIdPorDocumento(
  db: Db,
  tipoDocumento: TipoDocumento,
  numeroDocumento: string,
): Promise<string | null> {
  const { rows } = await db.query<{ id: string }>(
    'SELECT id FROM clientes WHERE tipo_documento = $1 AND numero_documento = $2',
    [tipoDocumento, numeroDocumento],
  )
  return rows[0]?.id ?? null
}
