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
      if (n.length < 3 || n.length > 4 || n.some(isNaN) || n[0] >= n[2]) throw new Error('el control "' + t.trim() + '" no es válido; escribe  nombre: mínimo, inicial, máximo');
      return { nombre: m[0].trim(), min: n[0], valor: n[1], max: n[2], paso: n[3] };
    });
    var nombres = params.map(function (p) { return p.nombre; });
    function control(nombre) {
      var p = params.filter(function (q) { return q.nombre === nombre; })[0];
      if (!p) throw new Error('falta el control "' + nombre + '"');
      return p;
    }
    var etiquetas = {};
    leer(div, 'etiquetas').split(';').forEach(function (s) {
      var k = s.indexOf(':'); if (k > 0) etiquetas[s.slice(0, k).trim()] = s.slice(k + 1).trim();
    });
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
      showCopyright: false, showNavigation: ancho > 450 && !leer(div, 'ejes'),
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
    var franja = leer(div, 'franja') ? rango(leer(div, 'franja')) : null;
    var desde = leer(div, 'desde') === '' ? -Infinity : Number(leer(div, 'desde'));
    var unidades = leer(div, 'unidades').split(',').map(function (s) { return s.trim(); });
    if (franja) {
      b.create('polygon', [[x[0] - 1e4, franja[0]], [x[1] + 1e4, franja[0]], [x[1] + 1e4, franja[1]], [x[0] - 1e4, franja[1]]],
        { fillColor: '#267355', fillOpacity: 0.14, highlight: false, fixed: true, hasInnerPoints: false,
          vertices: { visible: false, fixed: true }, borders: { strokeColor: '#267355', strokeWidth: 1, dash: 2, highlight: false, fixed: true } });
    }
    if (leer(div, 'tenue')) {
      var ft = compilar(leer(div, 'tenue'), ['x']);
      b.create('functiongraph', [function (t) { return t < desde ? NaN : ft.apply(null, [t].concat(valores())); }],
        { strokeColor: '#8b9296', strokeWidth: 2, highlight: false });
    }
    // dosis="P, D, T": primera dosis P y después dosis D cada T, sumando los efectos.
    var dosis = leer(div, 'dosis') ? leer(div, 'dosis').split(',').map(function (s) { return control(s.trim()); }) : null;
    if (dosis && dosis.length !== 3) throw new Error('dosis necesita tres controles, por ejemplo  dosis="P, D, T"');
    Object.keys(expr).forEach(function (n) {
      var fn = compilar(expr[n], ['x']);
      var evaluar = function (t) { return fn.apply(null, [t].concat(valores())); };
      if (n === 'f' && dosis) {
        var una = evaluar;
        evaluar = function (t) {
          if (t < 0) return NaN;
          var s = dosis[0].valor * una(t);
          for (var u = dosis[2].valor; u <= t; u += dosis[2].valor) s += dosis[1].valor * una(t - u);
          return s;
        };
      }
      if (desde > -Infinity) { var libre = evaluar; evaluar = function (t) { return t < desde ? NaN : libre(t); }; }
      if (n === 'f') f1 = evaluar;
      b.create('functiongraph', [evaluar], { strokeColor: COLORES[n], strokeWidth: 3, highlight: false });
    });
    if (implicita) {
      var F = compilar(implicita, ['x', 'y']);
      b.create('implicitcurve', [function (s, t) { return F.apply(null, [s, t].concat(valores())); }],
        { strokeColor: COLORES.f, strokeWidth: 3, highlight: false, resolution_outer: 8, resolution_inner: 8 });
    }

    leer(div, 'puntos').split(';').filter(function (s) { return s.trim(); }).forEach(function (s) {
      var q = s.split(',').map(Number);
      if (q.length !== 2 || q.some(isNaN)) throw new Error('el punto "' + s.trim() + '" no es válido; escribe  x, y');
      b.create('point', q, { name: '', size: 3, color: '#b3263a', fixed: true, highlight: false });
    });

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

    if (franja && f1) {
      lectura = document.createElement('p'); lectura.className = 'lectura';
      lectura.setAttribute('aria-live', 'polite');
      var ux = unidades[0] ? ' ' + unidades[0] : '', uy = unidades[1] ? ' ' + unidades[1] : '';
      actualizarLectura = function () {
        var a = Math.max(x[0], desde), fin = leer(div, 'hasta') ? Number(leer(div, 'hasta')) : x[1];
        var N = 4000, h = (fin - a) / N, dentro = 0, sobre = 0, max = -Infinity, tmax = a, entra = null;
        for (var i = 0; i <= N; i++) {
          var t = a + i * h, v = f1(t);
          if (v > max) { max = v; tmax = t; }
          if (v >= franja[0] && entra === null) entra = t;
          if (v > franja[1]) sobre += h; else if (v >= franja[0]) dentro += h;
        }
        var una1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1); };
        lectura.textContent = 'Máximo: ' + una1(max) + uy + ', en t = ' + una1(tmax) + ux + '. ' +
          (entra === null ? 'Nunca entra en la franja.' :
            'Llega a la franja en t = ' + una1(entra) + ux + '. Tiempo dentro: ' + una1(dentro) + ux + '. ' +
            (sobre > 0.01 ? 'Tiempo por encima: ' + una1(sobre) + ux + '.' : 'No la rebasa.')) +
          ' (Entre ' + numero(a) + ' y ' + numero(fin) + ux + '.)';
        lectura.classList.toggle('alerta', sobre > 0.01);
      };
    }

    // Nombres de los ejes:  ejes="t (h), C (mg/L)"
    if (leer(div, 'ejes')) {
      var ej = leer(div, 'ejes').split(','), ey = document.createElement('div'), ex = document.createElement('div');
      ey.className = 'eje'; ey.textContent = (ej[1] || '').trim(); tablero.before(ey);
      ex.className = 'eje eje-x'; ex.textContent = ej[0].trim(); tablero.after(ex);
    }

    var caja = document.createElement('div'); caja.className = 'controles';
    params.forEach(function (p) {
      var et = document.createElement('label'), tx = document.createElement('span'), r = document.createElement('input');
      r.type = 'range'; r.min = p.min; r.max = p.max; r.step = p.paso || paso(p.max - p.min); r.value = p.valor;
      r.setAttribute('aria-label', etiquetas[p.nombre] || p.nombre);
      if (etiquetas[p.nombre]) et.className = 'larga';
      var pinta = function () { tx.textContent = (etiquetas[p.nombre] || p.nombre) + ' = ' + numero(p.valor); };
      r.addEventListener('input', function () { p.valor = Number(r.value); pinta(); actualizarLectura(); b.fullUpdate(); });
      pinta(); et.appendChild(tx); et.appendChild(r); caja.appendChild(et);
    });
    (div.querySelector('.eje-x') || tablero).after(caja);
    if (lectura) caja.after(lectura);
    actualizarLectura(); b.fullUpdate();
  }

  document.querySelectorAll('.grafica').forEach(function (div, i) {
    try { dibujar(div, i); }
    catch (e) {
      div.querySelectorAll('.tablero, .eje').forEach(function (t) { t.remove(); });
      var p = document.createElement('p'); p.className = 'error';
      p.textContent = 'Revisa esta gráfica: ' + e.message;
      div.insertBefore(p, div.firstChild);
    }
  });
})();
