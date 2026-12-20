/* Convierte un bloque  ::: {.cuestionario}  en preguntas de opción múltiple
   con retroalimentación. La guía de uso está en LEEME.md */
(function () {
  document.querySelectorAll('.cuestionario').forEach(function (div, k) {
    var preguntas = [], total = document.createElement('div');
    total.className = 'resultado';
    div.querySelectorAll('ul.task-list').forEach(function (ul, n) {
      var estado = { aciertos: null, ul: ul };
      ul.setAttribute('role', 'radiogroup');
      ul.setAttribute('aria-label', 'Opciones de la pregunta ' + (n + 1));
      ul.querySelectorAll('li').forEach(function (li) {
        var caja = li.querySelector('input[type=checkbox]'), correcta = caja.hasAttribute('checked');
        var radio = document.createElement('input');
        radio.type = 'radio'; radio.name = 'c' + k + 'p' + n;
        caja.replaceWith(radio);
        var et = radio.closest('label'), texto = document.createElement('span');
        while (radio.nextSibling) texto.appendChild(radio.nextSibling);
        et.appendChild(texto);
        var retro = texto.querySelector('.retro');
        if (!retro) { retro = document.createElement('span'); retro.className = 'retro'; texto.appendChild(retro); }
        retro.insertBefore(document.createTextNode(correcta ? 'Correcto. ' : 'No es correcto. '), retro.firstChild);
        retro.setAttribute('role', 'status');
        radio.addEventListener('change', function () {
          ul.querySelectorAll('li').forEach(function (o) { o.classList.remove('elegida', 'bien', 'mal'); });
          li.classList.add('elegida', correcta ? 'bien' : 'mal');
          if (estado.primera === undefined) estado.primera = correcta;
          resumen();
        });
      });
      preguntas.push(estado);
    });
    var p = document.createElement('p'), b = document.createElement('button');
    b.type = 'button'; b.className = 'boton'; b.textContent = 'Empezar de nuevo';
    p.setAttribute('role', 'status');
    total.appendChild(p); total.appendChild(b); div.appendChild(total);
    function resumen() {
      var hechas = preguntas.filter(function (q) { return q.primera !== undefined; });
      var bien = hechas.filter(function (q) { return q.primera; }).length;
      p.textContent = hechas.length < preguntas.length ?
        'Respondidas: ' + hechas.length + ' de ' + preguntas.length + '.' :
        'Aciertos al primer intento: ' + bien + ' de ' + preguntas.length + '.';
      b.hidden = hechas.length === 0;
    }
    b.addEventListener('click', function () {
      preguntas.forEach(function (q) {
        q.primera = undefined;
        q.ul.querySelectorAll('li').forEach(function (o) { o.classList.remove('elegida', 'bien', 'mal'); });
        q.ul.querySelectorAll('input').forEach(function (r) { r.checked = false; });
      });
      resumen(); div.scrollIntoView();
    });
    resumen();
  });
})();
