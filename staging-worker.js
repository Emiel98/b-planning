import app from './worker.js';
export default {
 async fetch(request, env, ctx) {
  const host = new URL(request.url).hostname;
  if (env.STAGING_MODE !== 'isolated' || !env.DB || !(host === 'localhost' || host === '127.0.0.1' || host === 'ploeg-b-planning-test.emiel-lothar-verhagen.workers.dev')) return new Response('Testomgeving niet correct geconfigureerd', {status:503});
  const safe = {DB:env.DB, LOGIN_PIN:env.LOGIN_PIN, VIEWER_PIN:env.VIEWER_PIN, SESSION_SECRET:env.SESSION_SECRET};
  if (!safe.LOGIN_PIN || !safe.SESSION_SECRET) return new Response('Afzonderlijke testsecrets vereist', {status:503});
  const response = await app.fetch(request,safe,ctx);
  if (!(response.headers.get('content-type')||'').includes('text/html')) return response;
  return new HTMLRewriter().on('body',{element(el){el.prepend('<div style="background:#a45c13;color:white;text-align:center;padding:8px;font: bold 14px system-ui;position:relative;z-index:99999">TESTOMGEVING · UITSLUITEND FICTIEVE GEGEVENS</div>',{html:true});}}).transform(response);
 }
};
