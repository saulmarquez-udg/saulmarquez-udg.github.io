/* Convierte cada bloque  ::: {.grafica ...}  en una gráfica con controles.
   No necesitas modificar este archivo. La guía de uso está en LEEME.md */
(function () {
  var COLORES = { f: '#5a2a1e', g: '#c0801a', h: '#8a6d3b', tangente: '#2f6b5b' };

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
    var iguales = (implicita && leer(div, 'iguales') !== 'no') || leer(div, 'iguales') === 'si';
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

    var f1 = null, curvas = {}, evals = {};
    var franja = leer(div, 'franja') ? rango(leer(div, 'franja')) : null;
    var desde = leer(div, 'desde') === '' ? -Infinity : Number(leer(div, 'desde'));
    var unidades = leer(div, 'unidades').split(',').map(function (s) { return s.trim(); });
    if (franja) {
      b.create('polygon', [[x[0] - 1e4, franja[0]], [x[1] + 1e4, franja[0]], [x[1] + 1e4, franja[1]], [x[0] - 1e4, franja[1]]],
        { fillColor: '#2f6b5b', fillOpacity: 0.14, highlight: false, fixed: true, hasInnerPoints: false,
          vertices: { visible: false, fixed: true }, borders: { strokeColor: '#2f6b5b', strokeWidth: 1, dash: 2, highlight: false, fixed: true } });
    }
    if (leer(div, 'tenue')) {
      var ft = compilar(leer(div, 'tenue'), ['x']);
      var tope2 = leer(div, 'hasta') === '' ? Infinity : Number(leer(div, 'hasta'));
      b.create('functiongraph', [function (t) { return (t < desde || t > tope2) ? NaN : ft.apply(null, [t].concat(valores())); }],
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
      var tope = leer(div, 'hasta') === '' ? Infinity : Number(leer(div, 'hasta'));
      if (tope < Infinity) { var corta = evaluar; evaluar = function (t) { return t > tope ? NaN : corta(t); }; }
      if (n === 'f') f1 = evaluar;
      evals[n] = evaluar;
      curvas[n] = b.create('functiongraph', [evaluar], { strokeColor: COLORES[n], strokeWidth: 3, highlight: false });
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
    var nombre = leer(div, 'nombre') || 'f';
    var ud = unidades[0] ? ' ' + unidades[0] : '', uv = unidades[1] ? ' ' + unidades[1] : '';
    var up = unidades[1] ? ' ' + unidades[1] + '/' + unidades[0] : unidades[0] ? ' por ' + unidades[0] : '';
    // Derivada numérica; en el extremo izquierdo del dominio usa la derivada por la derecha.
    var der = function (t) {
      var e = 1e-5, izq = f1(t - e);
      if (isNaN(izq)) return (4 * f1(t + e) - f1(t + 2 * e) - 3 * f1(t)) / (2 * e);
      return (f1(t + e) - izq) / (2 * e);
    };
    var p0 = null, tang = leer(div, 'tangente');
    if (tang && f1) {
      if (tang === 'si') {
        p0 = { nombre: 'x\u2080', min: x[0], valor: x[0] + 0.6 * (x[1] - x[0]), max: x[1] };
        params.push(p0);
      } else p0 = control(tang);
      b.create('functiongraph', [function (t) { return f1(p0.valor) + der(p0.valor) * (t - p0.valor); }],
        { strokeColor: COLORES.tangente, strokeWidth: 2, highlight: false });
      b.create('point', [function () { return p0.valor; }, function () { return f1(p0.valor); }],
        { name: '', size: 4, color: COLORES.tangente, fixed: true, highlight: false });
      lectura = document.createElement('p'); lectura.className = 'lectura';
      actualizarLectura = function () {
        var q = p0.nombre;
        lectura.textContent = nombre + '(' + q + ') = ' + numero(f1(p0.valor)) + uv + '.  Pendiente de la tangente: ' +
          nombre + '\u2032(' + q + ') = ' + numero(der(p0.valor)) + up + '.';
      };
    }

    // secante="a, h": recta por (a, f(a)) y (a+h, f(a+h)), junto a la tangente en a.
    if (leer(div, 'secante') && f1) {
      var sp = leer(div, 'secante').split(',').map(function (s) { return s.trim(); });
      var base = isNaN(Number(sp[0])) ? control(sp[0]) : { valor: Number(sp[0]) }, inc = control(sp[1]);
      var A = function () { return base.valor; }, B = function () { return base.valor + inc.valor; };
      var ms = function () { return (f1(B()) - f1(A())) / inc.valor; };
      b.create('functiongraph', [function (t) { return f1(A()) + der(A()) * (t - A()); }],
        { strokeColor: COLORES.tangente, strokeWidth: 2, highlight: false });
      b.create('functiongraph', [function (t) { return f1(A()) + ms() * (t - A()); }],
        { strokeColor: COLORES.g, strokeWidth: 2, dash: 2, highlight: false });
      var cat = { strokeColor: '#8b9296', strokeWidth: 1, highlight: false, fixed: true };
      b.create('segment', [[A, function () { return f1(A()); }], [B, function () { return f1(A()); }]], cat);
      b.create('segment', [[B, function () { return f1(A()); }], [B, function () { return f1(B()); }]], cat);
      b.create('point', [A, function () { return f1(A()); }], { name: '', size: 4, color: COLORES.tangente, fixed: true, highlight: false });
      b.create('point', [B, function () { return f1(B()); }], { name: '', size: 4, color: COLORES.g, fixed: true, highlight: false });
      lectura = document.createElement('p'); lectura.className = 'lectura';
      actualizarLectura = function () {
        var m = ms(), d = der(A()), dif = Math.abs(d) > 1e-6 ? Math.abs((m - d) / d) * 100 : null;
        if (!leer(div, 'unidades')) {
          lectura.textContent = 'Pendiente de la secante: ' + numero(m) + '.  Pendiente de la tangente: ' + numero(d) + '.';
          return;
        }
        lectura.textContent = 'Promedio en [' + numero(A()) + ', ' + numero(B()) + '] (secante): ' + numero(m) + up +
          '.  Rapidez en ' + numero(A()) + ' (tangente): ' + numero(d) + up + '.' +
          (dif === null ? '' : '  Diferencia: ' + dif.toFixed(1) + ' %.');
      };
    }

    var num = function (s) { s = s.trim(); return isNaN(Number(s)) ? control(s) : { valor: Number(s) }; };
    var una2 = function (v) { return numero(Math.round(v * 100) / 100); };
    var simpson = function (g, a, z) {
      if (z === a) return 0;
      var m = 200, h = (z - a) / m, s = g(a) + g(z);
      for (var i = 1; i < m; i++) s += (i % 2 ? 4 : 2) * g(a + i * h);
      return s * h / 3;
    };

    // riemann="n, a, b, lower+upper": rectángulos bajo f; n puede ser un control.
    if (leer(div, 'riemann') && f1) {
      var rp = leer(div, 'riemann').split(','), rn = num(rp[0]), ra = Number(rp[1]), rb = Number(rp[2]);
      var tipos = (rp[3] || 'left').trim().split('+'), sumas = {};
      var colR = ['#c0801a', '#2f6b5b'];
      tipos.forEach(function (ti, k) {
        sumas[ti] = b.create('riemannsum', [f1, function () { return Math.round(rn.valor); }, ti, ra, rb],
          { fillColor: colR[k % 2], fillOpacity: tipos.length > 1 ? 0.22 : 0.3, strokeColor: colR[k % 2], strokeWidth: 1, highlight: false });
      });
      var exacta = simpson(f1, ra, rb), nombres = { left: 'Suma con el extremo izquierdo', right: 'Suma con el extremo derecho', middle: 'Suma con el punto medio', lower: 'Suma inferior', upper: 'Suma superior', trapezoidal: 'Regla del trapecio' };
      var ua = leer(div, 'unidades-area');
      lectura = document.createElement('p'); lectura.className = 'lectura';
      actualizarLectura = function () {
        var v = tipos.map(function (ti) { return nombres[ti] + ': ' + una2(sumas[ti].Value()) + (ua ? ' ' + ua : ''); });
        if (tipos.indexOf('lower') >= 0 && tipos.indexOf('upper') >= 0)
          v.push('Diferencia: ' + una2(sumas.upper.Value() - sumas.lower.Value()));
        lectura.textContent = 'Con ' + Math.round(rn.valor) + ' rectángulos. ' + v.join('. ') + '. Área exacta: ' + una2(exacta) + (ua ? ' ' + ua : '') + '.';
      };
    }

    // integral="a, x": sombrea el área bajo f (y bajo g, si existe) entre a y el control x.
    if (leer(div, 'integral') && f1) {
      var ip = leer(div, 'integral').split(','), ia = num(ip[0]), ix = control(ip[1].trim());
      var lim = function () { return [Math.min(ia.valor, ix.valor), Math.max(ia.valor, ix.valor)]; };
      // relleno como polígono que se recalcula
      var relleno = function (g, col) {
        var pol = b.create('curve', [[], []], { strokeWidth: 0, fillColor: col, fillOpacity: 0.25, highlight: false });
        pol.updateDataArray = function () {
          var l = lim(), m = 120, X = [l[0]], Y = [0];
          for (var i = 0; i <= m; i++) { var s = l[0] + (l[1] - l[0]) * i / m; X.push(s); Y.push(g(s)); }
          X.push(l[1]); Y.push(0); this.dataX = X; this.dataY = Y;
        };
      };
      relleno(f1, COLORES.f);
      if (evals.g) relleno(evals.g, COLORES.g);
      if (leer(div, 'acumulada') === 'si')
        b.create('functiongraph', [function (s) { return simpson(f1, ia.valor, s); }], { strokeColor: COLORES.tangente, strokeWidth: 2.5, dash: 0, highlight: false });
      var ui = leer(div, 'unidades-area');
      lectura = document.createElement('p'); lectura.className = 'lectura';
      actualizarLectura = function () {
        var A = simpson(f1, ia.valor, ix.valor), s = 'Área bajo ' + (leer(div, 'nombre') || 'f') + ' entre ' + numero(ia.valor) + ' y ' + numero(ix.valor) + ': ' + una2(A) + (ui ? ' ' + ui : '') + '.';
        if (evals.g) {
          var G = simpson(evals.g, ia.valor, ix.valor);
          s += '  Bajo ' + (leer(div, 'nombre2') || 'g') + ': ' + una2(G) + (ui ? ' ' + ui : '') + '.  Cociente: ' + (A ? (100 * G / A).toFixed(1) + ' %' : '—') + '.';
        }
        if (leer(div, 'acumulada') === 'si') s += '  Pendiente de la curva acumulada en ' + numero(ix.valor) + ': ' + una2(f1(ix.valor)) + '.';
        lectura.textContent = s;
      };
    }

    // campo="expresión en x, y": campo de pendientes de y' = F(x, y).
    if (leer(div, 'campo')) {
      var F2 = compilar(leer(div, 'campo'), ['x', 'y']);
      b.create('slopefield', [function (s, t) { return F2.apply(null, [s, t].concat(valores())); },
        [x[0], 24, x[1]], [y[0], 14, y[1]]], { strokeColor: '#b9a98c', strokeWidth: 1, highlight: false, scale: 0.8 });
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
          if (v >= franja[0] && v <= franja[1] && entra === null) entra = t;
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

    var mover = null, detener = function () {};
    function refrescar() { actualizarLectura(); if (mover) mover(false); b.fullUpdate(); }

    // moleculas="fracción que queda": partículas que se consumen al avanzar el control de la tangente.
    if (leer(div, 'moleculas') && p0) mover = particulas();
    function particulas() {
      var fr = compilar(leer(div, 'moleculas'), ['x']), NS = 'http://www.w3.org/2000/svg';
      var nom = (leer(div, 'especies') || 'reactivo, producto').split(',').map(function (s) { return s.trim(); });
      var W = 640, H = 130, N = 100, lista = [], s = document.createElementNS(NS, 'svg');
      s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('class', 'moleculas');
      s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Moléculas de ' + nom[0] + ' que se transforman en ' + nom[1]);
      var semilla = 7, azar = function () { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; };
      for (var i = 0; i < N; i++) {
        var c = document.createElementNS(NS, 'circle'), ang = azar() * 6.283;
        c.setAttribute('r', 5); c.setAttribute('stroke', COLORES.f); c.setAttribute('stroke-width', 1.5);
        lista.push({ c: c, x: 10 + azar() * (W - 20), y: 10 + azar() * (H - 20), u: Math.cos(ang), v: Math.sin(ang) });
        s.appendChild(c);
      }
      var ley = document.createElement('p'); ley.className = 'leyenda';
      div.insertBefore(ley, div.firstChild); div.insertBefore(s, div.firstChild);
      return function (pasoAnimado) {
        var n = Math.round(N * fr.apply(null, [p0.valor].concat(valores())));
        lista.forEach(function (q, i) {
          if (pasoAnimado) {
            q.x += q.u * 1.1; q.y += q.v * 1.1;
            if (q.x < 8 || q.x > W - 8) { q.u = -q.u; q.x = Math.max(8, Math.min(W - 8, q.x)); }
            if (q.y < 8 || q.y > H - 8) { q.v = -q.v; q.y = Math.max(8, Math.min(H - 8, q.y)); }
          }
          q.c.setAttribute('cx', q.x); q.c.setAttribute('cy', q.y);
          q.c.setAttribute('fill', i < n ? COLORES.f : '#ffffff');
        });
        ley.innerHTML = '';
        [['\u25CF ' + nom[0] + ': ' + n], ['\u25CB ' + nom[1] + ': ' + (N - n)]].forEach(function (z) {
          var e = document.createElement('span'); e.textContent = z[0]; ley.appendChild(e);
        });
      };
    }

    var caja = document.createElement('div'); caja.className = 'controles';
    params.forEach(function (p) {
      var et = document.createElement('label'), tx = document.createElement('span'), r = document.createElement('input');
      r.type = 'range'; r.min = p.min; r.max = p.max; r.step = p.paso || paso(p.max - p.min); r.value = p.valor;
      r.setAttribute('aria-label', etiquetas[p.nombre] || p.nombre);
      if (etiquetas[p.nombre]) et.className = 'larga';
      var pinta = function () { tx.textContent = (etiquetas[p.nombre] || p.nombre) + ' = ' + numero(p.valor); };
      p.fijar = function (v) { p.valor = v; r.value = v; pinta(); refrescar(); };
      r.addEventListener('input', function () { detener(); p.valor = Number(r.value); pinta(); refrescar(); });
      pinta(); et.appendChild(tx); et.appendChild(r); caja.appendChild(et);
    });
    (div.querySelector('.eje-x') || tablero).after(caja);

    // animar="h: 5, 0.05, 6": el control h va de 5 a 0.05 en 6 segundos.
    if (leer(div, 'animar')) {
      var an = leer(div, 'animar').split(':'), va = (an[1] || '').split(',').map(Number), pa = control(an[0].trim());
      if (va.length < 2 || va.some(isNaN)) throw new Error('animar necesita  control: inicio, fin, segundos');
      var bt = document.createElement('button'), id = null, avance = 0, antes = 0, dur = (va[2] || 6) * 1000;
      bt.type = 'button'; bt.className = 'boton'; bt.textContent = 'Reproducir';
      detener = function () { if (id) cancelAnimationFrame(id); id = null; avance = 0; bt.textContent = 'Reproducir'; };
      var cuadro = function (ahora) {
        avance = Math.min(1, avance + (ahora - antes) / dur); antes = ahora;
        pa.fijar(va[0] + (va[1] - va[0]) * avance);
        if (mover) mover(true);
        if (avance < 1) id = requestAnimationFrame(cuadro); else detener();
      };
      bt.addEventListener('click', function () {
        if (id) { cancelAnimationFrame(id); id = null; bt.textContent = 'Continuar'; return; }
        bt.textContent = 'Pausar'; antes = performance.now(); id = requestAnimationFrame(cuadro);
      });
      caja.appendChild(bt);
    }
    if (lectura) caja.after(lectura);
    refrescar();
  }

  function seguro(div, i) {
    try { dibujar(div, i); }
    catch (e) {
      div.querySelectorAll('.tablero, .eje').forEach(function (t) { t.remove(); });
      var p = document.createElement('p'); p.className = 'error';
      p.textContent = 'Revisa esta gráfica: ' + e.message;
      div.insertBefore(p, div.firstChild);
    }
  }
  // Una gráfica dentro de un desplegable cerrado no tiene ancho: se dibuja al abrirlo.
  document.querySelectorAll('.grafica').forEach(function (div, i) {
    var cerrado = div.closest('details:not([open])');
    if (!cerrado) { seguro(div, i); return; }
    cerrado.addEventListener('toggle', function abrir() {
      if (!cerrado.open || div.dataset.dibujada) return;
      div.dataset.dibujada = '1'; seguro(div, i);
    });
  });
})();
