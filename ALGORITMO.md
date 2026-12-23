# Documentación del Algoritmo del RFC (Personas Físicas)

Implementación basada en el **Instructivo para la formación del Registro Federal de Contribuyentes** de la Secretaría de Hacienda y Crédito Público (SHCP / SAT), publicado mediante la solicitud de información **INFOMEX 0610100135506**.

## 1. Raíz de 10 posiciones (Reglas 1–10)

1. **Regla 1:** Inicial + primera vocal interna del apellido paterno + inicial del apellido materno + inicial del nombre.
2. **Regla 2:** Fecha de nacimiento en formato `AAMMDD`.
3. **Regla 3:** Letras compuestas `CH` → `C` y `LL` → `L`.
4. **Regla 4:** Si el apellido paterno tiene 1 o 2 letras (con ambos apellidos presentes): inicial del paterno + inicial del materno + 2 primeras letras del nombre.
5. **Regla 5:** En apellidos compuestos se toma la primera palabra (después de omitir partículas del Anexo 5).
6. **Regla 6:** En nombres compuestos (2 o más palabras), si la primera es `MARIA`, `MA`, `MA.`, `JOSE`, `J` o `J.`, se omite y se utiliza la siguiente palabra.
7. **Regla 7:** Con un solo apellido (sin paterno o sin materno): 2 primeras letras del único apellido + 2 primeras letras del nombre.
8. **Regla 8 (Anexo 5):** Se omiten las partículas `DE, LA, LAS, MC, VON, DEL, LOS, Y, MAC, VAN, MI`.
9. **Regla 9 (Anexo 4):** Si las 4 letras forman una de las **41 palabras inconvenientes** oficiales del SAT, se sustituye la 4.ª letra por `X`.
10. **Regla 10:** Se excluyen signos especiales dentro de las palabras (`'`, `-`, `.`, `,`, `/`). En las 4 letras iniciales, `Ñ` se sustituye por `X`.

## 2. Anexo 4 — 41 palabras inconvenientes oficiales

`BUEI, BUEY, CACA, CACO, CAGA, CAGO, CAKA, CAKO, COGE, COJA, COJE, COJI, COJO, CULO, FETO, GUEY, JOTO, KACA, KACO, KAGA, KAGO, KAKA, KOGE, KOJO, KULO, MAME, MAMO, MEAR, MEAS, MEON, MION, MOCO, MULA, PEDA, PEDO, PENE, PUTA, PUTO, QULO, RATA, RUIN`.

## 3. Clave diferenciadora de homonimia (Anexos 1 y 2)

- Orden del nombre completo: `APELLIDO_PATERNO APELLIDO_MATERNO NOMBRE(S)`, sin acentos ni diéresis, conservando `Ñ` (`40`) y `&` (`10`).
- Prefijo `0` + código de 2 dígitos por carácter (Anexo 1).
- Suma de `parseInt(cadena.slice(i, i + 2), 10) * parseInt(cadena[i + 1], 10)`.
- `ultimosTres = suma % 1000`; `cociente = Math.floor(ultimosTres / 34)`; `residuo = ultimosTres % 34`.
- Conversión con el alfabeto de 34 caracteres del Anexo 2: `123456789ABCDEFGHIJKLMNPQRSTUVWXYZ`.

## 4. Dígito verificador (Anexo 3)

- Pesos descendentes `13..2` sobre los 12 caracteres (`RFC10 + homonimia`), con `0-9 = 0..9`, `A-N = 10..23`, `& = 24`, `O-Z = 25..36`, espacio `= 37`, `Ñ = 38`.
- `residuo = suma % 11`: si `0` → `0`; si `11 - residuo === 10` → `A`; otro → `11 - residuo`.

## 5. Fuentes verificadas

- Instructivo SHCP/SAT (INFOMEX 0610100135506), reproducido en:
  - https://solucionfactible.com/sfic/capitulos/timbrado/rfc-persona-fisica.jsp
  - https://solucionfactible.com/sfic/capitulos/timbrado/rfc-clave-direfenciadora-homonimia.jsp
  - https://solucionfactible.com/sfic/capitulos/timbrado/rfc-digito-verificador.jsp
  - https://solucionfactible.com/sfic/capitulos/timbrado/rfc-anexos.jsp
  - https://solucionfactible.com/sfic/resources/files/palabrasInconvenientes-rfc.pdf
- Vectores de prueba contrastados con https://github.com/josketres/rfc-facil-js
- Portal oficial del SAT para CSF: https://www.sat.gob.mx/portal/public/tramites/constancia-de-situacion-fiscal
- SAT ID: https://satid.sat.gob.mx/
