/**
 * Lógica de interfaz para la Calculadora de RFC Mexicano.
 * 100% client-side; no envía ni almacena datos del usuario.
 */
(function () {
  "use strict";

  const RfcMx = window.RfcMx;
  if (!RfcMx) return;

  const $ = (id) => document.getElementById(id);

  const form = $("rfc-form");
  const inputNombre = $("nombre");
  const inputPaterno = $("apellido-paterno");
  const inputMaterno = $("apellido-materno");
  const inputFecha = $("fecha-nacimiento");
  const inputCurp = $("curp-opcional");
  const inputHomoManual = $("homoclave-manual");

  const rfcCodeEl = $("rfc-code");
  const statusArea = $("status-area");
  const curpArea = $("curp-area");
  const stepsList = $("steps-list");
  const copyFeedback = $("copy-feedback");

  const btnEjemplo = $("btn-ejemplo");
  const btnLimpiar = $("btn-limpiar");
  const btnCopiarCompleto = $("btn-copiar-completo");
  const btnCopiar10 = $("btn-copiar-10");
  const btnImprimir = $("btn-imprimir");
  const btnModoCarta = $("btn-modo-carta");
  const btnModoTarjeta = $("btn-modo-tarjeta");

  // Print preview elements (Carta)
  const pCartaRfc = $("print-carta-rfc");
  const pCartaNombre = $("print-carta-nombre");
  const pCartaFecha = $("print-carta-fecha");
  const pCartaRaiz = $("print-carta-raiz");
  const pCartaHomo = $("print-carta-homo");
  const pCartaOrigen = $("print-carta-origen");
  const pCartaGenerado = $("print-carta-generado");

  // Print preview elements (Tarjeta)
  const pTarjRfc = $("print-tarjeta-rfc");
  const pTarjNombre = $("print-tarjeta-nombre");
  const pTarjFecha = $("print-tarjeta-fecha");
  const pTarjTipo = $("print-tarjeta-tipo");

  let ultimoResultado = null;

  function escaparHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatearFechaHoraLocal() {
    const ahora = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(ahora.getDate())}/${pad(ahora.getMonth() + 1)}/${ahora.getFullYear()} ${pad(ahora.getHours())}:${pad(ahora.getMinutes())}`;
  }

  function setModoImpresion(modo) {
    const esTarjeta = modo === "tarjeta";
    document.body.classList.toggle("print-tarjeta", esTarjeta);
    document.body.classList.toggle("print-carta", !esTarjeta);
    btnModoCarta.setAttribute("aria-pressed", String(!esTarjeta));
    btnModoTarjeta.setAttribute("aria-pressed", String(esTarjeta));
  }

  function renderVacio() {
    rfcCodeEl.innerHTML = '<span class="rfc-part-letters">XXXX</span><span class="rfc-part-date">000000</span><span class="rfc-part-homo">XX</span><span class="rfc-part-dv">0</span>';
    statusArea.innerHTML = "";
    curpArea.innerHTML = "";
    stepsList.innerHTML = "<li><strong>Esperando datos</strong>Ingresa tu nombre, al menos un apellido y tu fecha de nacimiento para ver el desglose paso a paso.</li>";
    pCartaRfc.textContent = "XXXX000000XX0";
    pCartaNombre.textContent = "—";
    pCartaFecha.textContent = "—";
    pCartaRaiz.textContent = "—";
    pCartaHomo.textContent = "—";
    pCartaOrigen.textContent = "Pendiente de cálculo";
    pCartaGenerado.textContent = formatearFechaHoraLocal();

    pTarjRfc.textContent = "XXXX000000XX0";
    pTarjNombre.textContent = "—";
    pTarjFecha.textContent = "—";
    pTarjTipo.textContent = "Persona Física";
  }

  function actualizar() {
    copyFeedback.textContent = "";
    const nombre = inputNombre.value;
    const apellidoPaterno = inputPaterno.value;
    const apellidoMaterno = inputMaterno.value;
    const fechaNacimiento = inputFecha.value;
    const curp = inputCurp.value;
    const homoclaveManual = inputHomoManual.value;

    const hayAlgo = nombre.trim() || apellidoPaterno.trim() || apellidoMaterno.trim() || fechaNacimiento.trim();
    if (!hayAlgo) {
      ultimoResultado = null;
      renderVacio();
      return;
    }

    const res = RfcMx.calcularRFC({
      nombre,
      apellidoPaterno,
      apellidoMaterno,
      fechaNacimiento,
      curp,
      homoclaveManual,
    });
    ultimoResultado = res;

    if (!res.esValido) {
      rfcCodeEl.innerHTML = '<span class="rfc-part-letters">----</span><span class="rfc-part-date">------</span><span class="rfc-part-homo">--</span><span class="rfc-part-dv">-</span>';
      statusArea.innerHTML = `<div class="status-box status-error" role="alert">${res.errores.map(escaparHtml).join("<br>")}</div>`;
      curpArea.innerHTML = "";
      stepsList.innerHTML = "<li><strong>Corrige los datos</strong>Completa los campos requeridos con una fecha válida para generar el RFC.</li>";
      return;
    }

    rfcCodeEl.innerHTML =
      `<span class="rfc-part-letters">${escaparHtml(res.cuatroLetras)}</span>` +
      `<span class="rfc-part-date">${escaparHtml(res.codigoFecha)}</span>` +
      `<span class="rfc-part-homo">${escaparHtml(res.homoclave)}</span>` +
      `<span class="rfc-part-dv">${escaparHtml(res.digitoVerificador)}</span>`;

    const avisos = [];
    if (res.palabraInconvenienteOriginal) {
      avisos.push(
        `Se aplicó la Regla 9 (Anexo 4): "${res.palabraInconvenienteOriginal}" se ajustó a "${res.cuatroLetras}".`
      );
    }
    if (res.homoclaveEsManual) {
      avisos.push("Usando homoclave ingresada manualmente.");
    }
    statusArea.innerHTML = avisos.length
      ? `<div class="status-box status-warn">${avisos.map(escaparHtml).join("<br>")}</div>`
      : "";

    if (res.comparacionCurp && res.comparacionCurp.ingresada) {
      const c = res.comparacionCurp;
      const cls = !c.valida || !c.coincideFecha ? "status-error" : c.coincideRaiz ? "status-ok" : "status-warn";
      curpArea.innerHTML = `<div class="status-box ${cls}"><strong>Comparación con CURP:</strong> ${c.mensajes.map(escaparHtml).join(" ")}</div>`;
    } else {
      curpArea.innerHTML = "";
    }

    stepsList.innerHTML = res.steps
      .map(
        (s) =>
          `<li><strong>${escaparHtml(s.regla)} — ${escaparHtml(s.titulo)}</strong>${escaparHtml(s.detalle)}</li>`
      )
      .join("");

    // Update Carta preview
    pCartaRfc.textContent = res.rfcCompleto;
    pCartaNombre.textContent = res.nombreCompletoFormateado;
    pCartaFecha.textContent = res.fechaFormateada;
    pCartaRaiz.textContent = res.rfc10;
    pCartaHomo.textContent = `${res.homoclave} (homonimia) + ${res.digitoVerificador} (dígito verificador)`;
    pCartaOrigen.textContent = res.homoclaveEsManual
      ? "Homoclave proporcionada por el usuario"
      : "Cálculo determinista (reglas públicas SHCP/SAT)";
    pCartaGenerado.textContent = formatearFechaHoraLocal();

    // Update Tarjeta preview
    pTarjRfc.textContent = res.rfcCompleto;
    pTarjNombre.textContent = res.nombreCompletoFormateado;
    pTarjFecha.textContent = res.fechaFormateada;
    pTarjTipo.textContent = res.homoclaveEsManual
      ? "Persona Física (homoclave manual)"
      : "Persona Física (cálculo informativo)";
  }

  async function copiarTexto(texto, etiqueta) {
    if (!texto) {
      copyFeedback.textContent = "Primero genera un RFC válido.";
      return;
    }
    try {
      await navigator.clipboard.writeText(texto);
      copyFeedback.textContent = `${etiqueta} copiado: ${texto}`;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = texto;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      copyFeedback.textContent = `${etiqueta} copiado: ${texto}`;
    }
  }

  function cargarEjemplo() {
    inputNombre.value = "Carlos Alberto";
    inputPaterno.value = "Hernández";
    inputMaterno.value = "Morales";
    inputFecha.value = "1992-05-14";
    inputCurp.value = "";
    inputHomoManual.value = "";
    actualizar();
  }

  function limpiarFormulario() {
    form.reset();
    ultimoResultado = null;
    renderVacio();
    inputNombre.focus();
  }

  // Events
  [inputNombre, inputPaterno, inputMaterno, inputFecha, inputCurp, inputHomoManual].forEach((el) => {
    el.addEventListener("input", actualizar);
    el.addEventListener("change", actualizar);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    actualizar();
  });

  btnEjemplo.addEventListener("click", cargarEjemplo);
  btnLimpiar.addEventListener("click", limpiarFormulario);
  btnCopiarCompleto.addEventListener("click", () => {
    copiarTexto(ultimoResultado && ultimoResultado.esValido ? ultimoResultado.rfcCompleto : "", "RFC completo");
  });
  btnCopiar10.addEventListener("click", () => {
    copiarTexto(ultimoResultado && ultimoResultado.esValido ? ultimoResultado.rfc10 : "", "RFC sin homoclave");
  });
  btnImprimir.addEventListener("click", () => {
    window.print();
  });
  btnModoCarta.addEventListener("click", () => setModoImpresion("carta"));
  btnModoTarjeta.addEventListener("click", () => setModoImpresion("tarjeta"));

  // Init from query parameters (supports ?demo=1 and ?print=tarjeta|carta)
  const params = new URLSearchParams(window.location.search);
  const printParam = params.get("print");
  setModoImpresion(printParam === "tarjeta" ? "tarjeta" : "carta");

  if (params.get("demo") === "1") {
    cargarEjemplo();
  } else {
    renderVacio();
  }
})();
