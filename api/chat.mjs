// Best-effort per-instance burst guard. Use a shared store for strict global quotas.
const requests=new Map();
const copy={uz:{method:'Faqat POST so‘rovi qabul qilinadi.',origin:'Ruxsat berilmagan manba.',rate:'Bir daqiqada 8 tagacha savol yuborish mumkin. Biroz kuting.',invalid:'Savol juda uzun yoki so‘rov formati noto‘g‘ri.',notConfigured:'AI hozircha sozlanmagan. Keyinroq qayta urinib ko‘ring.',unavailable:'AI xizmati hozir mavjud emas. Keyinroq qayta urinib ko‘ring.',empty:'Javob olinmadi. Savolni boshqacha yozib ko‘ring.'},kaa:{method:'Tek POST sorawı qabıl etiledi.',origin:'Ruxsat berilmegen derek.',rate:'Bir minutta 8-ge shekem soraw jiberiw múmkin. Az kútiń.',invalid:'Soraw óte uzın yamasa soraw formatı nadurıs.',notConfigured:'AI házir sazlanbaǵan. Keyinirek qayta urınıp kóriń.',unavailable:'AI xızmeti házir islemedi. Keyinirek qayta urınıp kóriń.',empty:'Juwap alınbadı. Sorawdı basqasha jazıń.'},ru:{method:'Допускаются только POST-запросы.',origin:'Источник не разрешён.',rate:'Можно отправлять до 8 запросов в минуту. Подождите немного.',invalid:'Вопрос слишком длинный или имеет неверный формат.',notConfigured:'AI пока не настроен. Попробуйте позже.',unavailable:'Сервис AI сейчас недоступен. Попробуйте позже.',empty:'Ответ не получен. Попробуйте переформулировать вопрос.'},en:{method:'Only POST requests are accepted.',origin:'Origin is not allowed.',rate:'You can send up to 8 requests per minute. Please wait.',invalid:'The question is too long or the request format is invalid.',notConfigured:'AI is not configured yet. Please try again later.',unavailable:'The AI service is unavailable. Please try again later.',empty:'No answer was returned. Try rephrasing your question.'}};
const languageNames={kaa:'Karakalpak (Latin)',uz:'Uzbek',ru:'Russian',en:'English'};
const grants=[
['El-yurt umidi','https://eyuf.uz/'],['QDU international exchange','https://karsu.uz/en/department/test'],['Chevening Scholarships','https://www.chevening.org/scholarships/'],['Erasmus Mundus Joint Masters','https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters'],['DAAD Scholarships','https://www.daad.de/en/studying-in-germany/scholarships/'],['Stipendium Hungaricum','https://stipendiumhungaricum.hu/apply/'],['Swedish Institute Scholarships for Global Professionals','https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/'],['Fulbright Foreign Student Program','https://foreign.fulbrightonline.org/about/foreign-student-program'],['Türkiye Scholarships','https://www.turkiyeburslari.gov.tr/'],['Chinese Government Scholarship','https://www.campuschina.org/'],['Global Korea Scholarship (GKS)','https://www.gks.go.kr/en/plan/scholarship.do'],['Japanese Government MEXT Scholarship','https://www.uz.emb-japan.go.jp/itpr_uz/programMEXT.html'],['Swiss Government Excellence Scholarships','https://www.sbfi.admin.ch/en/swiss-government-excellence-scholarships-at-a-glance'],['France Excellence Eiffel','https://www.campusfrance.org/en/the-france-excellence-eiffel-scholarship-program'],['Gates Cambridge Scholarship','https://www.gatescambridge.org/apply/'],['Russian Government Scholarship Quota','https://education-in-russia.com/']
];
const baseSystem=`You are Uni grand, a careful scholarship and study-planning assistant for young people in Karakalpakstan. Respond in the user's selected interface language. Use plain text without Markdown markers. Give concise, practical help with scholarship research, CVs, motivation letters and planning. Never invent deadlines, eligibility rules, funding guarantees, statistics, mentors or sources. You have no live browsing; say current application details must be verified at the official source. Do not claim to submit an application or send mentor messages. Never request passwords or identity documents. Uni grand is free and does not award grants or collect application fees. If a relevant official URL is included below, give it exactly. Current dates and eligibility must be checked with the organization. Official program reference list:\n${grants.map(([name,url])=>`- ${name}: ${url}`).join('\n')}`;
function json(res,status,data){return res.status(status).json(data)}
function normalizedOrigin(value){try{return new URL(value).origin}catch{return''}}
function allowedOrigin(req,origin){
  const configured=(process.env.ALLOWED_ORIGINS||'').split(',').map(v=>v.trim()).filter(Boolean);
  const exact=new Set(configured.map(normalizedOrigin));const requestOrigin=normalizedOrigin(origin);
  if(exact.has(requestOrigin))return true;
  if(configured.some(pattern=>pattern.includes('*'))){return configured.some(pattern=>{try{const u=new URL(pattern.replace('*','placeholder'));const actual=new URL(origin);return u.protocol===actual.protocol&&u.hostname.startsWith('placeholder')&&actual.hostname.endsWith(u.hostname.slice('placeholder'.length));}catch{return false}})}
  const deployment=process.env.VERCEL_URL?normalizedOrigin(`https://${process.env.VERCEL_URL}`):'';
  const host=String(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim();
  return requestOrigin===deployment||(host&&requestOrigin===normalizedOrigin(`${req.headers['x-forwarded-proto']||'https'}://${host}`));
}
async function accountId(req){
  const token=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
  const apiKey=process.env.FIREBASE_API_KEY;
  if(!token||!apiKey)return null;
  try{const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(3000)});if(!r.ok)return null;const data=await r.json();const id=data.users?.[0]?.localId;return typeof id==='string'?id:null;}catch{return null;}
}
function checkRate(identifier){
  const now=Date.now();for(const [key,item] of requests)if(item.until<=now)requests.delete(key);
  let item=requests.get(identifier);if(!item)item={count:0,until:now+60000};
  if(item.count>=8)return false;item.count++;requests.set(identifier,item);
  if(requests.size>10000){for(const key of requests.keys()){requests.delete(key);if(requests.size<8000)break;}}
  return true;
}
function normalizedMessages(value){return Array.isArray(value)&&value.length>0&&value.length<=12&&value.every(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string'&&m.content.trim()&&m.content.length<=3000)&&value.at(-1).role==='user'&&JSON.stringify(value).length<=18000;}
function parseGemini(data){const candidate=data.candidates?.[0];if(candidate?.finishReason&&!['STOP','MAX_TOKENS'].includes(candidate.finishReason))return'';return candidate?.content?.parts?.filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('')||'';}

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return json(res,405,{errorCode:'method_not_allowed'});}
  const origin=req.headers.origin;if(origin&&!allowedOrigin(req,origin))return json(res,403,{errorCode:'origin_not_allowed'});
  let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return json(res,400,{errorCode:'invalid_request'});}
  const lang=Object.hasOwn(languageNames,body?.lang)?body.lang:'uz',msg=copy[lang];
  const messages=body?.messages;if(!normalizedMessages(messages))return json(res,400,{errorCode:'invalid_request',error:msg.invalid});
  const user=await accountId(req),ip=String(req.headers['x-real-ip']||req.headers['x-forwarded-for']||'unknown').split(',')[0].trim();
  if(!checkRate(user?`user:${user}`:`ip:${ip}`)){res.setHeader('Retry-After','60');return json(res,429,{errorCode:'rate_limited',error:msg.rate});}
  const geminiKey=process.env.GEMINI_API_KEY;
  const gatewayKey=process.env.AI_GATEWAY_API_KEY||process.env.VERCEL_OIDC_TOKEN;
  const model=process.env.AI_MODEL;
  const useGemini=Boolean(geminiKey);
  if(!useGemini&&!gatewayKey)return json(res,503,{errorCode:'not_configured',error:msg.notConfigured});
  const outputLanguage=languageNames[lang];
  const system=`${baseSystem}\nThe selected interface language is ${outputLanguage}. Answer only in that language. If the selected language is Karakalpak, use Latin script and Karakalpak vocabulary.`;
  try{
    let response,data,text;
    if(useGemini){
      const name=(model||'gemini-3.5-flash-lite').replace(/^google\//,'');
      response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`,{method:'POST',headers:{'x-goog-api-key':geminiKey,'Content-Type':'application/json'},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:messages.map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})),generationConfig:{maxOutputTokens:1200,temperature:.5}}),signal:AbortSignal.timeout(25000)});
      if(!response.ok){console.error('Gemini API request failed',response.status);return json(res,response.status===429?429:503,{errorCode:response.status===429?'rate_limited':'provider_unavailable',error:response.status===429?msg.rate:msg.unavailable});}
      data=await response.json();text=parseGemini(data);
    }else{
      const gatewayModel=model||'google/gemini-3.5-flash-lite';
      response=await fetch('https://ai-gateway.vercel.sh/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${gatewayKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:gatewayModel,temperature:.5,max_tokens:1200,messages:[{role:'system',content:system},...messages]}),signal:AbortSignal.timeout(25000)});
      if(!response.ok){console.error('AI Gateway request failed',response.status);return json(res,response.status===429?429:503,{errorCode:response.status===429?'rate_limited':'provider_unavailable',error:response.status===429?msg.rate:msg.unavailable});}
      data=await response.json();text=data.choices?.[0]?.message?.content;
    }
    if(typeof text!=='string'||!text.trim())return json(res,502,{errorCode:'empty_response',error:msg.empty});
    return json(res,200,{text:text.trim()});
  }catch(error){if(error?.name==='TimeoutError')return json(res,504,{errorCode:'timeout',error:msg.unavailable});console.error('AI request failed');return json(res,503,{errorCode:'provider_unavailable',error:msg.unavailable});}
}
