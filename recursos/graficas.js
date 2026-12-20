/* Convierte cada bloque  ::: {.grafica ...}  en una gráfica con controles.
   No necesitas modificar este archivo. La guía de uso está en LEEME.md */
(function () {
  var COLORES = { f: '#1b6478', g: '#c2571a', h: '#7a3b8f' };

  function leer(div, nombre) {
    return div.getAttribute('data-' + nombre) || div.getAttribute(nombre) || '';
  }
  function rango(texto, defecto) {
    var v = (texto || defecto).split(',').map(Number);
    if (v.length < 2 || v.some(isNaN) || v[0] >= v[1]) throw new Error('el rango "' + texto + '" no es válido; escribe, por ejemplo, -5,5');
    return v;
  }
  function paso(largo) {           // 0.01, 0.02, 0.05, 0.1, ...
    var e = Math.pow(10, Math.floor(Math.log10(largo / 100))), m = largo / 100 / e;
    return Number((e * (m >= 5 ? 5 : m >= 2 ? 2 : 1)).toPrecision(1));
  }
  function numero(v) { return String(Math.round(v * 1000) / 1000).replace('-', '\u2212'); }

  function dibujar(div, indice) {
    var expr = {}, implicita = leer(div, 'implicita');
    ['f', 'g', 'h'].forEach(function (n) { if (leer(div, n)) expr[n] = leer(div, n); });
    if (!implicita && !expr.f) throw new Error('falta la fórmula: escribe f="..." o implicita="..."');

    var x = rango(leer(div, 'x'), '-5,5'), y = rango(leer(div, 'y'), '-5,5');

    var params = leer(div, 'controles').split(';').filter(function (t) { return t.trim(); }).map(function (t) {
      var m = t.split(':'), n = (m[1] || '').split(',').map(Number);
      if (n.length !== 3 || n.some(isNaN) || n[0] >= n[2]) throw new Error('el control "' + t.trim() + '" no es válido; escribe  nombre: mínimo, inicial, máximo');
      return { nombre: m[0].trim(), min: n[0], valor: n[1], max: n[2] };
    });
    var nombres = params.map(function (p) { return p.nombre; });
    function valores() { return params.map(function (p) { return p.valor; }); }

    var tablero = document.createElement('div');
    tablero.className = 'tablero jxgbox'; tablero.id = 'grafica-' + indice;
    tablero.setAttribute('role', 'img');
    tablero.setAttribute('aria-label', 'Gráfica de ' + (implicita ? implicita + ' = 0' : expr.f));
    div.insertBefore(tablero, div.firstChild);
    var iguales = implicita || leer(div, 'iguales') === 'si';
    var ancho = tablero.clientWidth || 600;
    var alto = iguales ? ancho * (y[1] - y[0]) / (x[1] - x[0]) : ancho * 0.6;
    tablero.style.height = Math.round(Math.max(240, Math.min(alto, 560))) + 'px';

    var b = JXG.JSXGraph.initBoard(tablero.id, {
      boundingbox: [x[0], y[1], x[1], y[0]], axis: true, keepaspectratio: !!iguales,
      showCopyright: false, showNavigation: ancho > 450,
      pan: { enabled: true, needTwoFingers: true, needShift: false },
      zoom: { wheel: true, needShift: true }
    });

    // Las fórmulas se evalúan con JessieCode (parte de JSXGraph), no con eval.
    function compilar(texto, vars) {
      var fn, prueba;
      try {
        fn = b.jc.snippet(texto, true, vars.concat(nombres).join(','), true);
        prueba = fn.apply(null, vars.map(function () { return 1; }).concat(valores()));
      } catch (e) { prueba = null; }
      if (typeof prueba !== 'number') throw new Error('no entiendo la fórmula "' + texto + '". Revisa los paréntesis, que cada producto lleve * y que cada letra tenga su control.');
      return fn;
    }

    var f1 = null;
    Object.keys(expr).forEach(function (n) {
      var fn = compilar(expr[n], ['x']);
      var evaluar = function (t) { return fn.apply(null, [t].concat(valores())); };
      if (n === 'f') f1 = evaluar;
      b.create('functiongraph', [evaluar], { strokeColor: COLORES[n], strokeWidth: 3, highlight: false });
    });
    if (implicita) {
      var F = compilar(implicita, ['x', 'y']);
      b.create('implicitcurve', [function (s, t) { return F.apply(null, [s, t].concat(valores())); }],
        { strokeColor: COLORES.f, strokeWidth: 3, highlight: false, resolution_outer: 8, resolution_inner: 8 });
    }

    var lectura = null, actualizarLectura = function () {};
    if (leer(div, 'tangente') === 'si' && f1) {
      var der = function (t) { var e = 1e-5; return (f1(t + e) - f1(t - e)) / (2 * e); };
      params.push({ nombre: 'x\u2080', min: x[0], valor: x[0] + 0.6 * (x[1] - x[0]), max: x[1], punto: true });
      var p0 = params[params.length - 1];
      var P = b.create('point', [function () { return p0.valor; }, function () { return f1(p0.valor); }],
        { name: '', size: 4, color: COLORES.g, fixed: true, highlight: false });
      b.create('functiongraph', [function (t) { return f1(p0.valor) + der(p0.valor) * (t - p0.valor); }],
        { strokeColor: COLORES.g, strokeWidth: 2, dash: 2, highlight: false });
      lectura = document.createElement('p'); lectura.className = 'lectura';
      actualizarLectura = function () {
        lectura.textContent = 'f(x\u2080) = ' + numero(f1(p0.valor)) + ',  pendiente f\u2032(x\u2080) = ' + numero(der(p0.valor));
      };
    }

    var caja = document.createElement('div'); caja.className = 'controles';
    params.forEach(function (p) {
      var et = document.createElement('label'), tx = document.createElement('span'), r = document.createElement('input');
      r.type = 'range'; r.min = p.min; r.max = p.max; r.step = paso(p.max - p.min); r.value = p.valor;
      r.setAttribute('aria-label', p.nombre);
      var pinta = function () { tx.textContent = p.nombre + ' = ' + numero(p.valor); };
      r.addEventListener('input', function () { p.valor = Number(r.value); pinta(); actualizarLectura(); b.fullUpdate(); });
      pinta(); et.appendChild(tx); et.appendChild(r); caja.appendChild(et);
    });
    tablero.after(caja);
    if (lectura) caja.after(lectura);
    actualizarLectura(); b.fullUpdate();
  }

  document.querySelectorAll('.grafica').forEach(function (div, i) {
    try { dibujar(div, i); }
    catch (e) {
      var t = div.querySelector('.tablero'); if (t) t.remove();
      var p = document.createElement('p'); p.className = 'error';
      p.textContent = 'Revisa esta gráfica: ' + e.message;
      div.insertBefore(p, div.firstChild);
    }
  });
})();
