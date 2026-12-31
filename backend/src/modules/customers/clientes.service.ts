// Lógica de negocio de clientes: registrar y consultar.
// No depende de Fastify ni de Express: las rutas solo llaman a estas funciones y convierten
// los errores en las respuestas del contrato (409, 404, 400).

import {
  buscarClientePorId,
  buscarIdPorDocumento,
  insertarCliente,
  type ClienteNuevo,
  type Db,
  type FilaCliente,
} from './clientes.repository.ts'
import { tieneDigitoVerificadorValido } from './ruc.ts'

/** Cliente con la forma del contrato (camelCase). */
export interface Cliente {
  id: string
  tipoDocumento: FilaCliente['tipo_documento']
  numeroDocumento: string
  nombre: string
  nombreComercial: string | null
  email: string | null
  telefono: string | null
  direccion: string | null
  contactoPrincipal: string | null
  estado: FilaCliente['estado']
  motivoDesactivacion: string | null
  fechaRegistro: string
  fechaActualizacion: string
}

export interface ClienteConVersion {
  cliente: Cliente
  /** Va en la cabecera ETag de la respuesta. */
  etag: string
}

/** 400: el RUC tiene la forma correcta pero su dígito verificador no coincide. */
export class RucInvalidoError extends Error {
  campo = 'numeroDocumento'
  constructor() {
    super('El dígito verificador del RUC no es válido.')
  }
}

/** 409: ya existe un cliente con ese documento. */
export class DocumentoDuplicadoError extends Error {
  clienteId: string | null
  constructor(clienteId: string | null) {
    super('Ya existe un cliente con ese documento.')
    this.clienteId = clienteId
  }
}

/** 404: no existe un cliente con ese id. */
export class ClienteNoEncontradoError extends Error {
  constructor() {
    super('Cliente no encontrado.')
  }
}

// Código de PostgreSQL para "valor duplicado en una restricción única".
const VIOLACION_UNICA = '23505'

function esViolacionUnica(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === VIOLACION_UNICA
}

/** Convierte la fila de la base en el cliente que devuelve la API. */
export function aCliente(fila: FilaCliente): ClienteConVersion {
  return {
    cliente: {
      id: fila.id,
      tipoDocumento: fila.tipo_documento,
      numeroDocumento: fila.numero_documento,
      nombre: fila.nombre,
      nombreComercial: fila.nombre_comercial,
      email: fila.email,
      telefono: fila.telefono,
      direccion: fila.direccion,
      contactoPrincipal: fila.contacto_principal,
      estado: fila.estado,
      motivoDesactivacion: fila.motivo_desactivacion,
      fechaRegistro: fila.fecha_registro.toISOString(),
      fechaActualizacion: fila.fecha_actualizacion.toISOString(),
    },
    etag: `"${fila.version}"`,
  }
}

/**
 * POST /api/clientes. Los datos ya llegan validados con el esquema `ClienteNuevo` del contrato;
 * aquí solo se agrega lo que el esquema no puede comprobar (el dígito verificador del RUC).
 */
export async function registrarCliente(db: Db, datos: ClienteNuevo): Promise<ClienteConVersion> {
  if (datos.tipoDocumento === 'RUC' && !tieneDigitoVerificadorValido(datos.numeroDocumento)) {
    throw new RucInvalidoError()
  }

  try {
    return aCliente(await insertarCliente(db, datos))
  } catch (error) {
    if (esViolacionUnica(error)) {
      const id = await buscarIdPorDocumento(db, datos.tipoDocumento, datos.numeroDocumento)
      throw new DocumentoDuplicadoError(id)
    }
    throw error
  }
}

/** GET /api/clientes/{id}. */
export async function consultarCliente(db: Db, id: string): Promise<ClienteConVersion> {
  const fila = await buscarClientePorId(db, id)
  if (!fila) throw new ClienteNoEncontradoError()
  return aCliente(fila)
}
