// Pruebas del dígito verificador del RUC. Solo usan RUC ficticios.
// Se ejecutan con el runner de Node, sin instalar nada:
//   node --test backend/src/modules/customers/ruc.test.ts
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { digitoVerificadorRuc, tieneDigitoVerificadorValido } from './ruc.ts'

describe('digitoVerificadorRuc', () => {
  it('calcula el dígito de un RUC de empresa (20)', () => {
    assert.equal(digitoVerificadorRuc('2060123456'), 5)
  })

  it('calcula el dígito de un RUC de persona natural (10)', () => {
    assert.equal(digitoVerificadorRuc('1045678912'), 4)
  })

  it('cuando 11 - resto da 10, el dígito es 0', () => {
    assert.equal(digitoVerificadorRuc('2020600013'), 0)
  })

  it('cuando 11 - resto da 11, el dígito es 1', () => {
    assert.equal(digitoVerificadorRuc('2020600004'), 1)
  })

  it('rechaza una entrada que no tiene 10 dígitos', () => {
    assert.throws(() => digitoVerificadorRuc('123'), /10 dígitos/)
    assert.throws(() => digitoVerificadorRuc('20601234AB'), /10 dígitos/)
  })
})

describe('tieneDigitoVerificadorValido', () => {
  it('acepta RUC con el dígito correcto', () => {
    for (const ruc of ['20601234565', '10456789124', '15999999996', '17123456785', '20206000130', '20206000041']) {
      assert.equal(tieneDigitoVerificadorValido(ruc), true, ruc)
    }
  })

  it('rechaza un RUC con el último dígito cambiado', () => {
    assert.equal(tieneDigitoVerificadorValido('20601234567'), false)
    assert.equal(tieneDigitoVerificadorValido('10456789121'), false)
  })

  it('rechaza textos que no tienen 11 dígitos', () => {
    for (const valor of ['', '2060123456', '206012345650', '2060123456A', ' 20601234565']) {
      assert.equal(tieneDigitoVerificadorValido(valor), false, JSON.stringify(valor))
    }
  })
})
