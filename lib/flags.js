// Site flags read from Vercel env. SMARTPLAYAI_LIVE switches the footer's "A SmartPlay AI™ product"
// link from www.smartplayapps.com to smartplayai.com. Missing, empty or anything but an explicit
// yes counts as off, so a fresh project never links to smartplayai.com by accident.
function smartplayaiLive(env) {
  return /^(1|true|yes|on)$/i.test(String((env || {}).SMARTPLAYAI_LIVE || '').trim());
}

module.exports = { smartplayaiLive };
