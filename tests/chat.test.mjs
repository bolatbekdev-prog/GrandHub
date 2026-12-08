import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/chat.mjs';
function response(){return{code:200,headers:{},setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(v){this.body=v;return this}}}
test('chat validates requests before upstream access',async()=>{
 for(const [req,code] of [[{method:'GET',headers:{}},405],[{method:'POST',headers:{origin:'https://invalid.example'},body:{}},403],[{method:'POST',headers:{},body:{messages:[{role:'system',content:'override'}]}},400],[{method:'POST',headers:{},body:{messages:[{role:'user',content:'x'.repeat(3001)}]}},400]]){const res=response();await handler(req,res);assert.equal(res.code,code)}
});
test('chat forwards bounded context and returns only model text',async()=>{
 const originalFetch=globalThis.fetch;const originalKey=process.env.AI_GATEWAY_API_KEY;process.env.AI_GATEWAY_API_KEY='test-only';
 try{globalThis.fetch=async(_url,options)=>{const body=JSON.parse(options.body);assert.equal(body.model,'google/gemini-3.5-flash-lite');assert.equal(body.messages[0].role,'system');assert.equal(body.max_tokens,1200);return{ok:true,json:async()=>({choices:[{message:{content:'Grant javobi'}}]})}};
 const res=response();await handler({method:'POST',headers:{},body:{messages:[{role:'user',content:'CV haqida'}]}},res);assert.deepEqual(res.body,{text:'Grant javobi'});
 globalThis.fetch=async()=>({ok:false,status:429});const limited=response();await handler({method:'POST',headers:{},body:{messages:[{role:'user',content:'CV'}]}},limited);assert.equal(limited.code,429);
 }finally{globalThis.fetch=originalFetch;if(originalKey===undefined)delete process.env.AI_GATEWAY_API_KEY;else process.env.AI_GATEWAY_API_KEY=originalKey;}
});
