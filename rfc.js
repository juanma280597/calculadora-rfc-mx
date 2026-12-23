/**
 * Calculadora determinista de RFC mexicano (Personas Físicas)
 * Basada en el "Instructivo para la formación del Registro Federal de Contribuyentes"
 * (SHCP / SAT, solicitud INFOMEX 0610100135506, Reglas 1–10 y Anexos 1–5).
 *
 * 100% client-side, sin dependencias externas.
 * Compatible con navegador (window.RfcMx) y Node.js (CommonJS).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RfcMx = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Anexo 4 oficial (SHCP / INFOMEX 0610100135506): 41 palabras inconvenientes
  const PALABRAS_INCONVENIENTES = new Set([
    "BUEI", "BUEY", "CACA", "CACO", "CAGA", "CAGO", "CAKA", "CAKO",
    "COGE", "COJA", "COJE", "COJI", "COJO", "CULO", "FETO", "GUEY",
    "JOTO", "KACA", "KACO", "KAGA", "KAGO", "KAKA", "KOGE", "KOJO",
    "KULO", "MAME", "MAMO", "MEAR", "MEAS", "MEON", "MION", "MOCO",
    "MULA", "PEDA", "PEDO", "PENE", "PUTA", "PUTO", "QULO", "RATA",
    "RUIN",
  ]);

  // Anexo 5 oficial (Personas Físicas): artículos, preposiciones, conjunciones y contracciones
  const PARTICULAS_OMITIR = new Set([
    "DE", "LA", "LAS", "MC", "VON", "DEL", "LOS", "Y", "MAC", "VAN", "MI",
  ]);

  // Regla 6: nombres de uso muy frecuente que se omiten en nombres compuestos
  const NOMBRES_COMUNES_OMITIR = new Set(["JOSE", "MARIA", "MA", "J"]);

  // Anexo 1 oficial: tabla de valores de 2 dígitos para clave diferenciadora de homonimia
  const TABLA_HOMONIMIA = Object.freeze({
    " ": "00", "0": "00", "1": "01", "2": "02", "3": "03", "4": "04",
    "5": "05", "6": "06", "7": "07", "8": "08", "9": "09", "&": "10",
    A: "11", B: "12", C: "13", D: "14", E: "15", F: "16", G: "17",
    H: "18", I: "19", J: "21", K: "22", L: "23", M: "24", N: "25",
    O: "26", P: "27", Q: "28", R: "29", S: "32", T: "33", U: "34",
    V: "35", W: "36", X: "37", Y: "38", Z: "39", "Ñ": "40",
  });

  // Anexo 2 oficial: alfabeto base 34 (omite el 0 y la O)
  const ALFABETO_HOMONIMIA = "123456789ABCDEFGHIJKLMNPQRSTUVWXYZ";

  // Anexo 3 oficial: tabla de valores para el dígito verificador (módulo 11)
  const TABLA_DIGITO_VERIFICADOR = Object.freeze({
    "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9,
    A: 10, B: 11, C: 12, D: 13, E: 14, F: 15, G: 16, H: 17, I: 18, J: 19,
    K: 20, L: 21, M: 22, N: 23, "&": 24, O: 25, P: 26, Q: 27, R: 28, S: 29,
    T: 30, U: 31, V: 32, W: 33, X: 34, Y: 35, Z: 36, " ": 37, "Ñ": 38,
  });

  const ENTIDADES_CURP = new Set([
    "AS", "BC", "BS", "CC", "CL", "CM", "CS", "CH", "DF", "DG", "GT",
    "GR", "HG", "JC", "MC", "MN", "MS", "NT", "NL", "OC", "PL", "QT",
    "QR", "SP", "SL", "SR", "TC", "TS", "TL", "VZ", "YN", "ZS", "NE",
  ]);

  /**
   * Quita acentos y diéresis preservando la Ñ.
   */
  function quitarAcentosPreservandoEne(texto) {
    return String(texto || "")
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u0302]/g, "")
      .replace(/[\u0304-\u036f]/g, "")
      .replace(/N\u0303/g, "Ñ")
      .normalize("NFC");
  }

  /**
   * Normaliza un campo (nombre o apellido) para la formación de las 4 letras.
   * Elimina caracteres especiales dentro de palabras (Regla 10: O'farril -> OFARRIL, Ma. -> MA).
   */
  function normalizarParaLetras(texto) {
    return quitarAcentosPreservandoEne(texto)
      .replace(/['’´.,/\-]/g, "")
      .replace(/[^A-ZÑ\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Normaliza el nombre completo para el cálculo de homonimia (Anexo 1).
   * Conserva Ñ, &, dígitos y espacios; elimina signos de puntuación.
   */
  function normalizarParaHomonimia(texto) {
    return quitarAcentosPreservandoEne(texto)
      .replace(/['’´.,/\-]/g, "")
      .replace(/[^A-ZÑ0-9&\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  /**
   * Omite partículas del Anexo 5 (DE, LA, LAS, MC, VON, DEL, LOS, Y, MAC, VAN, MI).
   * Si todas las palabras fueran partículas, conserva las originales para no devolver vacío.
   */
  function filtrarParticulas(textoNormalizado) {
    const palabras = textoNormalizado.split(" ").filter(Boolean);
    if (palabras.length === 0) return { palabras: [], omitidas: [] };
    const filtradas = [];
    const omitidas = [];
    for (const p of palabras) {
      if (PARTICULAS_OMITIR.has(p)) {
        omitidas.push(p);
      } else {
        filtradas.push(p);
      }
    }
    if (filtradas.length === 0) {
      return { palabras, omitidas: [] };
    }
    return { palabras: filtradas, omitidas };
  }

  function esVocal(ch) {
    return ch === "A" || ch === "E" || ch === "I" || ch === "O" || ch === "U";
  }

  function primeraVocalInterna(palabra) {
    for (let i = 1; i < palabra.length; i++) {
      if (esVocal(palabra[i])) return palabra[i];
    }
    return "X";
  }

  function sustituirEnePorX(texto) {
    return texto.replace(/Ñ/g, "X");
  }

  /**
   * Valida una fecha YYYY-MM-DD: formato correcto, calendario real, año >= 1900 y no futura.
   */
  function validarFechaNacimiento(fechaStr, referenciaHoy) {
    if (typeof fechaStr !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fechaStr.trim())) {
      return { valida: false, error: "Ingresa una fecha válida en formato AAAA-MM-DD." };
    }
    const [anioStr, mesStr, diaStr] = fechaStr.trim().split("-");
    const anio = parseInt(anioStr, 10);
    const mes = parseInt(mesStr, 10);
    const dia = parseInt(diaStr, 10);

    if (anio < 1900) {
      return { valida: false, error: "El año de nacimiento debe ser 1900 o posterior." };
    }
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) {
      return { valida: false, error: "La fecha ingresada no existe en el calendario." };
    }

    const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));
    if (
      fechaUtc.getUTCFullYear() !== anio ||
      fechaUtc.getUTCMonth() !== mes - 1 ||
      fechaUtc.getUTCDate() !== dia
    ) {
      return {
        valida: false,
        error: `La fecha ${diaStr}/${mesStr}/${anioStr} no existe en el calendario.`,
      };
    }

    const hoy = referenciaHoy instanceof Date ? referenciaHoy : new Date();
    const hoyUtc = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    if (fechaUtc.getTime() > hoyUtc) {
      return { valida: false, error: "La fecha de nacimiento no puede estar en el futuro." };
    }

    return {
      valida: true,
      anio,
      mes,
      dia,
      yy: anioStr.slice(-2),
      mm: mesStr,
      dd: diaStr,
      codigoFecha: `${anioStr.slice(-2)}${mesStr}${diaStr}`,
    };
  }

  /**
   * Calcula los 2 caracteres de la clave diferenciadora de homonimia (Anexos 1 y 2).
   */
  function calcularHomonimia(nombreCompleto) {
    const limpio = normalizarParaHomonimia(nombreCompleto);
    let cadena = "0";
    for (let i = 0; i < limpio.length; i++) {
      const ch = limpio[i];
      cadena += TABLA_HOMONIMIA[ch] !== undefined ? TABLA_HOMONIMIA[ch] : "00";
    }

    let suma = 0;
    for (let i = 0; i < cadena.length - 1; i++) {
      const par = parseInt(cadena.slice(i, i + 2), 10);
      const segundo = parseInt(cadena[i + 1], 10);
      suma += par * segundo;
    }

    const ultimosTres = suma % 1000;
    const cociente = Math.floor(ultimosTres / 34);
    const residuo = ultimosTres % 34;

    return {
      homonimia: ALFABETO_HOMONIMIA[cociente] + ALFABETO_HOMONIMIA[residuo],
      nombreNormalizado: limpio,
      suma,
      ultimosTres,
      cociente,
      residuo,
    };
  }

  /**
   * Calcula el dígito verificador (posición 13) con módulo 11 (Anexo 3).
   */
  function calcularDigitoVerificador(rfc12) {
    const clave = String(rfc12 || "").toUpperCase();
    if (clave.length !== 12) {
      throw new Error("Se requieren exactamente 12 caracteres para el dígito verificador.");
    }
    let suma = 0;
    for (let i = 0; i < 12; i++) {
      const valor = TABLA_DIGITO_VERIFICADOR[clave[i]] !== undefined
        ? TABLA_DIGITO_VERIFICADOR[clave[i]]
        : 0;
      suma += valor * (13 - i);
    }
    const residuo = suma % 11;
    let digito;
    if (residuo === 0) {
      digito = "0";
    } else if (11 - residuo === 10) {
      digito = "A";
    } else {
      digito = String(11 - residuo);
    }
    return { digito, suma, residuo };
  }

  /**
   * Valida una CURP de 18 caracteres y la compara contra el RFC calculado.
   */
  function validarYCompararCurp(curpInput, rfcResultado) {
    const curp = String(curpInput || "").toUpperCase().trim().replace(/\s+/g, "");
    if (!curp) {
      return { ingresada: false, valida: false, mensajes: [] };
    }

    const regexCurp = /^([A-Z][AEIOUX][A-Z]{2})(\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])([HM])([A-Z]{2})([B-DF-HJ-NP-TV-Z]{3})([0-9A-Z])(\d)$/;
    const match = curp.match(regexCurp);
    if (!match) {
      return {
        ingresada: true,
        valida: false,
        curp,
        mensajes: [
          "La CURP debe tener 18 caracteres con formato válido (4 letras, 6 dígitos de fecha, sexo H/M, entidad federativa, 3 consonantes y 2 caracteres finales).",
        ],
      };
    }

    const entidad = match[6];
    if (!ENTIDADES_CURP.has(entidad)) {
      return {
        ingresada: true,
        valida: false,
        curp,
        mensajes: [`La clave de entidad federativa "${entidad}" en la CURP no es válida.`],
      };
    }

    const curpLetras = curp.slice(0, 4);
    const curpFecha = curp.slice(4, 10);
    const mensajes = [];
    let coincideRaiz = true;
    let coincideFecha = true;

    if (rfcResultado && rfcResultado.esValido) {
      const rfcLetras = rfcResultado.rfc10.slice(0, 4);
      const rfcFecha = rfcResultado.rfc10.slice(4, 10);

      if (curpFecha !== rfcFecha) {
        coincideFecha = false;
        mensajes.push(
          `La fecha en tu CURP (${curpFecha}) no coincide con la fecha ingresada (${rfcFecha}). Revisa tus datos.`
        );
      }

      if (curpLetras === rfcLetras) {
        mensajes.push(
          `Los primeros 10 caracteres coinciden exactamente entre tu RFC calculado y tu CURP (${rfcLetras}${rfcFecha}).`
        );
      } else {
        coincideRaiz = false;
        mensajes.push(
          `Las 4 letras iniciales difieren entre tu RFC (${rfcLetras}) y tu CURP (${curpLetras}). Esto puede ser completamente normal: la CURP (RENAPO) usa una lista de 81 palabras inconvenientes y cambia la 2.ª letra por X, mientras que el RFC (SAT) usa 41 palabras y cambia la 4.ª letra por X; también difieren las reglas para apellidos de 1–2 letras o un solo apellido.`
        );
      }
    }

    return {
      ingresada: true,
      valida: true,
      curp,
      curpLetras,
      curpFecha,
      coincideRaiz,
      coincideFecha,
      mensajes,
    };
  }

  /**
   * Calcula el RFC completo de una Persona Física con explicación paso a paso.
   */
  function calcularRFC(params) {
    const {
      nombre = "",
      apellidoPaterno = "",
      apellidoMaterno = "",
      fechaNacimiento = "",
      homoclaveManual = "",
      curp = "",
      referenciaHoy,
    } = params || {};

    const steps = [];
    const errores = [];

    const nombreNorm = normalizarParaLetras(nombre);
    const paternoNorm = normalizarParaLetras(apellidoPaterno);
    const maternoNorm = normalizarParaLetras(apellidoMaterno);

    if (!nombreNorm) {
      errores.push("Ingresa al menos un nombre.");
    }
    if (!paternoNorm && !maternoNorm) {
      errores.push("Ingresa al menos un apellido (paterno o materno).");
    }

    const fechaVal = validarFechaNacimiento(fechaNacimiento, referenciaHoy);
    if (!fechaVal.valida) {
      errores.push(fechaVal.error);
    }

    const homoManualLimpia = String(homoclaveManual || "").toUpperCase().trim().replace(/\s+/g, "");
    if (homoManualLimpia && !/^[A-Z0-9]{2,3}$/.test(homoManualLimpia)) {
      errores.push("La homoclave manual debe tener 2 caracteres (homonimia) o 3 caracteres (homonimia + dígito verificador).");
    }

    if (errores.length > 0) {
      return {
        esValido: false,
        errores,
        rfc10: "",
        homoclave: "",
        digitoVerificador: "",
        rfcCompleto: "",
        palabraInconvenienteOriginal: null,
        esPersonaFisica: true,
        homoclaveEsManual: false,
        steps: [],
        comparacionCurp: validarYCompararCurp(curp, null),
      };
    }

    // 1. Filtrado de partículas (Regla 8 / Anexo 5)
    const patFiltrado = filtrarParticulas(paternoNorm);
    const matFiltrado = filtrarParticulas(maternoNorm);
    const nomFiltrado = filtrarParticulas(nombreNorm);

    const todasOmitidas = [
      ...patFiltrado.omitidas,
      ...matFiltrado.omitidas,
      ...nomFiltrado.omitidas,
    ];
    if (todasOmitidas.length > 0) {
      steps.push({
        regla: "Regla 8 (Anexo 5)",
        titulo: "Omisión de artículos, preposiciones y conjunciones",
        detalle: `Se omitieron las partículas: ${todasOmitidas.join(", ")}.`,
      });
    }

    // Regla 5: apellidos compuestos -> primera palabra
    const patPalabra = patFiltrado.palabras[0] ? sustituirEnePorX(patFiltrado.palabras[0]) : "";
    const matPalabra = matFiltrado.palabras[0] ? sustituirEnePorX(matFiltrado.palabras[0]) : "";

    // Regla 6: nombres compuestos con MARIA, MA, JOSE, J
    let nomPalabras = nomFiltrado.palabras.map(sustituirEnePorX);
    let nombreOmitido = null;
    if (nomPalabras.length > 1 && NOMBRES_COMUNES_OMITIR.has(nomPalabras[0])) {
      nombreOmitido = nomPalabras[0];
      nomPalabras = nomPalabras.slice(1);
      steps.push({
        regla: "Regla 6",
        titulo: "Nombre compuesto con José o María",
        detalle: `Se omitió "${nombreOmitido}" por ser nombre de uso frecuente y se tomó "${nomPalabras[0]}".`,
      });
    }
    const nomPalabra = nomPalabras[0] || "X";

    // 2. Formación de las 4 letras iniciales (Reglas 1, 3, 4, 5, 7)
    let cuatroLetras = "";
    let reglaLetras = "";
    let detalleLetras = "";

    if (!patPalabra && matPalabra) {
      reglaLetras = "Regla 7 (un solo apellido — sin apellido paterno)";
      const a = matPalabra.slice(0, 2).padEnd(2, "X");
      const n = nomPalabra.slice(0, 2).padEnd(2, "X");
      cuatroLetras = a + n;
      detalleLetras = `Dos primeras letras del apellido materno (${a}) + dos primeras letras del nombre (${n}) = ${cuatroLetras}.`;
    } else if (!matPalabra && patPalabra) {
      reglaLetras = "Regla 7 (un solo apellido — sin apellido materno)";
      const a = patPalabra.slice(0, 2).padEnd(2, "X");
      const n = nomPalabra.slice(0, 2).padEnd(2, "X");
      cuatroLetras = a + n;
      detalleLetras = `Dos primeras letras del apellido paterno (${a}) + dos primeras letras del nombre (${n}) = ${cuatroLetras}.`;
    } else if (patPalabra.length <= 2) {
      reglaLetras = "Regla 4 (apellido paterno de 1 o 2 letras)";
      const l1 = patPalabra[0] || "X";
      const l2 = matPalabra[0] || "X";
      const l34 = nomPalabra.slice(0, 2).padEnd(2, "X");
      cuatroLetras = l1 + l2 + l34;
      detalleLetras = `Inicial del paterno (${l1}) + inicial del materno (${l2}) + dos primeras letras del nombre (${l34}) = ${cuatroLetras}.`;
    } else {
      reglaLetras = "Regla 1 (caso general)";
      const l1 = patPalabra[0] || "X";
      const l2 = primeraVocalInterna(patPalabra);
      const l3 = matPalabra[0] || "X";
      const l4 = nomPalabra[0] || "X";
      cuatroLetras = l1 + l2 + l3 + l4;
      detalleLetras = `Inicial del paterno (${l1}) + primera vocal interna del paterno (${l2}) + inicial del materno (${l3}) + inicial del nombre (${l4}) = ${cuatroLetras}.`;
    }

    steps.push({
      regla: reglaLetras,
      titulo: "Formación de las 4 letras iniciales",
      detalle: detalleLetras,
    });

    // 3. Regla 9 (Anexo 4): palabras inconvenientes
    let palabraInconvenienteOriginal = null;
    if (PALABRAS_INCONVENIENTES.has(cuatroLetras)) {
      palabraInconvenienteOriginal = cuatroLetras;
      cuatroLetras = cuatroLetras.slice(0, 3) + "X";
      steps.push({
        regla: "Regla 9 (Anexo 4)",
        titulo: "Sustitución de palabra inconveniente",
        detalle: `La combinación "${palabraInconvenienteOriginal}" está en la lista oficial de 41 palabras inconvenientes del SAT; se reemplazó la 4.ª letra por X -> "${cuatroLetras}".`,
      });
    }

    // 4. Regla 2: fecha de nacimiento YYMMDD
    const rfc10 = cuatroLetras + fechaVal.codigoFecha;
    steps.push({
      regla: "Regla 2",
      titulo: "Fecha de nacimiento (AAMMDD)",
      detalle: `Año (${fechaVal.yy}) + mes (${fechaVal.mm}) + día (${fechaVal.dd}) = ${fechaVal.codigoFecha}. Raíz de 10 posiciones: ${rfc10}.`,
    });

    // 5. Clave diferenciadora de homonimia (Anexos 1 y 2)
    const nombreCompletoOrdenSat = [apellidoPaterno, apellidoMaterno, nombre]
      .map((s) => String(s || "").trim())
      .filter(Boolean)
      .join(" ");

    const homoCalc = calcularHomonimia(nombreCompletoOrdenSat);
    let homoclave = homoCalc.homonimia;
    let digitoVerificador = "";
    let homoclaveEsManual = false;

    if (homoManualLimpia.length === 3) {
      homoclaveEsManual = true;
      homoclave = homoManualLimpia.slice(0, 2);
      digitoVerificador = homoManualLimpia.slice(2, 3);
      steps.push({
        regla: "Homoclave manual",
        titulo: "Uso de homoclave ingresada manualmente",
        detalle: `Se usó tu homoclave proporcionada (${homoManualLimpia}). El algoritmo determinista había calculado ${homoCalc.homonimia}.`,
      });
    } else if (homoManualLimpia.length === 2) {
      homoclaveEsManual = true;
      homoclave = homoManualLimpia;
      const dvCalc = calcularDigitoVerificador(rfc10 + homoclave);
      digitoVerificador = dvCalc.digito;
      steps.push({
        regla: "Homonimia manual + Anexo 3",
        titulo: "Homonimia manual con dígito verificador calculado",
        detalle: `Se usó tu homonimia manual (${homoclave}) y se calculó el dígito verificador módulo 11: suma ${dvCalc.suma}, residuo ${dvCalc.residuo} -> "${digitoVerificador}".`,
      });
    } else {
      steps.push({
        regla: "Anexos 1 y 2",
        titulo: "Clave diferenciadora de homonimia (2 caracteres)",
        detalle: `Sobre "${homoCalc.nombreNormalizado}" se obtuvo suma ${homoCalc.suma}, últimos 3 dígitos ${homoCalc.ultimosTres} ÷ 34 = cociente ${homoCalc.cociente} y residuo ${homoCalc.residuo} -> "${homoclave}".`,
      });

      const dvCalc = calcularDigitoVerificador(rfc10 + homoclave);
      digitoVerificador = dvCalc.digito;
      steps.push({
        regla: "Anexo 3 (Módulo 11)",
        titulo: "Dígito verificador (posición 13)",
        detalle: `Suma ponderada de "${rfc10 + homoclave}" (pesos 13 a 2) = ${dvCalc.suma}, residuo módulo 11 = ${dvCalc.residuo} -> "${digitoVerificador}".`,
      });
    }

    const rfcCompleto = rfc10 + homoclave + digitoVerificador;

    const resultado = {
      esValido: true,
      errores: [],
      rfc10,
      cuatroLetras,
      codigoFecha: fechaVal.codigoFecha,
      homoclave,
      digitoVerificador,
      rfcCompleto,
      palabraInconvenienteOriginal,
      esPersonaFisica: true,
      homoclaveEsManual,
      nombreCompletoFormateado: [nombre, apellidoPaterno, apellidoMaterno]
        .map((s) => String(s || "").trim())
        .filter(Boolean)
        .join(" ")
        .toUpperCase(),
      fechaFormateada: `${fechaVal.dd}/${fechaVal.mm}/${fechaVal.anio}`,
      steps,
      comparacionCurp: null,
    };

    resultado.comparacionCurp = validarYCompararCurp(curp, resultado);
    return resultado;
  }

  return {
    PALABRAS_INCONVENIENTES,
    PARTICULAS_OMITIR,
    NOMBRES_COMUNES_OMITIR,
    TABLA_HOMONIMIA,
    ALFABETO_HOMONIMIA,
    TABLA_DIGITO_VERIFICADOR,
    normalizarParaLetras,
    normalizarParaHomonimia,
    validarFechaNacimiento,
    calcularHomonimia,
    calcularDigitoVerificador,
    validarYCompararCurp,
    calcularRFC,
  };
});
