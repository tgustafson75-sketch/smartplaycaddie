// GET /api/flags: the public site flags /js/spai.js needs. Booleans only, never env values.
const { smartplayaiLive } = require('../lib/flags.js');

module.exports = function flags(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300');
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 200;
  res.end(JSON.stringify({ smartplayaiLive: smartplayaiLive(process.env) }));
};
