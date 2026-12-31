// Pruebas de registrar y consultar clientes con una base de datos falsa (sin PostgreSQL).
//   node --test "backend/src/modules/customers/*.test.ts"
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Db, FilaCliente } from './clientes.repository.ts'
import {
  ClienteNoEncontradoError,
  consultarCliente,
  DocumentoDuplicadoError,
  registrarCliente,
  RucInvalidoError,
} from './clientes.service.ts'

const ID = '3f1c2a9e-7b4d-4c1a-9e2f-5a6b7c8d9e01'

function fila(cambios: Partial<FilaCliente> = {}): FilaCliente {
  return {
    id: ID,
    tipo_documento: 'RUC',
    numero_documento: '20601234565',
    nombre: 'Inversiones Andina S.A.C.',
    nombre_comercial: 'Andina Store',
    email: 'compras@andinastore.example',
    telefono: '+51987654321',
    direccion: null,
    contacto_principal: null,
    estado: 'activo',
    motivo_desactivacion: null,
    fecha_registro: new Date('2026-12-20T15:30:00Z'),
    fecha_actualizacion: new Date('2026-12-20T15:30:00Z'),
    version: 1,
    ...cambios,
  }
}

/** Base falsa: guarda cada consulta y responde con lo que le indique la prueba. */
function baseFalsa(responder: (sql: string, valores: unknown[]) => unknown[]) {
  const consultas: { sql: string; valores: unknown[] }[] = []
  const db: Db = {
    async query(sql, valores = []) {
      consultas.push({ sql, valores })
      return { rows: responder(sql, valores) as never[] }
    },
  }
  return { db, consultas }
}

const nuevo = { tipoDocumento: 'RUC' as const, numeroDocumento: '20601234565', nombre: 'Inversiones Andina S.A.C.' }

describe('registrarCliente', () => {
  it('inserta con SQL parametrizado y devuelve el cliente con su ETag', async () => {
    const { db, consultas } = baseFalsa(() => [fila()])
    const { cliente, etag } = await registrarCliente(db, nuevo)

    assert.equal(cliente.id, ID)
    assert.equal(cliente.numeroDocumento, '20601234565')
    assert.equal(cliente.fechaRegistro, '2026-12-20T15:30:00.000Z')
    assert.equal(etag, '"1"')
    // Los datos van como parámetros ($1, $2…), nunca pegados en el texto del SQL.
    assert.match(consultas[0].sql, /INSERT INTO clientes/)
    assert.doesNotMatch(consultas[0].sql, /20601234565/)
    assert.deepEqual(consultas[0].valores.slice(0, 3), ['RUC', '20601234565', 'Inversiones Andina S.A.C.'])
  })

  it('los campos opcionales que no llegan se guardan como null', async () => {
    const { db, consultas } = baseFalsa(() => [fila()])
    await registrarCliente(db, nuevo)
    assert.deepEqual(consultas[0].valores.slice(3), [null, null, null, null, null])
  })

  it('rechaza un RUC con el dígito verificador incorrecto sin tocar la base', async () => {
    const { db, consultas } = baseFalsa(() => [])
    await assert.rejects(registrarCliente(db, { ...nuevo, numeroDocumento: '20601234567' }), RucInvalidoError)
    assert.equal(consultas.length, 0)
  })

  it('un DNI no pasa por la comprobación del RUC', async () => {
    const { db } = baseFalsa(() => [fila({ tipo_documento: 'DNI', numero_documento: '45678912' })])
    const { cliente } = await registrarCliente(db, { tipoDocumento: 'DNI', numeroDocumento: '45678912', nombre: 'Carlos Mendoza' })
    assert.equal(cliente.tipoDocumento, 'DNI')
  })

  it('si el documento ya existe, lanza 409 con el id del cliente existente', async () => {
    const { db } = baseFalsa((sql) => {
      if (sql.startsWith('INSERT')) throw Object.assign(new Error('duplicate key'), { code: '23505' })
      return [{ id: ID }]
    })
    await assert.rejects(registrarCliente(db, nuevo), (error) => {
      assert.ok(error instanceof DocumentoDuplicadoError)
      assert.equal(error.clienteId, ID)
      return true
    })
  })

  it('otros errores de la base no se esconden', async () => {
    const { db } = baseFalsa(() => {
      throw new Error('sin conexión')
    })
    await assert.rejects(registrarCliente(db, nuevo), /sin conexión/)
  })
})

describe('consultarCliente', () => {
  it('devuelve el cliente cuando existe', async () => {
    const { db, consultas } = baseFalsa(() => [fila({ version: 3 })])
    const { cliente, etag } = await consultarCliente(db, ID)
    assert.equal(cliente.nombre, 'Inversiones Andina S.A.C.')
    assert.equal(etag, '"3"')
    assert.deepEqual(consultas[0].valores, [ID])
  })

  it('lanza 404 cuando no existe', async () => {
    const { db } = baseFalsa(() => [])
    await assert.rejects(consultarCliente(db, ID), ClienteNoEncontradoError)
  })
})
