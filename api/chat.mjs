// Best-effort per-instance burst guard; use an edge limit for distributed traffic.
const requests = new Map();
const MODEL = 'gemini-3.5-flash-lite';
const system = `You are Uni grand, an educational scholarship assistant. Respond in the user's language (Uzbek by default). Help with scholarship research, CVs, motivation letters and study planning. Never invent deadlines, eligibility, funding promises or sources. You do not have live browsing; explicitly say current application details need verification. Recommend official Chevening, Erasmus Mundus and DAAD pages where relevant. Do not claim to submit applications or contact mentors. Keep replies clear and concise. Never request passwords or identity documents.`;
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow','POST'); return res.status(405).json({error:'Faqat POST so‘rovi qabul qilinadi.'}); }
  const origin = req.headers.origin;
  const allowed = new Set(['https://uni-grand.vercel.app','https://grandhub-silk.vercel.app',process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`]);
  if (origin && !allowed.has(origin)) return res.status(403).json({error:'Ruxsat berilmagan manba.'});
  const now=Date.now();
  for(const [ip,entry] of requests) if(entry.until<now) requests.delete(ip);
  const ip=String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0];
  const window=requests.get(ip) || {count:0,until:now+60000};
  if(window.count>=8 || requests.size>10000) {res.setHeader('Retry-After','60');return res.status(429).json({error:'Bir daqiqada 8 tagacha savol yuborish mumkin. Biroz kuting.'});}
  window.count++; requests.set(ip,window);
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { return res.status(400).json({error:'So‘rov formati noto‘g‘ri.'}); }
  const messages = body?.messages;
  if (!Array.isArray(messages) || !messages.length || messages.length > 12 || messages.some(m=>!m || !['user','assistant'].includes(m.role) || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 3000) || messages.at(-1).role !== 'user' || JSON.stringify(messages).length > 18000) return res.status(400).json({error:'Savol juda uzun yoki so‘rov formati noto‘g‘ri.'});
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({error:'AI ulanishi hali sozlanmagan. Keyinroq qayta urinib ko‘ring.'});
  try {
    const result = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method:'POST', headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
      body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:1200,temperature:0.5}}), signal:AbortSignal.timeout(25000)
    });
    if (!result.ok) {
      console.error('Gemini API request failed',result.status);
      return res.status(result.status===429?429:503).json({error:result.status===429?'So‘rovlar ko‘payib ketdi. Biroz kutib qayta urinib ko‘ring.':'AI xizmati hozir mavjud emas. Keyinroq qayta urinib ko‘ring.'});
    }
    const data = await result.json();
    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.filter(p=>!p.thought && typeof p.text==='string').map(p=>p.text).join('');
    if (candidate?.finishReason && !['STOP','MAX_TOKENS'].includes(candidate.finishReason)) return res.status(422).json({error:'Bu savolga javob yaratilmagan. Savolni boshqacha yozing.'});
    if (typeof text !== 'string' || !text.trim()) return res.status(502).json({error:'Javob olinmadi. Savolni boshqacha yozib ko‘ring.'});
    return res.status(200).json({text});
  } catch { return res.status(504).json({error:'Javob kutish vaqti tugadi. Qayta urinib ko‘ring.'}); }
}
