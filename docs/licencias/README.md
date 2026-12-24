# Prototipo de estados de licencias

Esta propuesta es un prototipo aislado; las reglas quedan sujetas a revisión y aprobación antes de integrarse al CRM.

## Estados y reglas propuestas

- **Pendiente de activación** (`pending_activation`): la fecha de consulta es anterior a `startsAt`. La licencia se activa automáticamente al llegar a esa fecha, siempre que no esté suspendida o cancelada.
- **Activa** (`active`): la fecha de consulta está entre `startsAt` y `expiresAt`, ambos inclusive.
- **Vencida** (`expired`): la fecha de consulta es posterior a `expiresAt`. La licencia deja de estar vigente al día siguiente de su fecha final.
- **Suspendida** (`suspended`): existe una suspensión manual. Se mantiene este estado aunque la fecha de inicio sea futura o el periodo haya vencido; al levantarla, se vuelve a calcular el estado por fechas.
- **Cancelada** (`cancelled`): existe una cancelación manual. Es un estado terminal y prevalece sobre la suspensión y las fechas.

El orden de evaluación es cancelación, suspensión y luego fechas. Así, las condiciones manuales quedan visibles y la cancelación siempre prevalece.

## Activación, suspensión y renovación

- Las fechas por sí solas determinan la activación; no se requiere un cambio manual para pasar de pendiente a activa.
- La suspensión y la cancelación son condiciones explícitas. El prototipo no realiza esas acciones ni modifica registros: únicamente recibe las condiciones y calcula el estado.
- La renovación se registra cuando el pago o la aprobación estén confirmados. Si se renueva antes o durante la vigencia, se conserva `startsAt` y se extiende `expiresAt` desde el vencimiento vigente, sin solapamientos ni días descubiertos. Si se renueva después del vencimiento, se propone iniciar un nuevo periodo en la fecha efectiva de renovación. No se renueva una licencia cancelada; una licencia suspendida requiere resolver primero la suspensión.
- El prototipo recibe las fechas resultantes (`startsAt` y `expiresAt`); no procesa pagos, periodos contratados ni cambios de fechas.

## Uso y pruebas

Las fechas deben proporcionarse como fechas calendario válidas en formato `YYYY-MM-DD`, sin hora ni zona horaria. Las fechas inválidas o un rango donde `startsAt` sea posterior a `expiresAt` producen un `RangeError`.

Con Node.js 24 o posterior:

```powershell
node --experimental-strip-types --test docs\licencias\prototipo.test.ts
```

La suite cubre activación pendiente, periodo activo, límites inclusivos, vencimiento, suspensión, cancelación y validación de fechas.
