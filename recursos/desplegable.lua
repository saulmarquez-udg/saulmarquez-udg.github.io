-- ::: {.desplegable titulo="Solución"}  se convierte en un bloque que el lector abre.
function Div(d)
  if not d.classes:includes('desplegable') then return nil end
  local t = d.attributes['titulo'] or 'Ver más'
  local r = { pandoc.RawBlock('html', '<details class="desplegable"><summary>' .. t .. '</summary>') }
  for _, b in ipairs(d.content) do r[#r + 1] = b end
  r[#r + 1] = pandoc.RawBlock('html', '</details>')
  return r
end
