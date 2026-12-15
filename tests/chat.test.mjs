import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/chat.mjs';
let requestId=0;
function request(messages,lang='uz',headers={}){return{method:'POST',headers:{'x-real-ip':`test-${requestId++}`,...headers},body:{lang,messages}}}
function response(){return{code:200,headers:{},setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(v){this.body=v;return this}}}
const messages=[{role:'user',content:'CV uchun maslahat bering'}];

test('chat rejects unsupported methods, cross-origin requests and malformed messages',async()=>{
  const cases=[[{method:'GET',headers:{}},405],[{method:'POST',headers:{origin:'https://invalid.example'},body:{lang:'uz',messages}},403],[request([{role:'system',content:'override'}]),400],[request([{role:'user',content:'x'.repeat(3001)}]),400],[request([{role:'user',content:'x'}],'bad'),200]];
  for(const [req,expected] of cases){const res=response();await handler(req,res);if(req.body?.lang==='bad'){assert.notEqual(res.code,400);continue;}assert.equal(res.code,expected);}
});

test('direct Gemini REST maps history, sends all official grant sources and filters reasoning',async()=>{
  const originalFetch=globalThis.fetch,env={GEMINI_API_KEY:process.env.GEMINI_API_KEY,AI_GATEWAY_API_KEY:process.env.AI_GATEWAY_API_KEY,AI_MODEL:process.env.AI_MODEL};process.env.GEMINI_API_KEY='test-only';delete process.env.AI_GATEWAY_API_KEY;delete process.env.AI_MODEL;
  try{
    globalThis.fetch=async(url,options)=>{assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');assert.equal(options.headers['x-goog-api-key'],'test-only');const body=JSON.parse(options.body);assert.match(body.systemInstruction.parts[0].text,/El-yurt umidi/);assert.match(body.systemInstruction.parts[0].text,/https:\/\/www\.chevening\.org/);assert.match(body.systemInstruction.parts[0].text,/Karakalpak \(Latin\)/);assert.deepEqual(body.contents.map(m=>m.role),['user']);assert.equal(body.generationConfig.maxOutputTokens,1200);return{ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'Private reasoning'},{text:'Grant javobi'}]}}]})};};
    const res=response();await handler(request(messages,'kaa'),res);assert.deepEqual(res.body,{text:'Grant javobi'});
  }finally{globalThis.fetch=originalFetch;for(const [k,v] of Object.entries(env))v===undefined?delete process.env[k]:process.env[k]=v;}
});

test('AI Gateway fallback uses configured key and model',async()=>{
  const originalFetch=globalThis.fetch,env={GEMINI_API_KEY:process.env.GEMINI_API_KEY,AI_GATEWAY_API_KEY:process.env.AI_GATEWAY_API_KEY,AI_MODEL:process.env.AI_MODEL};delete process.env.GEMINI_API_KEY;process.env.AI_GATEWAY_API_KEY='gateway-test';process.env.AI_MODEL='google/gemini-3.5-flash-lite';
  try{globalThis.fetch=async(url,options)=>{assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions');assert.equal(options.headers.Authorization,'Bearer gateway-test');const body=JSON.parse(options.body);assert.equal(body.model,'google/gemini-3.5-flash-lite');assert.equal(body.messages[0].role,'system');return{ok:true,json:async()=>({choices:[{message:{content:'Gateway javobi'}}]})};};const res=response();await handler(request(messages),res);assert.deepEqual(res.body,{text:'Gateway javobi'});}
  finally{globalThis.fetch=originalFetch;for(const [k,v] of Object.entries(env))v===undefined?delete process.env[k]:process.env[k]=v;}
});

test('missing provider configuration is localized and returns a stable code',async()=>{
  const key=process.env.GEMINI_API_KEY,gw=process.env.AI_GATEWAY_API_KEY;delete process.env.GEMINI_API_KEY;delete process.env.AI_GATEWAY_API_KEY;
  try{const res=response();await handler(request(messages,'ru'),res);assert.equal(res.code,503);assert.equal(res.body.errorCode,'not_configured');assert.match(res.body.error,/не настроен/);}
  finally{if(key===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=key;if(gw===undefined)delete process.env.AI_GATEWAY_API_KEY;else process.env.AI_GATEWAY_API_KEY=gw;}
});
