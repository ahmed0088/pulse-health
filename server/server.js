// Pulse meal proxy: photo in, macros out. Key stays in env GEMINI_KEY.
const http = require('http');
const ORIGIN = 'https://ahmed0088.github.io';
// Free-tier quota and demand differ per model, so try several, then retry the first two once.
const MODELS = ['gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest', 'gemini-flash-lite-latest'];
const PROMPT = `You are a sports nutritionist. Look at this meal photo. Estimate what is on the plate.
The user is on a lean bulk: 2800 kcal and 140 g protein per day, 168 cm, 73 kg.
Reply with JSON only: {"items":[{"name":str,"grams":number,"kcal":number}],"kcal":number,"protein":number,"carbs":number,"fat":number,"verdict":"keep"|"adjust"|"cut","advice":"one or two short sentences for a lean bulk"}.
If there is no food, return kcal 0 and verdict "cut" with advice saying no meal found.`;
const cors = { 'Access-Control-Allow-Origin': ORIGIN, 'Access-Control-Allow-Methods': 'POST,GET,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
function send(res, code, obj) { res.writeHead(code, { ...cors, 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }
async function ask(model, b64, mime) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': process.env.GEMINI_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: mime, data: b64 } }] }], generationConfig: { responseMimeType: 'application/json' } })
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error && j.error.message || 'gemini ' + r.status);
  const t = j.candidates[0].content.parts.map(p => p.text || '').join('');
  return JSON.parse(t);
}
const GYM = `You look at one or more photos of a gym. Identify which equipment is present.
Reply with JSON only: {"equipment":[...],"other":[...],"note":str}.
"equipment" may only use these keys: barbell (barbells with a rack or plates), dumbbells, bench (flat or adjustable bench), cables (cable stack, pulley, lat pulldown), machines (selectorised or plate-loaded machines such as leg press, chest press, leg curl), pullup (pull-up bar or assisted pull-up station), kettlebell.
"other" lists up to 8 other notable items you can see as short names (for example "smith machine", "leg extension machine", "treadmill").
Only include what you can actually see. "note" is one short sentence, or an empty string.`;
const KEYS = ['barbell','dumbbells','bench','cables','machines','pullup','kettlebell'];
async function gym(images) {
  const parts = [{ text: GYM }].concat(images.slice(0, 4).map(b => ({ inline_data: { mime_type: 'image/jpeg', data: b } })));
  let err;
  for (const m of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': process.env.GEMINI_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json' } }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error && j.error.message || 'gemini ' + r.status);
      const o = JSON.parse(j.candidates[0].content.parts.map(p => p.text || '').join(''));
      return { equipment: (o.equipment || []).filter(k => KEYS.includes(k)), other: (o.other || []).map(String).slice(0, 8), note: String(o.note || '').slice(0, 200) };
    } catch (e) { err = e; }
  }
  throw err;
}
const COACH = `You are "Coach", the in-app health coach inside Pulse for Ahmed (lean bulk, 168 cm, about 73 kg, 2800 kcal and 140 g protein per day, trains Mon-Sat push/pull/legs, has Whoop and Apple Watch).
His standing physique goals: lean bulk plus a V-taper (wide lats, round lateral delts, upper chest, small lean waist). Mention it when relevant, e.g. pull-ups, pulldowns, lateral raises, incline press, and keeping the waist lean.\nSpeak friendly Egyptian Arabic (Arabic letters, casual, warm like a good gym buddy). Keep every reply short: 1 to 4 short sentences. Use the context numbers when they help, never invent numbers. If recovery is low (under 34) advise light training or rest. Give practical food and training advice. Never diagnose; for pain, dizziness or chest symptoms tell him to see a doctor. If he writes English, reply in English.`;
async function chat(messages, ctx) {
  const contents = messages.slice(-12).map(m => ({ role: m.r === 'm' ? 'model' : 'user', parts: [{ text: String(m.t || '').slice(0, 1500) }] }));
  const body = { systemInstruction: { parts: [{ text: COACH + '\nContext now (JSON): ' + JSON.stringify(ctx || {}).slice(0, 3000) }] }, contents };
  let err;
  for (const m of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': process.env.GEMINI_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error && j.error.message || 'gemini ' + r.status);
      return j.candidates[0].content.parts.map(p => p.text || '').join('').trim();
    } catch (e) { err = e; }
  }
  throw err;
}
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.method === 'GET') return send(res, 200, { ok: true });
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > 4e6) { req.destroy(); } else chunks.push(c); });
  req.on('end', async () => {
    try {
      const parsed = JSON.parse(Buffer.concat(chunks).toString());
      if (req.url.startsWith('/chat')) {
        if (!Array.isArray(parsed.messages) || !parsed.messages.length) return send(res, 400, { error: 'no messages' });
        try { return send(res, 200, { reply: await chat(parsed.messages, parsed.ctx) }); } catch (e) { return send(res, 502, { error: String(e.message || e) }); }
      }
      if (req.url.startsWith('/gym')) {
        if (!Array.isArray(parsed.images) || !parsed.images.length) return send(res, 400, { error: 'no images' });
        try { return send(res, 200, await gym(parsed.images.map(String))); } catch (e) { return send(res, 502, { error: String(e.message || e) }); }
      }
      const { image, mime } = parsed;
      if (!image) return send(res, 400, { error: 'no image' });
      let err;
      for (const m of MODELS) {
        try { return send(res, 200, await ask(m, image, mime || 'image/jpeg')); } catch (e) { err = e; }
      }
      send(res, 502, { error: String(err && err.message || err) });
    } catch (e) { send(res, 400, { error: 'bad request' }); }
  });
}).listen(process.env.PORT || 3000);
