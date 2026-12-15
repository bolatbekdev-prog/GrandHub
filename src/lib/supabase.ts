export type Role = 'user'|'mentor'|'admin';
export type AuthUser = { id:string; email?:string; user_metadata?:Record<string,unknown> };
export type Session = { access_token:string; refresh_token:string; expires_at:number; user:AuthUser };
export type Profile = { id:string; display_name:string|null; avatar_url:string|null; role:Role; onboarding_completed:boolean; mentor_status:'none'|'pending'|'approved'|'rejected' };
const url=(import.meta.env.VITE_SUPABASE_URL as string|undefined)?.replace(/\/$/,'')||'';
const anon=(import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined)||'';
const SESSION_KEY='uni-grand:auth:v1';
const OAUTH_KEY='uni-grand:oauth:v1';
export const supabaseConfigured=Boolean(url&&anon);

function randomString(length=64){const bytes=crypto.getRandomValues(new Uint8Array(length));return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');}
async function challenge(verifier:string){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function readStored():Session|null{try{const value=JSON.parse(localStorage.getItem(SESSION_KEY)||'null');return value&&typeof value.access_token==='string'&&typeof value.refresh_token==='string'?value:null;}catch{return null;}}
function saveSession(session:Session|null){if(session)localStorage.setItem(SESSION_KEY,JSON.stringify(session));else localStorage.removeItem(SESSION_KEY);}
async function authRequest(path:string,body:unknown){const response=await fetch(`${url}/auth/v1/${path}`,{method:'POST',headers:{apikey:anon,'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(typeof data.msg==='string'?data.msg:typeof data.message==='string'?data.message:'Authentication request failed');return data;}
export async function beginGoogleAuth(){
  if(!supabaseConfigured)throw new Error('Supabase is not configured');
  const verifier=randomString();localStorage.setItem(OAUTH_KEY,JSON.stringify({verifier}));
  const callback=new URL(window.location.href);callback.hash='';callback.search='';
  const auth=new URL(`${url}/auth/v1/authorize`);auth.searchParams.set('provider','google');auth.searchParams.set('redirect_to',callback.toString());auth.searchParams.set('code_challenge',await challenge(verifier));auth.searchParams.set('code_challenge_method','s256');window.location.assign(auth.toString());
}
async function exchangeCallback():Promise<Session|null>{
  const current=new URL(window.location.href),code=current.searchParams.get('code');if(!code)return null;
  const saved=JSON.parse(localStorage.getItem(OAUTH_KEY)||'null') as {verifier?:string}|null;
  if(!saved?.verifier)throw new Error('OAuth verifier missing');
  const data=await authRequest('token?grant_type=pkce',{auth_code:code,code_verifier:saved.verifier});
  const session:Session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600),user:data.user};
  saveSession(session);localStorage.removeItem(OAUTH_KEY);current.search='';window.history.replaceState({},'',current.toString());return session;
}
export async function getSession():Promise<Session|null>{
  const callback=await exchangeCallback();if(callback)return callback;
  const session=readStored();if(!session)return null;
  if(session.expires_at>Date.now()/1000+60)return session;
  try{const data=await authRequest('token?grant_type=refresh_token',{refresh_token:session.refresh_token});const next:Session={access_token:data.access_token,refresh_token:data.refresh_token,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600),user:data.user};saveSession(next);return next;}catch{saveSession(null);return null;}
}
export async function signOut(){const session=readStored();if(session)await fetch(`${url}/auth/v1/logout`,{method:'POST',headers:{apikey:anon,Authorization:`Bearer ${session.access_token}`}}).catch(()=>undefined);saveSession(null);}
export async function rest<T=unknown>(path:string,options:{method?:string;body?:unknown;token?:string;prefer?:string}={}):Promise<T>{
  if(!supabaseConfigured)throw new Error('Supabase is not configured');
  const headers:Record<string,string>={apikey:anon,Authorization:`Bearer ${options.token||anon}`,Accept:'application/json'};
  if(options.body!==undefined)headers['Content-Type']='application/json';if(options.prefer)headers.Prefer=options.prefer;
  const response=await fetch(`${url}/rest/v1/${path}`,{method:options.method||'GET',headers,body:options.body===undefined?undefined:JSON.stringify(options.body)});
  if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(typeof error.message==='string'?error.message:`Supabase request failed (${response.status})`);}
  if(response.status===204)return undefined as T;const raw=await response.text();return (raw?JSON.parse(raw):undefined) as T;
}
export async function fetchProfile(token:string):Promise<Profile|null>{const rows=await rest<Profile[]>(`profiles?select=id,display_name,avatar_url,role,onboarding_completed,mentor_status&limit=1`,{token});return rows[0]||null;}
export async function updateProfile(token:string,values:Partial<Pick<Profile,'display_name'|'avatar_url'|'onboarding_completed'>>){return rest('profiles?id=eq.'+encodeURIComponent(readStored()?.user.id||''),{method:'PATCH',body:values,token,prefer:'return=minimal'});}
export async function createMentorApplication(token:string,input:{full_name:string;field:string;experience:string;languages:string[];bio:string;contact:string|null}){return rest('rpc/submit_mentor_application',{method:'POST',body:{p_full_name:input.full_name,p_field:input.field,p_experience:input.experience,p_languages:input.languages,p_bio:input.bio,p_contact:input.contact},token,prefer:'return=minimal'});}
export async function syncLocalData(token:string){
  const user=readStored()?.user.id;if(!user)return;
  const saved=JSON.parse(localStorage.getItem('grandhub:saved')||'[]') as string[];
  const done=JSON.parse(localStorage.getItem('grandhub:tasks')||'[]') as string[];
  const localAnswers=JSON.parse(localStorage.getItem('uni-grand:eligibility:v1')||'{}') as Record<string,unknown>;
  const remoteSaved=await rest<{grant_id:string}[]>('saved_grants?select=grant_id',{token});
  const remoteTasks=await rest<{task_id:string;completed:boolean}[]>('checklist?select=task_id,completed',{token});
  const mergedSaved=[...new Set([...remoteSaved.map(x=>x.grant_id),...saved])];
  const taskMap=new Map(remoteTasks.map(x=>[x.task_id,x.completed]));done.forEach(id=>taskMap.set(id,true));
  if(mergedSaved.length)await rest('saved_grants?on_conflict=user_id,grant_id',{method:'POST',body:mergedSaved.map(grant_id=>({user_id:user,grant_id})),token,prefer:'resolution=merge-duplicates,return=minimal'});
  const mergedTasks=[...taskMap].map(([task_id,completed])=>({user_id:user,task_id,completed}));
  if(mergedTasks.length)await rest('checklist?on_conflict=user_id,task_id',{method:'POST',body:mergedTasks,token,prefer:'resolution=merge-duplicates,return=minimal'});
  const answers=await rest<{answers:Record<string,unknown>}[]>('eligibility_answers?select=answers&limit=1',{token});
  const mergedAnswers={...(answers[0]?.answers||{}),...localAnswers};
  if(Object.keys(mergedAnswers).length)await rest('eligibility_answers?on_conflict=user_id',{method:'POST',body:{user_id:user,answers:mergedAnswers},token,prefer:'resolution=merge-duplicates,return=minimal'});
  localStorage.setItem('grandhub:saved',JSON.stringify(mergedSaved));localStorage.setItem('grandhub:tasks',JSON.stringify([...taskMap].filter(([,v])=>v).map(([k])=>k)));
  localStorage.setItem('uni-grand:eligibility:v1',JSON.stringify(mergedAnswers));
}
export async function saveEligibility(token:string,answers:Record<string,unknown>){const user=readStored()?.user.id;if(!user)return;await rest('eligibility_answers?on_conflict=user_id',{method:'POST',body:{user_id:user,answers},token,prefer:'resolution=merge-duplicates,return=minimal'});}
