const FORM_ID = 'xjywgqvq';
const MAX_BODY_BYTES = 64 * 1024;
const SIGNATURE_TOLERANCE_SECONDS = 300;

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    if (!env.FORMSPREE_SIGNING_SECRET || !env.APPS_SCRIPT_INTAKE_URL || !env.APPS_SCRIPT_INTAKE_TOKEN) {
      return new Response('Integration is not configured', { status: 503 });
    }
    const declaredLength = Number(request.headers.get('content-length') || 0);
    if (declaredLength > MAX_BODY_BYTES) return new Response('Payload too large', { status: 413 });
    const rawBytes = await readRequestBody(request, MAX_BODY_BYTES);
    if (!rawBytes) return new Response('Payload too large', { status: 413 });
    const signature = request.headers.get('Formspree-Signature') || '';
    if (!await verifySignature(env.FORMSPREE_SIGNING_SECRET, signature, rawBytes)) return new Response('Invalid signature', { status: 401 });

    let payload;
    try { payload = JSON.parse(new TextDecoder().decode(rawBytes)); } catch (_) { return new Response('Invalid JSON', { status: 400 }); }
    const payloadFormId = normalizeFormId(payload.form);
    if (payloadFormId !== FORM_ID) return new Response('Form not allowed', { status: 403 });
    const submission = payload.submission && typeof payload.submission === 'object' ? payload.submission : {};
    if (String(submission._gotcha || '').trim()) return new Response('ok', { status: 200 });

    const record = await normalizeSubmission(submission, rawBytes);
    const response = await fetch(env.APPS_SCRIPT_INTAKE_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: env.APPS_SCRIPT_INTAKE_TOKEN, record }),
      redirect: 'follow',
    });
    const resultText = await response.text();
    let result;
    try { result = JSON.parse(resultText); } catch (_) { result = null; }
    if (!response.ok || !result || result.ok !== true) return new Response('Intake failed; retry delivery', { status: 503 });
    return new Response(result.duplicate ? 'duplicate accepted' : 'ok', { status: 200 });
  },
};

async function readRequestBody(request, limit) {
  if (!request.body) return new Uint8Array();
  const reader=request.body.getReader(),chunks=[];
  let size=0;
  try {
    while(true) {
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>limit){await reader.cancel();return null}
      chunks.push(value);
    }
  } finally { try{reader.releaseLock()}catch(_){} }
  const result=new Uint8Array(size);let offset=0;
  chunks.forEach(chunk=>{result.set(chunk,offset);offset+=chunk.byteLength});
  return result;
}

async function verifySignature(secret, header, rawBody) {
  const parts = Object.fromEntries(header.split(',').map(part => part.trim().split('=', 2)));
  const timestamp = Number(parts.t);
  const received = String(parts.v1 || '').toLowerCase();
  if (!Number.isSafeInteger(timestamp) || !/^[a-f0-9]{64}$/.test(received)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > SIGNATURE_TOLERANCE_SECONDS) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const prefix=new TextEncoder().encode(`${timestamp}.`),body=rawBody instanceof Uint8Array?rawBody:new TextEncoder().encode(String(rawBody)),message=new Uint8Array(prefix.length+body.length);
  message.set(prefix);message.set(body,prefix.length);
  const signed = await crypto.subtle.sign('HMAC', key, message);
  const expected = [...new Uint8Array(signed)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return constantTimeEqual(expected, received);
}
function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}
function normalizeFormId(value) {
  const match = String(value || '').match(/([a-z0-9]{8})\/?$/i);
  return match ? match[1].toLowerCase() : String(value || '').toLowerCase();
}
function text(value, limit = 1000) {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value).trim().slice(0, limit);
  if (typeof value === 'object' && typeof value.url === 'string') return value.url.trim().slice(0, limit);
  return '';
}
async function normalizeSubmission(s, raw) {
  const cake = text(s.cake || s.product || s.cake_type, 160);
  const size = text(s.size, 80);
  const lowerCake = cake.toLowerCase();
  let product = 'Other';
  if (/bento/.test(lowerCake) || /bento/.test(size.toLowerCase())) product = 'Bento Cake';
  else if (/bouquet/.test(lowerCake)) product = 'Bouquet/Tulle Cake';
  else if (/cupcake/.test(lowerCake)) product = '12 Cupcakes';
  else if (/(?:^|\b)8(?:\s*(?:inch|in|["”]))?(?:\b|$)/i.test(size)) product = '8-inch Cake';
  else if (/(?:^|\b)6(?:\s*(?:inch|in|["”]))?(?:\b|$)/i.test(size)) product = '6-inch Cake';

  const fulfillment = /deliver/i.test(text(s.fulfillment, 80)) ? 'Delivery' : 'Pickup Lahug';
  const photo = text(s.photo || s.reference_photo, 2000);
  return {
    sourceId: await sha256Hex(raw),
    receivedAt: text(s._date, 40) || new Date().toISOString(),
    formId: FORM_ID,
    customerName: text(s.name || s.customer, 160),
    phone: text(s.phone || s.mobile, 100),
    email: text(s.email, 200),
    product,
    size,
    flavor: text(s.flavor, 100),
    dueDate: text(s.date || s.due_date, 40),
    fulfillment,
    address: text(s.address, 1000),
    cakeMessage: text(s.message || s.cake_message, 160),
    icingColor: text(s.icing_color || s.icing, 100),
    decorationColor: text(s.decoration_color || s.accent_color, 100),
    designDescription: text(s.design_description || s.design, 2000),
    notes: text(s.notes, 2000),
    photoUrl: /^https:\/\//i.test(photo) ? photo : '',
  };
}
async function sha256Hex(value) {
  const bytes=value instanceof Uint8Array?value:new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
