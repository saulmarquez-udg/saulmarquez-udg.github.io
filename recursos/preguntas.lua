-- Agrega al final de cada entrada (blog y cursos) la sección de preguntas y comentarios,
-- y el contador de visitas si está configurado en _quarto.yml.
--
-- En _quarto.yml:
--   goatcounter: "codigo"          -> activa las estadísticas de visitas (https://codigo.goatcounter.com)
--   giscus-categoria-id: "DIC_..." -> activa los comentarios con GitHub Discussions
-- Si están vacíos, no se carga nada de terceros.

local REPO = 'saulmarquez-udg/saulmarquez-udg.github.io'
local REPO_ID = 'R_kgDOWa5qIQ'
local CORREO = 'saul.marquez@academicos.udg.mx'

local function texto(v)
  if v == nil then return '' end
  return pandoc.utils.stringify(v)
end

local function url(s)
  return (s:gsub('[^%w%-%._~]', function(c) return string.format('%%%02X', string.byte(c)) end))
end

local function attr(s)
  return (s:gsub('&', '&amp;'):gsub('"', '&quot;'):gsub('<', '&lt;'))
end

function Pandoc(doc)
  local m = doc.meta

  local gc = texto(m['goatcounter'])
  if gc ~= '' and quarto and quarto.doc then
    quarto.doc.include_text('in-header',
      '<script data-goatcounter="https://' .. gc .. '.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>')
  end

  local oc = m['oculta']
  if (oc == true or texto(oc) == 'true') and quarto and quarto.doc then
    quarto.doc.include_text('in-header', '<meta name="robots" content="noindex, nofollow">')
  end

  local p = m['preguntas']
  if not (p == true or texto(p) == 'true') then return doc end

  local titulo = texto(m['title'])
  local cat = texto(m['giscus-categoria'])
  local catid = texto(m['giscus-categoria-id'])
  if cat == '' then cat = 'Announcements' end

  local asunto = url('Pregunta sobre «' .. titulo .. '»')
  local errata = 'https://github.com/' .. REPO .. '/issues/new?template=errata.yml&title=' .. url('Errata: ' .. titulo)

  local h = {}
  h[#h + 1] = '<section class="preguntas" id="preguntas" aria-labelledby="preguntas-titulo">'
  h[#h + 1] = '<h2 id="preguntas-titulo" class="no-anchor">Preguntas y comentarios</h2>'
  if catid ~= '' then
    h[#h + 1] = '<p>Si algo no quedó claro, puede preguntarlo aquí; las preguntas quedan a la vista de los demás lectores. Para escribir hace falta una cuenta de GitHub. Si encontró un error, también puede <a href="' .. attr(errata) .. '">reportar una errata</a>.</p>'
    h[#h + 1] = '<div class="giscus"></div>'
    h[#h + 1] = '<script src="https://giscus.app/client.js" data-repo="' .. REPO .. '" data-repo-id="' .. REPO_ID ..
      '" data-category="' .. attr(cat) .. '" data-category-id="' .. attr(catid) ..
      '" data-mapping="pathname" data-strict="1" data-reactions-enabled="0" data-emit-metadata="0" data-input-position="top" data-theme="light" data-lang="es" data-loading="lazy" crossorigin="anonymous" async></script>'
  else
    h[#h + 1] = '<p>Si algo no quedó claro o encontró un error, escríbame a <a href="mailto:' .. CORREO .. '?subject=' .. asunto .. '">' .. CORREO ..
      '</a>, o <a href="' .. attr(errata) .. '">reporte una errata</a> en GitHub. Las correcciones se registran en la página de <a href="/erratas.html">erratas</a>.</p>'
  end
  h[#h + 1] = '</section>'
  doc.blocks:insert(pandoc.RawBlock('html', table.concat(h, '\n')))
  return doc
end
