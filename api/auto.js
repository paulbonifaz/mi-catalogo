// Link para compartir UN vehiculo:  https://paul-catalogo.vercel.app/auto/<id>
// - WhatsApp, Facebook, etc. leen aqui la foto, el titulo y el precio (vista previa).
// - La persona sigue al catalogo con ese vehiculo abierto (/?auto=<id>).
// - Si el vehiculo ya no esta (vendido o borrado), el catalogo lo avisa y muestra los demas.
const https = require('https');

function getJson(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { timeout: 8000 }, (r) => {
      let body = '';
      r.setEncoding('utf8');
      r.on('data', (d) => (body += d));
      r.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (e) { reject(e); }
      });
    }).on('error', reject).on('timeout', function () { this.destroy(new Error('timeout')); });
  });
}

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'paul-catalogo.vercel.app').split(',')[0].trim();
  const base = `https://${host}`;

  let v = null;
  if (id) {
    try {
      const data = await getJson(`${base}/vehicles.json`);
      v = (data.vehicles || []).find((x) => x.id === id) || null;
    } catch (e) { /* sin vista previa: igual se lleva al catalogo */ }
  }

  const destino = `${base}/?auto=${encodeURIComponent(id)}`;
  const titulo = v
    ? `${v.title}${v.year ? ' ' + v.year : ''} — ${v.price || 'Consultar precio'}`
    : 'Paul AUTOS — Catálogo de Vehículos';
  const desc = v
    ? [v.kms, 'Quito', 'Paul, el man de los carros'].filter(Boolean).join(' · ')
    : 'Este vehículo ya no está disponible. Mira los demás en el catálogo.';
  const img = v && v.img ? (/^https?:/.test(v.img) ? v.img : base + v.img) : '';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  res.end(`<!DOCTYPE html>
<html lang="es"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Paul AUTOS">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(base + '/auto/' + id)}">
${img ? `<meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">` : ''}
<meta http-equiv="refresh" content="0;url=${esc(destino)}">
</head><body>
<script>location.replace(${JSON.stringify(destino)});</script>
<p><a href="${esc(destino)}">Ver el vehículo en el catálogo</a></p>
</body></html>`);
};
