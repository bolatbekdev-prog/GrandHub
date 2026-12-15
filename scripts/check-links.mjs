import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/data/grants.ts',import.meta.url),'utf8');
const urls=[...source.matchAll(/url:'(https:\/\/[^']+)'/g)].map(m=>m[1]);
if(urls.length!==16){console.error(`Expected 16 official grant links, found ${urls.length}.`);process.exitCode=1;}
const unique=[...new Set(urls)];
const results=await Promise.all(unique.map(async url=>{
  try{
    let response=await fetch(url,{method:'HEAD',redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'user-agent':'UniGrandLinkCheck/1.0'}});
    if([403,405,501].includes(response.status))response=await fetch(url,{method:'GET',redirect:'follow',signal:AbortSignal.timeout(15000),headers:{'user-agent':'UniGrandLinkCheck/1.0','range':'bytes=0-0'}});
    return {url,status:response.status,ok:response.status===200};
  }catch(error){return {url,status:error.name==='TimeoutError'?'timeout':'network error',ok:false};}
}));
for(const r of results)console.log(`${r.ok?'OK':'FAIL'} ${r.status} ${r.url}`);
const failures=results.filter(v=>!v.ok);
console.log(`\n${results.length-failures.length}/${results.length} grant links returned HTTP 200.`);
if(failures.length)process.exitCode=1;
