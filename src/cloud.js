import {supabaseConfig} from './supabase-config.js';
import {createClient} from '@supabase/supabase-js';
import {playerDirectory,profileUpdates} from './player-directory.js';
import {validateSharedData,saveScorebook} from './cloud-store.js';
const url=import.meta.env.VITE_SUPABASE_URL||supabaseConfig.url;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY||supabaseConfig.publishableKey;
let client=null,configurationError='';
try {if(url&&key){if(key.startsWith('sb_secret_'))throw Error();if(key.split('.').length===3){const payload=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));if(payload.role==='service_role')throw Error();}client=createClient(url,key,{auth:{
 persistSession:true,
 autoRefreshToken:true,
 detectSessionInUrl:true,
 storage:window.localStorage,
}});}}catch {configurationError='Supabase configuration is invalid. Check the project URL and publishable key.';}
export const cloud={client,configurationError,session:null,book:null,books:[],catalog:[],busy:false,error:'',pending:false};
export async function listBooks(){const {data,error}=await client.from('scorebooks').select('id,name,invite_code,data,revision,updated_at').order('name');if(error)throw error;for(const book of data)validateSharedData(book.data);cloud.catalog=data;cloud.books=data.map(({id,name})=>({id,name}));return cloud.books;}
export async function openBook(id){await listBooks();const book=cloud.catalog.find(b=>b.id===id);if(!book)throw Error('Scorebook no longer available.');cloud.book=book;localStorage.setItem('tile-tally-book-'+cloud.session.user.id,id);const data=structuredClone(book.data);data.players=structuredClone(playerDirectory(cloud.catalog));return data;}
export async function persistBook(data){
 const updates=profileUpdates(cloud.catalog,cloud.book,structuredClone(data));
 if(updates.length<=1){cloud.book=await saveScorebook(client,cloud.book,structuredClone(updates[0]?.data||data));}
 else{const {error}=await client.rpc('save_scorebook_profiles',{updates});if(error)throw Error('Shared player update failed. Apply the player-directory migration if needed. '+error.message);}
 // Keep cached histories consistent without discarding current local edits.
 for(const update of updates){const cached=cloud.catalog.find(b=>b.id===update.id);if(cached){cached.data=structuredClone(update.data);cached.revision=update.revision+1;cached.updated_at=new Date().toISOString();}}
 if(updates.length>1)cloud.book=cloud.catalog.find(b=>b.id===cloud.book.id);
}
