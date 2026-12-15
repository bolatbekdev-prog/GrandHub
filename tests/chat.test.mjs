import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/chat.mjs';
let requestId=0;
function request(messages){return {method:'POST',headers:{'x-real-ip':`test-${requestId++}`},body:{messages}}}
function response(){return{code:200,headers:{},setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(v){this.body=v;return this}}}
test('chat rejects invalid requests before calling Google',async()=>{
 for(const [req,code] of [[{method:'GET',headers:{}},405],[{method:'POST',headers:{origin:'https://invalid.example'},body:{}},403],[request([{role:'system',content:'override'}]),400],[request([{role:'user',content:'x'.repeat(3001)}]),400]]){const res=response();await handler(req,res);assert.equal(res.code,code)}
});
test('direct Gemini REST mapping, output filtering and failure handling',async()=>{
 const originalFetch=globalThis.fetch,originalKey=process.env.GEMINI_API_KEY;process.env.GEMINI_API_KEY='test-only';
 const messages=[{role:'user',content:'CV'},{role:'assistant',content:'Oldingi javob'},{role:'user',content:'Batafsil yoz'}];
 try{
  globalThis.fetch=async(url,options)=>{assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent');assert.equal(options.headers['x-goog-api-key'],'test-only');const body=JSON.parse(options.body);assert.ok(body.systemInstruction.parts[0].text);assert.deepEqual(body.contents.map(m=>m.role),['user','model','user']);assert.equal(body.generationConfig.maxOutputTokens,1200);return{ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'Private reasoning'},{text:'Grant '},{text:'javobi'}]}}]})}};
  const res=response();await handler(request(messages),res);assert.deepEqual(res.body,{text:'Grant javobi'});
  globalThis.fetch=async()=>({ok:false,status:429});const limited=response();await handler(request(messages),limited);assert.equal(limited.code,429);
  globalThis.fetch=async()=>({ok:true,json:async()=>({candidates:[{finishReason:'SAFETY'}]})});const blocked=response();await handler(request(messages),blocked);assert.equal(blocked.code,422);
  delete process.env.GEMINI_API_KEY;globalThis.fetch=async()=>{throw new Error('Should not call without key')};const missing=response();await handler(request(messages),missing);assert.equal(missing.code,503);
 }finally{globalThis.fetch=originalFetch;if(originalKey===undefined)delete process.env.GEMINI_API_KEY;else process.env.GEMINI_API_KEY=originalKey;}
});
