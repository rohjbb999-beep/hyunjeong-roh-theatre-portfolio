const CONTACT_RECIPIENT = 'rohjbb999@gmail.com';
const CONTACT_ORIGINS = ['https://hyunjeongroh.com', 'https://www.hyunjeongroh.com'];
const HOURLY_LIMIT = 12;

function doPost(event) {
  const input = event && event.parameter || {};
  const origin = CONTACT_ORIGINS.find(function (value) { return value === input.siteOrigin; });
  const requestId = /^[a-f0-9-]{36}$/i.test(input.requestId || '') ? input.requestId : '';
  if (!origin || !requestId) return HtmlService.createHtmlOutput('Invalid request');

  const name = String(input.senderName || '').trim();
  const email = String(input.senderEmail || '').trim();
  const message = String(input.message || '').trim();
  if (input.website || !name || name.length > 100 || /[\r\n]/.test(name) ||
      !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || email.length > 254 ||
      !message || message.length > 4000) {
    return contactResponse(origin, requestId, 'invalid');
  }

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return contactResponse(origin, requestId, 'busy');
  try {
    const cache = CacheService.getScriptCache();
    const requestKey = 'sent:' + requestId;
    if (cache.get(requestKey)) return contactResponse(origin, requestId, 'sent');
    const hourKey = 'hour:' + Math.floor(Date.now() / 3600000);
    const count = Number(cache.get(hourKey) || 0);
    if (count >= HOURLY_LIMIT || MailApp.getRemainingDailyQuota() < 1) {
      return contactResponse(origin, requestId, 'busy');
    }
    MailApp.sendEmail({
      to: CONTACT_RECIPIENT,
      replyTo: email,
      subject: 'Portfolio inquiry from ' + name,
      body: 'From: ' + name + ' <' + email + '>\n\n' + message
    });
    cache.put(hourKey, String(count + 1), 3600);
    cache.put(requestKey, '1', 3600);
    return contactResponse(origin, requestId, 'sent');
  } catch (error) {
    console.error('Portfolio inquiry could not be sent.');
    return contactResponse(origin, requestId, 'error');
  } finally {
    lock.releaseLock();
  }
}

function contactResponse(origin, requestId, status) {
  const result = JSON.stringify({ type: 'portfolio-contact', requestId: requestId, status: status });
  return HtmlService.createHtmlOutput(
    '<!doctype html><meta charset="utf-8"><script>window.top.postMessage(' +
    result + ',' + JSON.stringify(origin) + ');</script>'
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
