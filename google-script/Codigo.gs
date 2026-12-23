/**
 * Catálogo Sublimación — publica el catálogo del celular cuando cambia la carpeta del Drive.
 *
 * Cada 5 minutos busca archivos nuevos o modificados dentro de CATALOGO MODATELAS (y sus subcarpetas).
 * Si encuentra alguno, le pide a GitHub que vuelva a leer el Drive y publique el catálogo.
 * La llave de GitHub NO va en este código: se guarda en Configuración del proyecto → Propiedades
 * de la secuencia de comandos, con el nombre GITHUB_TOKEN.
 *
 * Uso (una sola vez): ejecutar  instalar  y aceptar los permisos.
 * Pruebas: probarDeteccion (solo mira el Drive) y probarPublicar (publica una vez).
 */
const CARPETA_CATALOGO = '1UswdTNur0HFNMGvHxOR00U9_NrrzANbN'; // CATALOGO MODATELAS
const REPO = 'dsolismendez23-design/catalogo-sublimacion';
const FLUJO = 'publicar.yml';
const CADA_MINUTOS = 5;
const MARGEN_MIN = 3; // se revisa un poco hacia atrás por si Drive tarda en registrar un cambio

/** Deja programada la revisión cada 5 minutos y prueba la llave de GitHub. */
function instalar() {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'revisarCambios')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('revisarCambios').timeBased().everyMinutes(CADA_MINUTOS).create();
  const props = PropertiesService.getScriptProperties();
  props.setProperty('ULTIMA_REVISION', new Date().toISOString());
  props.deleteProperty('VISTOS');
  llave_(); // avisa ya si falta la llave
  console.log(`Listo: revisará la carpeta cada ${CADA_MINUTOS} minutos.`);
}

/** Lo ejecuta el activador cada 5 minutos. */
function revisarCambios() {
  const props = PropertiesService.getScriptProperties();
  const ahora = new Date();
  const ultima = new Date(props.getProperty('ULTIMA_REVISION') || ahora.getTime() - 10 * 60000);
  const vistos = JSON.parse(props.getProperty('VISTOS') || '{}'); // cambios ya publicados: { "id@fecha": hora }

  const cambios = buscarCambios_(new Date(ultima.getTime() - MARGEN_MIN * 60000), 20)
    .filter((c) => !vistos[c.clave]);

  if (cambios.length) {
    publicar_(); // si falla, lanza error y la próxima revisión lo vuelve a intentar
    console.log(`Publicado por ${cambios.length} cambio(s): ${cambios.map((c) => c.nombre).join(', ')}`);
    cambios.forEach((c) => { vistos[c.clave] = ahora.getTime(); });
  }
  // Solo se recuerdan los cambios recientes (los más viejos ya quedan fuera del margen)
  Object.keys(vistos).forEach((k) => { if (ahora.getTime() - vistos[k] > 60 * 60000) delete vistos[k]; });
  props.setProperty('VISTOS', JSON.stringify(vistos));
  props.setProperty('ULTIMA_REVISION', ahora.toISOString());
}

/** Solo revisa: muestra los archivos del catálogo modificados en los últimos 30 días. No publica. */
function probarDeteccion() {
  const cambios = buscarCambios_(new Date(Date.now() - 30 * 86400000), 15);
  console.log(cambios.length
    ? `Encontré ${cambios.length} archivo(s) del catálogo modificados en 30 días (máx. 15):\n` +
      cambios.map((c) => `  ${c.nombre}  (${c.fecha})`).join('\n')
    : 'No encontré archivos del catálogo modificados en los últimos 30 días.');
}

/** Publica una vez, para comprobar que la llave de GitHub sirve. */
function probarPublicar() {
  publicar_();
  console.log('GitHub recibió la orden: el catálogo se publica en 1 o 2 minutos.');
}

// ---------- Internos ----------

function buscarCambios_(desde, maximo) {
  const fecha = Utilities.formatDate(desde, 'UTC', "yyyy-MM-dd'T'HH:mm:ss");
  const it = DriveApp.searchFiles(`modifiedDate > '${fecha}'`);
  const memo = {};
  const res = [];
  while (it.hasNext() && res.length < maximo) {
    const f = it.next();
    if (!dentroDelCatalogo_(f, memo, 0)) continue;
    const mod = f.getLastUpdated();
    res.push({ clave: `${f.getId()}@${mod.getTime()}`, nombre: f.getName(), fecha: mod.toLocaleString() });
  }
  return res;
}

// Sube por las carpetas padre hasta encontrar CATALOGO MODATELAS (memo evita repetir carpetas)
function dentroDelCatalogo_(item, memo, nivel) {
  if (nivel > 12) return false;
  const padres = item.getParents();
  while (padres.hasNext()) {
    const p = padres.next();
    const id = p.getId();
    if (id === CARPETA_CATALOGO) return true;
    if (!(id in memo)) memo[id] = dentroDelCatalogo_(p, memo, nivel + 1);
    if (memo[id]) return true;
  }
  return false;
}

function llave_() {
  const t = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!t) throw new Error('Falta la llave: agregue la propiedad GITHUB_TOKEN en Configuración del proyecto.');
  return t.trim();
}

function publicar_() {
  const r = UrlFetchApp.fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${FLUJO}/dispatches`, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ ref: 'main' }),
    headers: {
      Authorization: 'Bearer ' + llave_(),
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    muteHttpExceptions: true,
  });
  const c = r.getResponseCode();
  if (c === 204) return;
  if (c === 401) throw new Error('GitHub rechazó la llave (venció o se copió mal). Cree una nueva y reemplace GITHUB_TOKEN.');
  if (c === 403 || c === 404) throw new Error('La llave no tiene permiso: debe ser solo para catalogo-sublimacion con "Actions: Read and write".');
  throw new Error(`GitHub respondió ${c}: ${r.getContentText().slice(0, 200)}`);
}
