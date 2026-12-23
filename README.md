# Calculadora de RFC Mexicano (RFC MX)

Webapp estática, gratuita y 100% client-side (HTML5 + CSS3 + JavaScript puro) para calcular el **Registro Federal de Contribuyentes (RFC)** mexicano de Personas Físicas con homoclave, dígito verificador, comparación opcional contra CURP y resumen imprimible (hoja tamaño carta o tarjeta recortable de 85.6 × 54 mm).

- **URL en producción:** https://calculadora-rfc-mx.pages.dev/
- **Aviso importante:** Herramienta informativa independiente, **sin validez oficial ante el SAT**. No sustituye la Constancia de Situación Fiscal (CSF) ni la Cédula de Identificación Fiscal (CIF).

## Características

- Implementación fiel al *Instructivo para la formación del RFC* (SHCP/SAT, solicitud INFOMEX `0610100135506`), Reglas 1–10 y Anexos 1–5.
- Lista exacta de las **41 palabras inconvenientes** del Anexo 4 (sin confundirlas con las 81 palabras de CURP/RENAPO).
- Validación estricta de fechas reales (rechaza fechas inexistentes como 30 de febrero o 29 de febrero en año no bisiesto, fechas anteriores a 1900 y fechas futuras).
- Desglose paso a paso de cada regla aplicada.
- Comparador opcional de CURP (18 caracteres) con explicación de diferencias legítimas entre RFC y CURP.
- Soporte opcional de homoclave manual para imprimir tu ficha informativa con la homoclave asignada por el SAT.
- Impresión optimizada (`@media print`) en **Hoja tamaño carta** o **Tarjeta credencial** (ISO/IEC 7810 ID-1) con aviso visible de "SIN VALIDEZ OFICIAL ANTE EL SAT".
- Sin backend, sin cookies, sin IA (100% determinista y privado).

## Pruebas

```bash
npm test
```

## Notas de mantenimiento

- El correo de contacto en `contacto.html` (`juanma280597+rfc@gmail.com`) es un alias provisional que puede ajustarse si se prefiere otra dirección.
- Consulta `ALGORITMO.md` para la documentación técnica completa y las fuentes verificadas.
