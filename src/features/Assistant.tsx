import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Modal } from './Modal';
type Message={id:string;role:'user'|'assistant';text:string};
function MessageText({text}:{text:string}){return <>{text.split(/(\*\*[^*]+\*\*)/g).map((part,index)=>part.startsWith('**')&&part.endsWith('**')?<strong key={index}>{part.slice(2,-2)}</strong>:part)}</>;}
const welcome:Message={id:'welcome',role:'assistant',text:'Salom! Grant tanlash, CV yoki motivatsion xat bo‘yicha qanday yordam bera olaman?'};
export function Assistant(){
 const [open,setOpen]=useState(false),[messages,setMessages]=useState<Message[]>([welcome]),[input,setInput]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const bottom=useRef<HTMLDivElement>(null), pending=useRef(false);
 useEffect(()=>{if(open)bottom.current?.scrollIntoView({block:'nearest'});},[messages,open,busy]);
 async function send(text:string){
  const value=text.trim();if(!value||pending.current)return;
  pending.current=true;setBusy(true);setError('');
  const history=[...messages.filter(m=>m.id!=='welcome').slice(-10),{id:crypto.randomUUID(),role:'user' as const,text:value}];
  setMessages([welcome,...history]);setInput('');
  try {
   const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:history.map(m=>({role:m.role,content:m.text}))}),signal:AbortSignal.timeout(30000)});
   const data=await response.json();
   if(!response.ok||typeof data.text!=='string')throw new Error(data.error||'Javob olinmadi. Qayta urinib ko‘ring.');
   setMessages(m=>[...m,{id:crypto.randomUUID(),role:'assistant',text:data.text}]);
  }catch(e){setError(e instanceof Error&&e.name!=='TimeoutError'?e.message:'Ulanish vaqti tugadi. Qayta urinib ko‘ring.');setInput(value);setMessages([welcome,...history.slice(0,-1)]);}
  finally{pending.current=false;setBusy(false);}
 }
 function submit(e:FormEvent){e.preventDefault();void send(input);}
 return <><button className="assistant-launcher" onClick={()=>setOpen(true)} aria-label="Uni grand AI yordamchisini ochish"><span>✦</span> AI yordamchi <small>Gemini</small></button>{open&&<Modal title="Uni grand AI" onClose={()=>setOpen(false)}><div className="mode-note">Gemini bilan · Javoblar xato bo‘lishi mumkin. Muddatlarni rasmiy manbada tekshiring. Xabarlar Google’ga yuboriladi va bepul xizmatni yaxshilash uchun ishlatilishi mumkin. Maxfiy ma’lumot kiritmang.</div><div className="chat-messages" role="log" aria-label="Yordamchi suhbati" aria-live="polite" aria-busy={busy}>{messages.map(m=><div key={m.id} className={`chat-message ${m.role}`}><small>{m.role==='user'?'Siz':'Uni grand · Gemini'}</small><p><MessageText text={m.text}/></p></div>)}{busy&&<p className="thinking" role="status">Javob tayyorlanmoqda<span>•••</span></p>}<div ref={bottom}/></div>{error&&<p role="alert" className="form-error">{error}</p>}<div className="chat-suggestions">{['Chevening','Erasmus','CV','Motivatsion xat'].map(t=><button key={t} disabled={busy} onClick={()=>void send(t)}>{t}</button>)}</div><form className="chat-input" onSubmit={submit}><label className="sr-only" htmlFor="assistant-question">Savolingiz</label><input id="assistant-question" maxLength={1000} value={input} disabled={busy} onChange={e=>setInput(e.target.value)} placeholder="Savolingizni yozing..."/><button className="primary" disabled={busy||!input.trim()}>Yuborish</button></form><button className="text-button clear-chat" disabled={busy} onClick={()=>{setMessages([welcome]);setError('');}}>Suhbatni tozalash</button></Modal>}</>;
}
