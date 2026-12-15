/**
 * Calculadora de tiempo recuperable (index.html, sección #ahorro).
 *
 * Elegir tareas rellena las horas semanales con una estimación típica por
 * tarea; el deslizador de horas permite corregirla a mano. Todo se recalcula
 * al momento: horas al año, valor en euros y una rejilla de 52 semanas que
 * se enciende con las semanas de jornada completa que equivalen a esas horas.
 *
 * Las horas por tarea son estimaciones orientativas, no datos de clientes.
 */
(function () {
  'use strict';

  var raiz = document.getElementById('ahorro');
  if (!raiz) return;

  var JORNADA_SEMANAL = 40; // horas de una semana laboral completa
  var SEMANAS = 52;

  var chips = Array.prototype.slice.call(raiz.querySelectorAll('.calc__chip'));
  var horas = document.getElementById('calcHoras');
  var personas = document.getElementById('calcPersonas');
  var coste = document.getElementById('calcCoste');
  var salidaHoras = document.getElementById('calcHorasValor');
  var salidaPersonas = document.getElementById('calcPersonasValor');
  var salidaCoste = document.getElementById('calcCosteValor');
  var outHorasAnio = document.getElementById('calcHorasAnio');
  var outEuros = document.getElementById('calcEuros');
  var outSemanas = document.getElementById('calcSemanas');
  var outFrase = document.getElementById('calcFrase');
  var rejilla = document.getElementById('calcRejilla');

  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  var entero = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
  var decimal = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

  // Rejilla de 52 semanas.
  var celdas = [];
  for (var i = 0; i < SEMANAS; i++) {
    var c = document.createElement('span');
    c.className = 'calc__semana';
    c.style.setProperty('--i', i);
    rejilla.appendChild(c);
    celdas.push(c);
  }

  // Contadores que corren hasta el valor nuevo en vez de saltar.
  var mostrados = new WeakMap();
  function contar(el, destino, formato) {
    var desde = mostrados.has(el) ? mostrados.get(el) : 0;
    mostrados.set(el, destino);
    if (reducido || desde === destino) {
      el.textContent = formato(destino);
      return;
    }
    var inicio = null;
    var DURACION = 450;
    cancelAnimationFrame(el._raf);
    function paso(t) {
      if (inicio === null) inicio = t;
      var p = Math.min((t - inicio) / DURACION, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = formato(desde + (destino - desde) * e);
      if (p < 1) el._raf = requestAnimationFrame(paso);
    }
    el._raf = requestAnimationFrame(paso);
  }

  function frase(semanasEq, jornadas) {
    if (semanasEq <= 0) return 'Elige alguna tarea o mueve las horas para empezar.';
    if (jornadas < 5) return 'Unas ' + entero.format(Math.max(1, Math.round(jornadas))) + ' jornadas al año. Algo es algo.';
    if (semanasEq < 4) return 'Casi ' + entero.format(Math.ceil(semanasEq)) + ' semanas de trabajo al año haciendo lo mismo una y otra vez.';
    if (semanasEq < SEMANAS) return 'Más de ' + entero.format(Math.floor(semanasEq / 4.33)) + ' ' + (semanasEq < 8.66 ? 'mes' : 'meses') + ' de jornada completa al año, solo en tareas repetitivas.';
    return 'Más de un año entero de trabajo de una persona. Cada año.';
  }

  function pintarSlider(input) {
    var min = Number(input.min), max = Number(input.max);
    input.style.setProperty('--p', ((Number(input.value) - min) / (max - min)) * 100 + '%');
  }

  function recalcular() {
    var h = Number(horas.value);
    var p = Number(personas.value);
    var e = Number(coste.value);

    salidaHoras.textContent = decimal.format(h) + ' h';
    salidaPersonas.textContent = p === 1 ? '1 persona' : p + ' personas';
    salidaCoste.textContent = e + ' €/h';
    [horas, personas, coste].forEach(pintarSlider);

    var horasAnio = h * p * SEMANAS;
    var semanasEq = horasAnio / JORNADA_SEMANAL;
    var jornadas = horasAnio / 8;

    contar(outHorasAnio, horasAnio, function (v) { return entero.format(v) + ' h'; });
    contar(outEuros, horasAnio * e, function (v) { return euros.format(v); });
    contar(outSemanas, semanasEq, function (v) { return decimal.format(v); });
    outFrase.textContent = frase(semanasEq, jornadas);

    var llenas = Math.min(SEMANAS, semanasEq);
    celdas.forEach(function (celda, idx) {
      var relleno = Math.max(0, Math.min(1, llenas - idx));
      celda.style.setProperty('--f', relleno);
      celda.classList.toggle('is-on', relleno > 0);
    });
    rejilla.classList.toggle('is-desborda', semanasEq > SEMANAS);
  }

  // Las tareas marcadas fijan las horas; tocar el deslizador las respeta.
  function sumarTareas() {
    var total = 0;
    chips.forEach(function (chip) {
      if (chip.getAttribute('aria-pressed') === 'true') total += Number(chip.dataset.horas);
    });
    horas.value = Math.min(Number(horas.max), total);
    recalcular();
  }

  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var activo = chip.getAttribute('aria-pressed') === 'true';
      chip.setAttribute('aria-pressed', activo ? 'false' : 'true');
      if (!reducido) {
        chip.classList.remove('is-pop');
        void chip.offsetWidth;
        chip.classList.add('is-pop');
      }
      sumarTareas();
    });
  });

  [horas, personas, coste].forEach(function (input) {
    input.addEventListener('input', recalcular);
  });

  // Preguntas de una en una. El resultado se ve siempre y cambia en vivo.
  var form = document.getElementById('calcForm');
  var pasos = Array.prototype.slice.call(form.querySelectorAll('.calc__paso'));
  var pasoNum = document.getElementById('calcPasoNum');
  var barra = document.getElementById('calcBarra');
  var atras = document.getElementById('calcAtras');
  var siguiente = document.getElementById('calcSiguiente');
  var fin = document.getElementById('calcFin');
  var actual = 0;

  function irA(n, enfocar) {
    actual = Math.max(0, Math.min(pasos.length - 1, n));
    pasos.forEach(function (p, i) {
      p.hidden = i !== actual;
      p.classList.toggle('is-entrando', i === actual && !reducido);
    });
    pasoNum.textContent = 'Pregunta ' + (actual + 1) + ' de ' + pasos.length;
    barra.style.width = ((actual + 1) / pasos.length) * 100 + '%';
    atras.hidden = actual === 0;
    var ultimo = actual === pasos.length - 1;
    siguiente.hidden = ultimo;
    fin.hidden = !ultimo;
    if (enfocar) {
      var objetivo = pasos[actual].querySelector('input, button');
      if (objetivo) objetivo.focus({ preventScroll: true });
    }
  }

  siguiente.addEventListener('click', function () { irA(actual + 1, true); });
  atras.addEventListener('click', function () { irA(actual - 1, true); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  irA(0, false);
  sumarTareas();
})();
