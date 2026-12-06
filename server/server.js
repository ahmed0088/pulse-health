// Pulse meal proxy: photo in, macros out. Key stays in env GEMINI_KEY.
const http = require('http');
const ORIGIN = 'https://ahmed0088.github.io';
const MODELS = ['gemini-3-flash-preview', 'gemini-flash-latest'];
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
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.method === 'GET') return send(res, 200, { ok: true });
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  let size = 0; const chunks = [];
  req.on('data', c => { size += c.length; if (size > 4e6) { req.destroy(); } else chunks.push(c); });
  req.on('end', async () => {
    try {
      const { image, mime } = JSON.parse(Buffer.concat(chunks).toString());
      if (!image) return send(res, 400, { error: 'no image' });
      let err;
      for (const m of MODELS) {
        try { return send(res, 200, await ask(m, image, mime || 'image/jpeg')); } catch (e) { err = e; }
      }
      send(res, 502, { error: String(err && err.message || err) });
    } catch (e) { send(res, 400, { error: 'bad request' }); }
  });
}).listen(process.env.PORT || 3000);
