import { getApp, initializeApp, type FirebaseOptions } from 'firebase/app';
import { GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, initializeFirestore, query, serverTimestamp, setDoc, where, writeBatch, type DocumentData } from 'firebase/firestore';

export type Role = 'user'|'mentor'|'admin';
export type AuthUser = { id:string; email?:string; user_metadata?:Record<string,unknown> };
export type Session = { access_token:string; refresh_token:string; expires_at:number; user:AuthUser };
export type Profile = { id:string; display_name:string|null; avatar_url:string|null; role:Role; onboarding_completed:boolean; mentor_status:'none'|'pending'|'approved'|'rejected' };
export type MentorApplication = { id:string; user_id:string; full_name:string; field:string; experience:string; languages:string[]; bio:string; contact:string|null; status:'pending'|'approved'|'rejected'; created_at:string };

const config={
  apiKey:import.meta.env.VITE_FIREBASE_API_KEY as string|undefined,
  authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string|undefined,
  projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID as string|undefined,
  storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string|undefined,
  messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string|undefined,
  appId:import.meta.env.VITE_FIREBASE_APP_ID as string|undefined,
};
const databaseId=(import.meta.env.VITE_FIREBASE_DATABASE_ID as string|undefined)||'';
export const firebaseConfigured=Object.values(config).every(Boolean)&&Boolean(databaseId);
let app:ReturnType<typeof getApp>|null=null;
if(firebaseConfigured){try{app=getApp();}catch{app=initializeApp(config as FirebaseOptions);}}
export const auth=app?getAuth(app):null;
export const db=app?initializeFirestore(app,{},databaseId):null;

function assertReady(){if(!auth||!db)throw new Error('Firebase is not configured');return {auth,db};}
async function toSession(user:User):Promise<Session>{return {access_token:await user.getIdToken(),refresh_token:user.refreshToken,expires_at:Math.floor(Date.now()/1000)+3600,user:{id:user.uid,email:user.email||undefined,user_metadata:{full_name:user.displayName||'',avatar_url:user.photoURL||''}}};}
function byCreatedAt(a:DocumentData,b:DocumentData){return String(b.created_at||'').localeCompare(String(a.created_at||''));}

export async function beginGoogleAuth():Promise<Session>{const {auth}=assertReady();const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});const result=await signInWithPopup(auth,provider);return toSession(result.user);}
export async function getSession():Promise<Session|null>{const {auth}=assertReady();return new Promise((resolve,reject)=>{let unsubscribe=()=>{};unsubscribe=onAuthStateChanged(auth,user=>{unsubscribe();if(user)void toSession(user).then(resolve,reject);else resolve(null);},error=>{unsubscribe();reject(error);});});}
export async function signOut(){const {auth}=assertReady();await firebaseSignOut(auth);}

export async function fetchProfile(uid:string):Promise<Profile|null>{const {db}=assertReady();const [snap,adminSnap,applicationSnap]=await Promise.all([getDoc(doc(db,'profiles',uid)),getDoc(doc(db,'admins',uid)),getDoc(doc(db,'mentor_applications',uid))]);const user=auth?.currentUser;if(!snap.exists()||!user)return null;const data=snap.data();const application=applicationSnap.exists()?applicationSnap.data():null;const role:Role=adminSnap.exists()?'admin':application?.status==='approved'?'mentor':'user';return {id:uid,display_name:typeof data.display_name==='string'?data.display_name:user.displayName,avatar_url:typeof data.avatar_url==='string'?data.avatar_url:user.photoURL,role,onboarding_completed:data.onboarding_completed===true,mentor_status:application?.status==='pending'||application?.status==='approved'||application?.status==='rejected'?application.status:'none'};}
export async function ensureProfile(user:AuthUser){const {db}=assertReady();const ref=doc(db,'profiles',user.id);const snap=await getDoc(ref);if(!snap.exists())await setDoc(ref,{display_name:user.user_metadata?.full_name||user.email||null,avatar_url:user.user_metadata?.avatar_url||null,onboarding_completed:false,created_at:serverTimestamp()});}
export async function updateProfile(uid:string,values:Partial<Pick<Profile,'display_name'|'avatar_url'|'onboarding_completed'>>){const {db}=assertReady();await setDoc(doc(db,'profiles',uid),values,{merge:true});}
export async function loadAccountData(uid:string){const {db}=assertReady();const [saved,checklist,answers]=await Promise.all([getDocs(collection(db,'saved_grants',uid,'items')),getDocs(collection(db,'checklists',uid,'items')),getDoc(doc(db,'eligibility_answers',uid))]);return {saved:saved.docs.map(v=>v.id),done:checklist.docs.filter(v=>v.data().completed===true).map(v=>v.id),answers:(answers.data()?.answers||{}) as Record<string,string>};}
export async function saveGrant(uid:string,grantId:string,shouldSave:boolean){const {db}=assertReady();const ref=doc(db,'saved_grants',uid,'items',grantId);if(shouldSave)await setDoc(ref,{created_at:serverTimestamp()});else await deleteDoc(ref);}
export async function saveChecklist(uid:string,taskId:string,completed:boolean){const {db}=assertReady();const ref=doc(db,'checklists',uid,'items',taskId);if(completed)await setDoc(ref,{completed:true,updated_at:serverTimestamp()});else await deleteDoc(ref);}
export async function saveEligibility(uid:string,answers:Record<string,unknown>){const {db}=assertReady();await setDoc(doc(db,'eligibility_answers',uid),{answers,updated_at:serverTimestamp()},{merge:true});}
export async function syncLocalData(uid:string){const {db}=assertReady();const saved=JSON.parse(localStorage.getItem('grandhub:saved')||'[]') as string[];const done=JSON.parse(localStorage.getItem('grandhub:tasks')||'[]') as string[];const localAnswers=JSON.parse(localStorage.getItem('uni-grand:eligibility:v1')||'{}') as Record<string,string>;const remote=await loadAccountData(uid);const savedIds=[...new Set([...remote.saved,...saved])];const doneIds=[...new Set([...remote.done,...done])];const answers={...remote.answers,...localAnswers};const batch=writeBatch(db);savedIds.forEach(id=>batch.set(doc(db,'saved_grants',uid,'items',id),{created_at:serverTimestamp()},{merge:true}));doneIds.forEach(id=>batch.set(doc(db,'checklists',uid,'items',id),{completed:true,updated_at:serverTimestamp()},{merge:true}));if(Object.keys(answers).length)batch.set(doc(db,'eligibility_answers',uid),{answers,updated_at:serverTimestamp()},{merge:true});await batch.commit();localStorage.setItem('grandhub:saved',JSON.stringify(savedIds));localStorage.setItem('grandhub:tasks',JSON.stringify(doneIds));localStorage.setItem('uni-grand:eligibility:v1',JSON.stringify(answers));return {saved:savedIds,done:doneIds,answers};}
export async function createMentorApplication(uid:string,input:{full_name:string;field:string;experience:string;languages:string[];bio:string;contact:string|null}){const {db}=assertReady();const ref=doc(db,'mentor_applications',uid);const previous=await getDoc(ref);await setDoc(ref,{...input,user_id:uid,status:'pending',created_at:previous.data()?.created_at||serverTimestamp(),updated_at:serverTimestamp()});}
export async function fetchMentors():Promise<Record<string,unknown>[]>{const {db}=assertReady();const snap=await getDocs(query(collection(db,'mentor_directory'),where('status','==','approved')));return snap.docs.map(v=>({user_id:v.id,...v.data()}));}
export async function fetchPendingApplications():Promise<Record<string,unknown>[]>{const {db}=assertReady();const snap=await getDocs(query(collection(db,'mentor_applications'),where('status','==','pending')));return snap.docs.map(v=>({id:v.id,...v.data()})).sort(byCreatedAt);}
export async function sendMentorMessage(studentId:string,mentorId:string,message:string){const {db}=assertReady();await addDoc(collection(db,'mentor_messages'),{student_id:studentId,mentor_id:mentorId,message:message.trim(),created_at:serverTimestamp()});}
export async function reviewApplication(id:string,decision:'approved'|'rejected'){const {db}=assertReady();const applicationRef=doc(db,'mentor_applications',id);const snap=await getDoc(applicationRef);if(!snap.exists())throw new Error('Application not found');const data=snap.data();const batch=writeBatch(db);batch.update(applicationRef,{status:decision,reviewed_at:serverTimestamp(),updated_at:serverTimestamp()});const directoryRef=doc(db,'mentor_directory',id);if(decision==='approved')batch.set(directoryRef,{user_id:id,full_name:data.full_name,field:data.field,experience:data.experience,languages:data.languages,bio:data.bio,status:'approved',approved_at:serverTimestamp()});else batch.delete(directoryRef);await batch.commit();}
