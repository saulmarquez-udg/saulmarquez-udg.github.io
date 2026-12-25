/* Construcciones geométricas con puntos que se arrastran.
   Uso en una entrada (bloque HTML):
     <div class="widget escena" data-x="-5,5" data-y="-4,4">
       <script type="text/plain" class="guion">
         var A = punto(-2, -1, 'A');
         var B = punto(3, 1, 'B');
         recta(A, B);
         lectura(function () { return 'A = ' + par(A); });
       </script>
     </div>
   Ayudas disponibles dentro del guion: punto, fijo, deslizador, recta, segmento, semirrecta,
   vector, poligono, circulo, circulo3, curva, implicita, texto, lectura, par, num, X, Y, b. */
(function () {
  var C = { punto: '#2f6b5b', fijo: '#5a2a1e', linea: '#5a2a1e', linea2: '#c0801a', tenue: '#b9a98c', relleno: '#c0801a' };
  function num(v, d) { var p = Math.pow(10, d === undefined ? 2 : d); return String(Math.round(v * p) / p).replace('-', '\u2212'); }

  function montar(div, indice) {
    var guion = div.querySelector('script.guion');
    if (!guion) return;
    var rx = (div.getAttribute('data-x') || '-5,5').split(',').map(Number);
    var ry = (div.getAttribute('data-y') || '-5,5').split(',').map(Number);
    var ejes = div.getAttribute('data-ejes') !== 'no';
    var tablero = document.createElement('div');
    tablero.className = 'tablero jxgbox'; tablero.id = 'escena-' + indice;
    tablero.setAttribute('role', 'img');
    tablero.setAttribute('aria-label', div.getAttribute('data-descripcion') || 'Construcción geométrica interactiva');
    div.insertBefore(tablero, div.firstChild);
    var ancho = tablero.clientWidth || 600;
    var alto = ancho * (ry[1] - ry[0]) / (rx[1] - rx[0]);
    tablero.style.height = Math.round(Math.max(260, Math.min(alto, 600))) + 'px';
    var b = JXG.JSXGraph.initBoard(tablero.id, {
      boundingbox: [rx[0], ry[1], rx[1], ry[0]], axis: ejes, grid: false, keepaspectratio: true,
      showCopyright: false, showNavigation: false,
      pan: { enabled: false }, zoom: { wheel: false },
      defaultAxes: { x: { ticks: { strokeColor: '#ccc' } }, y: { ticks: { strokeColor: '#ccc' } } }
    });
    var lecturas = [], controles = null;
    function caja() {
      if (!controles) { controles = document.createElement('div'); controles.className = 'controles'; tablero.after(controles); }
      return controles;
    }
    var H = {
      b: b, JXG: JXG, num: num,
      X: function (p) { return typeof p === 'function' ? p().X() : p.X(); },
      Y: function (p) { return typeof p === 'function' ? p().Y() : p.Y(); },
      par: function (p, d) { return '(' + num(p.X(), d) + ', ' + num(p.Y(), d) + ')'; },
      punto: function (x, y, nombre, op) {
        return b.create('point', [x, y], Object.assign({ name: nombre || '', size: 4, fillColor: C.punto, strokeColor: C.punto,
          label: { offset: [8, 8], fontSize: 15, strokeColor: '#222' }, snapToGrid: false, showInfobox: false }, op || {}));
      },
      fijo: function (coords, nombre, op) {
        return b.create('point', coords, Object.assign({ name: nombre || '', size: 3, fixed: true, fillColor: C.fijo, strokeColor: C.fijo,
          label: { offset: [8, 8], fontSize: 15, strokeColor: '#222' }, showInfobox: false, highlight: false }, op || {}));
      },
      deslizador: function (nombre, etiqueta, min, ini, max, paso) {
        var lab = document.createElement('label'); lab.className = 'larga';
        var sp = document.createElement('span'), inp = document.createElement('input');
        inp.type = 'range'; inp.min = min; inp.max = max; inp.step = paso || (max - min) / 100; inp.value = ini;
        inp.setAttribute('aria-label', etiqueta);
        var obj = { valor: ini, Value: function () { return obj.valor; } };
        function poner() { sp.textContent = etiqueta + ' = ' + num(obj.valor, 3); }
        inp.addEventListener('input', function () { obj.valor = +inp.value; poner(); b.update(); actualizar(); });
        poner(); lab.appendChild(sp); lab.appendChild(inp); caja().appendChild(lab);
        return obj;
      },
      recta: function (p, q, op) { return b.create('line', [p, q], Object.assign({ strokeColor: C.linea, strokeWidth: 2, highlight: false }, op || {})); },
      segmento: function (p, q, op) { return b.create('segment', [p, q], Object.assign({ strokeColor: C.linea, strokeWidth: 2, highlight: false }, op || {})); },
      semirrecta: function (p, q, op) { return b.create('line', [p, q], Object.assign({ straightFirst: false, strokeColor: C.linea, strokeWidth: 2, highlight: false }, op || {})); },
      vector: function (p, q, op) { return b.create('arrow', [p, q], Object.assign({ strokeColor: C.linea2, strokeWidth: 2.5, highlight: false }, op || {})); },
      poligono: function (pts, op) {
        return b.create('polygon', pts, Object.assign({ fillColor: C.relleno, fillOpacity: 0.12, highlight: false, vertices: { visible: false },
          borders: { strokeColor: C.linea, strokeWidth: 2, highlight: false } }, op || {}));
      },
      circulo: function (centro, radio, op) { return b.create('circle', [centro, radio], Object.assign({ strokeColor: C.linea, strokeWidth: 2, highlight: false }, op || {})); },
      circulo3: function (p, q, r, op) { return b.create('circumcircle', [p, q, r], Object.assign({ strokeColor: C.linea2, strokeWidth: 2, highlight: false, center: { visible: false } }, op || {})); },
      curva: function (fx, fy, a, c, op) { return b.create('curve', [fx, fy, a, c], Object.assign({ strokeColor: C.linea, strokeWidth: 2.5, highlight: false }, op || {})); },
      grafica: function (f, op) { return b.create('functiongraph', [f], Object.assign({ strokeColor: C.linea, strokeWidth: 2.5, highlight: false }, op || {})); },
      implicita: function (F, op) { return b.create('implicitcurve', [F], Object.assign({ strokeColor: C.linea, strokeWidth: 2.5, highlight: false }, op || {})); },
      texto: function (x, y, t, op) { return b.create('text', [x, y, t], Object.assign({ fontSize: 14, highlight: false, fixed: true }, op || {})); },
      lectura: function (fn) {
        var p = document.createElement('p'); p.className = 'lectura'; p.setAttribute('aria-live', 'polite');
        lecturas.push({ p: p, fn: fn });
        (div.querySelector('.lecturas') || div).appendChild(p);
      },
      colores: C
    };
    function actualizar() { lecturas.forEach(function (l) { try { l.p.textContent = l.fn(); } catch (e) { l.p.textContent = ''; } }); }
    var nombres = Object.keys(H), cuerpo = guion.textContent;
    var f = new Function(nombres.join(','), cuerpo);
    f.apply(null, nombres.map(function (k) { return H[k]; }));
    b.on('update', actualizar);
    if (controles && lecturas.length) { var ult = lecturas[0].p; controles.after(ult); for (var i = 1; i < lecturas.length; i++) { lecturas[i - 1].p.after(lecturas[i].p); } }
    b.fullUpdate(); actualizar();
  }
  function seguro(div, i) {
    try { montar(div, i); }
    catch (e) {
      var p = document.createElement('p'); p.className = 'error';
      p.textContent = 'Revisa esta construcción: ' + e.message;
      div.insertBefore(p, div.firstChild);
    }
  }
  document.querySelectorAll('.escena').forEach(function (div, i) {
    var cerrado = div.closest('details:not([open])');
    if (!cerrado) { seguro(div, i); return; }
    cerrado.addEventListener('toggle', function abrir() {
      if (!cerrado.open || div.dataset.dibujada) return;
      div.dataset.dibujada = '1'; seguro(div, i);
    });
  });
})();
