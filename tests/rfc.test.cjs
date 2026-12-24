const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const RfcMx = require("../rfc.js");

const REF_HOY = new Date(2026, 11, 23); // 23 dic 2026

test("Anexo 4 tiene exactamente 41 palabras inconvenientes", () => {
  assert.equal(RfcMx.PALABRAS_INCONVENIENTES.size, 41);
});

test("Vector oficial INFOMEX 0610100135506: Emma Gómez Díaz -> GODE561231GR8", () => {
  const res = RfcMx.calcularRFC({
    nombre: "Emma",
    apellidoPaterno: "Gómez",
    apellidoMaterno: "Díaz",
    fechaNacimiento: "1956-12-31",
    referenciaHoy: REF_HOY,
  });
  assert.equal(res.esValido, true);
  assert.equal(res.rfc10, "GODE561231");
  assert.equal(res.homoclave, "GR");
  assert.equal(res.digitoVerificador, "8");
  assert.equal(res.rfcCompleto, "GODE561231GR8");
});

test("Vectores completos rfc-facil-js (incluyendo DV 6, 1 y A)", () => {
  const z = RfcMx.calcularRFC({
    nombre: "Josué",
    apellidoPaterno: "Zarzosa",
    apellidoMaterno: "de la Torre",
    fechaNacimiento: "1987-08-05",
    referenciaHoy: REF_HOY,
  });
  assert.equal(z.rfcCompleto, "ZATJ870805CK6");

  const e = RfcMx.calcularRFC({
    nombre: "Eliud",
    apellidoPaterno: "Orozco",
    apellidoMaterno: "Gomez",
    fechaNacimiento: "1952-07-11",
    referenciaHoy: REF_HOY,
  });
  assert.equal(e.rfcCompleto, "OOGE520711151");

  const s = RfcMx.calcularRFC({
    nombre: "Saturnina",
    apellidoPaterno: "Angel",
    apellidoMaterno: "Cruz",
    fechaNacimiento: "1921-11-12",
    referenciaHoy: REF_HOY,
  });
  assert.equal(s.rfcCompleto, "AECS211112JPA");
});

test("Regla 1 y 2: casos base del Instructivo SHCP", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Juan",
      apellidoPaterno: "Barrios",
      apellidoMaterno: "Fernández",
      fechaNacimiento: "1970-12-13",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "BAFJ701213"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Eva",
      apellidoPaterno: "Iriarte",
      apellidoMaterno: "Méndez",
      fechaNacimiento: "1969-11-17",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "IIME691117"
  );
});

test("Regla 3: letras compuestas CH -> C y LL -> L", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Manuel",
      apellidoPaterno: "Chávez",
      apellidoMaterno: "González",
      fechaNacimiento: "1924-06-18",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "CAGM240618"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Felipe",
      apellidoPaterno: "Camargo",
      apellidoMaterno: "Llamas",
      fechaNacimiento: "1945-02-28",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "CALF450228"
  );
});

test("Regla 4: apellido paterno de 1 o 2 letras", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Álvaro",
      apellidoPaterno: "de la O",
      apellidoMaterno: "Lozano",
      fechaNacimiento: "1940-12-01",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "OLAL401201"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Ernesto",
      apellidoPaterno: "Ek",
      apellidoMaterno: "Rivera",
      fechaNacimiento: "1907-11-20",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "ERER071120"
  );
});

test("Regla 5: apellidos compuestos toman la primera palabra", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Dolores",
      apellidoPaterno: "San Martín",
      apellidoMaterno: "Dávalos",
      fechaNacimiento: "1918-08-12",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "SADD180812"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Antonio",
      apellidoPaterno: "Ponce de León",
      apellidoMaterno: "Juárez",
      fechaNacimiento: "1970-12-13",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "POJA701213"
  );
});

test("Regla 6: nombres compuestos con María / Ma. / José / J. y casos borde", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "José Antonio",
      apellidoPaterno: "Camargo",
      apellidoMaterno: "Hernández",
      fechaNacimiento: "1921-12-18",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "CAHA211218"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Ma. Luisa",
      apellidoPaterno: "Ramírez",
      apellidoMaterno: "Sánchez",
      fechaNacimiento: "1925-11-12",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "RASL251112"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "J. Luis",
      apellidoPaterno: "Ramírez",
      apellidoMaterno: "Sánchez",
      fechaNacimiento: "1990-01-15",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "RASL900115"
  );
  // María José -> omite María, usa José (J)
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "María José",
      apellidoPaterno: "Ramírez",
      apellidoMaterno: "Sánchez",
      fechaNacimiento: "1995-03-10",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "RASJ950310"
  );
  // José María -> omite José, usa María (M)
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "José María",
      apellidoPaterno: "Ramírez",
      apellidoMaterno: "Sánchez",
      fechaNacimiento: "1995-03-10",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "RASM950310"
  );
  // José de Jesús -> quita DE, omite José, usa Jesús (J)
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "José de Jesús",
      apellidoPaterno: "Ramírez",
      apellidoMaterno: "Sánchez",
      fechaNacimiento: "1995-03-10",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "RASJ950310"
  );
  // Nombre único María no se omite
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "María",
      apellidoPaterno: "Ramírez",
      apellidoMaterno: "Sánchez",
      fechaNacimiento: "1995-03-10",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "RASM950310"
  );
  // Marco Antonio no empieza con Ma/Maria como palabra
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Marco Antonio",
      apellidoPaterno: "Cano",
      apellidoMaterno: "Barraza",
      fechaNacimiento: "1970-12-13",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "CABM701213"
  );
});

test("Regla 7: un solo apellido (sin materno y sin paterno)", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Gerarda",
      apellidoPaterno: "Zafra",
      apellidoMaterno: "",
      fechaNacimiento: "1925-11-15",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "ZAGE251115"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Juan",
      apellidoPaterno: "",
      apellidoMaterno: "Martínez",
      fechaNacimiento: "1942-01-16",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "MAJU420116"
  );
});

test("Regla 8 (Anexo 5): omisión de artículos, preposiciones y conjunciones", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Carmen",
      apellidoPaterno: "de la Peña",
      apellidoMaterno: "Ramírez",
      fechaNacimiento: "1963-12-01",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "PERC631201"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Roberto",
      apellidoPaterno: "González",
      apellidoMaterno: "y Durán",
      fechaNacimiento: "1960-01-01",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "GODR600101"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Eric",
      apellidoPaterno: "Mc Gregor",
      apellidoMaterno: "Von Juárez",
      fechaNacimiento: "1970-12-13",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "GEJE701213"
  );
});

test("Regla 9 (Anexo 4): palabras inconvenientes del SAT sustituyen 4.ª letra por X", () => {
  const buei = RfcMx.calcularRFC({
    nombre: "Ingrid",
    apellidoPaterno: "Bueno",
    apellidoMaterno: "Ezquerra",
    fechaNacimiento: "1970-12-13",
    referenciaHoy: REF_HOY,
  });
  assert.equal(buei.rfc10, "BUEX701213");
  assert.equal(buei.palabraInconvenienteOriginal, "BUEI");

  const buey = RfcMx.calcularRFC({
    nombre: "Yngrid",
    apellidoPaterno: "Bueno",
    apellidoMaterno: "Ezquerra",
    fechaNacimiento: "1970-12-13",
    referenciaHoy: REF_HOY,
  });
  assert.equal(buey.rfc10, "BUEX701213");
  assert.equal(buey.palabraInconvenienteOriginal, "BUEY");
});

test("Diferencia clave SAT vs CURP: VACA, LOCO y COLA NO son palabras inconvenientes en RFC", () => {
  const vaca = RfcMx.calcularRFC({
    nombre: "Arturo",
    apellidoPaterno: "Valdés",
    apellidoMaterno: "Castro",
    fechaNacimiento: "1990-05-10",
    referenciaHoy: REF_HOY,
  });
  assert.equal(vaca.cuatroLetras, "VACA");
  assert.equal(vaca.palabraInconvenienteOriginal, null);

  const loco = RfcMx.calcularRFC({
    nombre: "Óscar",
    apellidoPaterno: "López",
    apellidoMaterno: "Corona",
    fechaNacimiento: "1991-06-11",
    referenciaHoy: REF_HOY,
  });
  assert.equal(loco.cuatroLetras, "LOCO");
  assert.equal(loco.palabraInconvenienteOriginal, null);
});

test("Regla 10: apóstrofes, guiones, Ñ y diéresis", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Roberto",
      apellidoPaterno: "O'farril",
      apellidoMaterno: "Carballo",
      fechaNacimiento: "1966-11-21",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "OACR661121"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Rubén",
      apellidoPaterno: "D'angelo",
      apellidoMaterno: "Fargo",
      fechaNacimiento: "1971-01-08",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "DAFR710108"
  );
  // Ñ inicial en apellido -> X en 4 letras, pero Ñ=40 en homonimia
  const ene = RfcMx.calcularRFC({
    nombre: "Alberto",
    apellidoPaterno: "Ñando",
    apellidoMaterno: "Rodríguez",
    fechaNacimiento: "1985-04-20",
    referenciaHoy: REF_HOY,
  });
  assert.equal(ene.cuatroLetras, "XARA");
});

test("Homonimia (Anexos 1 y 2): vectores exactos con acentos, Ñ, Ü y &", () => {
  assert.equal(RfcMx.calcularHomonimia("Perez Garcia Juan").homonimia, "LN");
  assert.equal(RfcMx.calcularHomonimia("Pérez García Juan").homonimia, "LN");
  assert.equal(RfcMx.calcularHomonimia("Del real Anzures Jose Antonio").homonimia, "N9");
  assert.equal(RfcMx.calcularHomonimia("Muñoz Ortega Juan").homonimia, "T6");
  assert.notEqual(
    RfcMx.calcularHomonimia("Muñoz Ortega Juan").homonimia,
    RfcMx.calcularHomonimia("Munoz Ortega Juan").homonimia
  );
  assert.equal(RfcMx.calcularHomonimia("Argüelles Ortega Jesus").homonimia, "JF");
  assert.equal(RfcMx.calcularHomonimia("Arguelles Ortega Jesus").homonimia, "JF");
  assert.equal(RfcMx.calcularHomonimia("Perez&Gomez Garcia Juan").homonimia, "2R");
});

test("Dígito verificador (Anexo 3): cubre 0, 1–9 y A", () => {
  assert.equal(RfcMx.calcularDigitoVerificador("GODE561231GR").digito, "8");
  assert.equal(RfcMx.calcularDigitoVerificador("AECS211112JP").digito, "A");
  assert.equal(RfcMx.calcularDigitoVerificador("OOGE52071115").digito, "1");
  // Encuentra/comprueba un caso con residuo 0 -> dígito "0"
  // Probamos con "GODE561231GS" o verificamos aritmética exacta:
  // En GODE561231GR suma = 1026 (residuo 3). Si último char aumenta en +4 (R=28 -> V=32), +4*2=+8 => 1034 % 11 === 0 -> "0"
  assert.equal(RfcMx.calcularDigitoVerificador("GODE561231GV").digito, "0");
});

test("Validación de fechas imposibles, < 1900, futuras y bisiestos", () => {
  const invalids = ["2024-02-30", "2025-02-29", "2024-04-31", "1899-12-31", "2099-01-01", "no-es-fecha", ""];
  for (const fecha of invalids) {
    const res = RfcMx.calcularRFC({
      nombre: "Ana",
      apellidoPaterno: "López",
      apellidoMaterno: "Pérez",
      fechaNacimiento: fecha,
      referenciaHoy: REF_HOY,
    });
    assert.equal(res.esValido, false, `Debió rechazar fecha ${fecha}`);
  }
  const bisiesto = RfcMx.calcularRFC({
    nombre: "Ana",
    apellidoPaterno: "López",
    apellidoMaterno: "Pérez",
    fechaNacimiento: "2024-02-29",
    referenciaHoy: REF_HOY,
  });
  assert.equal(bisiesto.esValido, true);
  assert.equal(bisiesto.codigoFecha, "240229");
});

test("Validación y comparación con CURP (coincide, difiere por palabra inconveniente, fecha errónea, entidad inválida)", () => {
  const ok = RfcMx.calcularRFC({
    nombre: "Carlos Alberto",
    apellidoPaterno: "Hernández",
    apellidoMaterno: "Morales",
    fechaNacimiento: "1992-05-14",
    curp: "HEMC920514HDFRRL09",
    referenciaHoy: REF_HOY,
  });
  assert.equal(ok.comparacionCurp.valida, true);
  assert.equal(ok.comparacionCurp.coincideRaiz, true);
  assert.equal(ok.comparacionCurp.coincideFecha, true);

  // VACA en RFC vs VXCA en CURP
  const diff = RfcMx.calcularRFC({
    nombre: "Arturo",
    apellidoPaterno: "Valdés",
    apellidoMaterno: "Castro",
    fechaNacimiento: "1990-05-10",
    curp: "VXCA900510HDFRRL01",
    referenciaHoy: REF_HOY,
  });
  assert.equal(diff.comparacionCurp.valida, true);
  assert.equal(diff.comparacionCurp.coincideFecha, true);
  assert.equal(diff.comparacionCurp.coincideRaiz, false);

  const badState = RfcMx.validarYCompararCurp("HEMC920514HZZRRL09", ok);
  assert.equal(badState.valida, false);
});

test("Homoclave manual (2 y 3 caracteres)", () => {
  const m2 = RfcMx.calcularRFC({
    nombre: "Emma",
    apellidoPaterno: "Gómez",
    apellidoMaterno: "Díaz",
    fechaNacimiento: "1956-12-31",
    homoclaveManual: "GR",
    referenciaHoy: REF_HOY,
  });
  assert.equal(m2.homoclaveEsManual, true);
  assert.equal(m2.rfcCompleto, "GODE561231GR8");

  const m3 = RfcMx.calcularRFC({
    nombre: "Emma",
    apellidoPaterno: "Gómez",
    apellidoMaterno: "Díaz",
    fechaNacimiento: "1956-12-31",
    homoclaveManual: "XY9",
    referenciaHoy: REF_HOY,
  });
  assert.equal(m3.homoclaveEsManual, true);
  assert.equal(m3.rfcCompleto, "GODE561231XY9");
});

test("Rechaza falta de nombre o falta de ambos apellidos", () => {
  assert.equal(
    RfcMx.calcularRFC({ nombre: "", apellidoPaterno: "Gómez", fechaNacimiento: "1990-01-01", referenciaHoy: REF_HOY }).esValido,
    false
  );
  assert.equal(
    RfcMx.calcularRFC({ nombre: "Juan", apellidoPaterno: "", apellidoMaterno: "", fechaNacimiento: "1990-01-01", referenciaHoy: REF_HOY }).esValido,
    false
  );
});

test("Integridad HTML, SEO, seguridad legal y AdSense-ready en todas las páginas", () => {
  const rootDir = path.join(__dirname, "..");
  const pages = [
    "index.html",
    "algoritmo.html",
    "acerca-de.html",
    "privacidad.html",
    "terminos.html",
    "contacto.html",
  ];
  const titles = new Set();
  const descs = new Set();

  for (const file of pages) {
    const html = fs.readFileSync(path.join(rootDir, file), "utf8");
    assert.match(html, /<html lang="es-MX">/, `${file} debe tener lang="es-MX"`);
    assert.match(html, /<link rel="canonical" href="https:\/\/calculadora-rfc-mx\.pages\.dev\//, `${file} sin canonical`);
    assert.doesNotMatch(html, /adsbygoogle/i, `${file} no debe incluir adsbygoogle`);
    assert.doesNotMatch(html, /#691C32|#BC955C/i, `${file} no debe usar paleta oficial gob.mx`);

    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    assert.ok(titleMatch, `${file} sin title`);
    titles.add(titleMatch[1]);

    const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
    assert.ok(descMatch, `${file} sin meta description`);
    descs.add(descMatch[1]);
  }

  assert.equal(titles.size, pages.length, "Cada página debe tener un <title> único");
  assert.equal(descs.size, pages.length, "Cada página debe tener una meta description única");

  const indexHtml = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");
  assert.match(indexHtml, /SIN VALIDEZ OFICIAL ANTE EL SAT/i);
  assert.match(indexHtml, /https:\/\/www\.sat\.gob\.mx\/portal\/public\/tramites\/constancia-de-situacion-fiscal/);
  assert.equal(fs.existsSync(path.join(rootDir, "ads.txt")), false, "No debe existir ads.txt aún");
});

test("Fecha posterior al año 2000 (ceros a la izquierda en año, mes y día)", () => {
  const res = RfcMx.calcularRFC({
    nombre: "Juan",
    apellidoPaterno: "Barrios",
    apellidoMaterno: "Fernández",
    fechaNacimiento: "2001-02-01",
    referenciaHoy: REF_HOY,
  });
  assert.equal(res.rfc10, "BAFJ010201");
});

test("Regla 8: apellido compuesto 'Sánchez de los Cobos' y 'del Valle'", () => {
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Mario",
      apellidoPaterno: "Sánchez",
      apellidoMaterno: "de los Cobos",
      fechaNacimiento: "1970-11-10",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "SACM701110"
  );
  assert.equal(
    RfcMx.calcularRFC({
      nombre: "Juan",
      apellidoPaterno: "del Valle",
      apellidoMaterno: "Martínez",
      fechaNacimiento: "1969-10-01",
      referenciaHoy: REF_HOY,
    }).rfc10,
    "VAMJ691001"
  );
});

test("Apellido paterno sin vocal interna usa X en la 2.ª posición", () => {
  const res = RfcMx.calcularRFC({
    nombre: "Andrés",
    apellidoPaterno: "Ich",
    apellidoMaterno: "Rodríguez",
    fechaNacimiento: "1988-09-03",
    referenciaHoy: REF_HOY,
  });
  assert.equal(res.cuatroLetras, "IXRA");
});

test("Partícula 'MI' en Anexo 5: se omite si hay otra palabra, se conserva si es la única", () => {
  const conOtra = RfcMx.calcularRFC({
    nombre: "Luis",
    apellidoPaterno: "Mi Casa",
    apellidoMaterno: "Pérez",
    fechaNacimiento: "1990-01-01",
    referenciaHoy: REF_HOY,
  });
  assert.equal(conOtra.cuatroLetras, "CAPL");

  const sola = RfcMx.calcularRFC({
    nombre: "Luis",
    apellidoPaterno: "Mi",
    apellidoMaterno: "Pérez",
    fechaNacimiento: "1990-01-01",
    referenciaHoy: REF_HOY,
  });
  assert.equal(sola.esValido, true);
  assert.equal(sola.cuatroLetras, "MPLU");
});

test("Múltiples palabras inconvenientes del Anexo 4 (CACA, RUIN, FETO, PUTO)", () => {
  for (const [paterno, materno, nombre, esperado] of [
    ["Camacho", "Cabrera", "Ana", "CACX"],
    ["Ruiz", "Ibarra", "Noé", "RUIX"],
    ["Fernández", "Torres", "Óscar", "FETX"],
    ["Puente", "Torres", "Óscar", "PUTX"],
  ]) {
    const r = RfcMx.calcularRFC({
      nombre,
      apellidoPaterno: paterno,
      apellidoMaterno: materno,
      fechaNacimiento: "1990-01-01",
      referenciaHoy: REF_HOY,
    });
    assert.equal(r.cuatroLetras, esperado);
    assert.ok(r.palabraInconvenienteOriginal);
  }
});

test("Homonimia con múltiples Ñ (Muñoz Muñoz Juan -> RZ)", () => {
  assert.equal(RfcMx.calcularHomonimia("Muñoz Muñoz Juan").homonimia, "RZ");
});

test("Homoclave manual inválida (1 carácter o símbolos) es rechazada", () => {
  const bad1 = RfcMx.calcularRFC({
    nombre: "Juan",
    apellidoPaterno: "Pérez",
    apellidoMaterno: "López",
    fechaNacimiento: "1990-01-01",
    homoclaveManual: "A",
    referenciaHoy: REF_HOY,
  });
  assert.equal(bad1.esValido, false);

  const bad2 = RfcMx.calcularRFC({
    nombre: "Juan",
    apellidoPaterno: "Pérez",
    apellidoMaterno: "López",
    fechaNacimiento: "1990-01-01",
    homoclaveManual: "A-1",
    referenciaHoy: REF_HOY,
  });
  assert.equal(bad2.esValido, false);
});

test("Sitemap, robots.txt y manifest existen y son coherentes con el dominio", () => {
  const rootDir = path.join(__dirname, "..");
  const sitemap = fs.readFileSync(path.join(rootDir, "sitemap.xml"), "utf8");
  const robots = fs.readFileSync(path.join(rootDir, "robots.txt"), "utf8");
  const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, "manifest.webmanifest"), "utf8"));

  assert.match(sitemap, /https:\/\/calculadora-rfc-mx\.pages\.dev\//);
  assert.match(sitemap, /calculadora-rfc-mx\.pages\.dev\/algoritmo<\/loc>/);
  assert.match(robots, /Sitemap: https:\/\/calculadora-rfc-mx\.pages\.dev\/sitemap\.xml/);
  assert.equal(manifest.lang, "es-MX");
});

function walkFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

test("404.html existe, está en es-MX, tiene noindex,nofollow y enlaza a / y /algoritmo", () => {
  const rootDir = path.join(__dirname, "..");
  const file = path.join(rootDir, "404.html");
  assert.equal(fs.existsSync(file), true);
  const html = fs.readFileSync(file, "utf8");
  assert.match(html, /<html lang="es-MX">/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /Página no encontrada/);
  assert.match(html, /href="\/"/);
  assert.match(html, /href="\/algoritmo"/);
  assert.match(html, /styles\.css/);
  assert.match(html, /class="site-header/);
  assert.match(html, /class="site-footer/);
});

test("sitemap.xml usa URLs sin extensión y no incluye /404", () => {
  const rootDir = path.join(__dirname, "..");
  const sitemap = fs.readFileSync(path.join(rootDir, "sitemap.xml"), "utf8");
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(locs, [
    "https://calculadora-rfc-mx.pages.dev/",
    "https://calculadora-rfc-mx.pages.dev/algoritmo",
    "https://calculadora-rfc-mx.pages.dev/acerca-de",
    "https://calculadora-rfc-mx.pages.dev/privacidad",
    "https://calculadora-rfc-mx.pages.dev/terminos",
    "https://calculadora-rfc-mx.pages.dev/contacto",
  ]);
  assert.equal((sitemap.match(/<lastmod>2026-12-23<\/lastmod>/g) || []).length, 6);
  assert.doesNotMatch(sitemap, /\.html/);
  assert.doesNotMatch(sitemap, /\/404/);
});

test("Ningún HTML usa .html en enlaces internos, canonical ni og:url", () => {
  const rootDir = path.join(__dirname, "..");
  const pages = fs.readdirSync(rootDir).filter((f) => f.endsWith(".html") && !f.startsWith("google"));
  assert.ok(pages.includes("404.html"));
  for (const file of pages) {
    const html = fs.readFileSync(path.join(rootDir, file), "utf8");
    const hrefs = [...html.matchAll(/(?:href|content)="([^"]*)"/g)].map((m) => m[1]);
    for (const v of hrefs) {
      if (v.includes(".html")) {
        assert.fail(`${file} contiene referencia .html: ${v}`);
      }
    }
    assert.doesNotMatch(html, /href="\/[^"]*\.html"/, `${file} tiene enlace interno .html`);
    const canon = html.match(/<link rel="canonical" href="([^"]+)"/);
    if (file !== "404.html") {
      assert.ok(canon, `${file} sin canonical`);
      assert.doesNotMatch(canon[1], /\.html/);
    }
  }
});

test("No queda el correo Gmail anterior y contacto.html usa pb09mvcj@mail.grokbot.com", () => {
  const rootDir = path.join(__dirname, "..");
  for (const file of walkFiles(rootDir)) {
    const txt = fs.readFileSync(file, "utf8");
    assert.equal(
      txt.toLowerCase().includes(["juanma280597", "+rfc", "@gmail.com"].join("")),
      false,
      `${path.relative(rootDir, file)} todavía contiene el correo anterior`
    );
  }
  const contacto = fs.readFileSync(path.join(rootDir, "contacto.html"), "utf8");
  assert.match(contacto, /mailto:pb09mvcj@mail\.grokbot\.com/);
});

test("google771980a2437c3e80.html existe intacto", () => {
  const rootDir = path.join(__dirname, "..");
  const file = path.join(rootDir, "google771980a2437c3e80.html");
  assert.equal(fs.existsSync(file), true);
  assert.equal(fs.readFileSync(file, "utf8").trim(), "google-site-verification: google771980a2437c3e80.html");
  assert.equal(fs.readFileSync(file).length, 53);
});
