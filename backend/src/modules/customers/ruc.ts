// Validación del dígito verificador del RUC (módulo 11).
//
// El contrato (docs/api/clientes/openapi.yaml) ya valida la forma del RUC con un patrón:
// 11 dígitos que empiezan con 10, 15, 17 o 20. Lo que un patrón no puede comprobar es
// que el último dígito sea el correcto, y eso es lo que hace este archivo.
// No repite las reglas del contrato: solo agrega la comprobación que falta.

// Peso de cada uno de los 10 primeros dígitos, en orden.
const PESOS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const

/**
 * Calcula el dígito verificador a partir de los 10 primeros dígitos del RUC.
 *
 * 1. Se multiplica cada dígito por su peso y se suman los resultados.
 * 2. Se resta a 11 el resto de dividir esa suma entre 11.
 * 3. Si sale 10, el dígito es 0; si sale 11, el dígito es 1.
 */
export function digitoVerificadorRuc(primerosDiez: string): number {
  if (!/^[0-9]{10}$/.test(primerosDiez)) {
    throw new Error('Se esperan exactamente 10 dígitos')
  }

  let suma = 0
  for (let i = 0; i < PESOS.length; i++) {
    suma += Number(primerosDiez[i]) * PESOS[i]
  }

  const resultado = 11 - (suma % 11)
  if (resultado === 10) return 0
  if (resultado === 11) return 1
  return resultado
}

/** Indica si el último dígito del RUC coincide con su dígito verificador. */
export function tieneDigitoVerificadorValido(ruc: string): boolean {
  if (!/^[0-9]{11}$/.test(ruc)) return false
  return digitoVerificadorRuc(ruc.slice(0, 10)) === Number(ruc[10])
}
