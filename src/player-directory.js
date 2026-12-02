// Identity is the stable player ID, never the display name.
export function playerDirectory(books,current){
 const profiles=new Map();
 for(const book of [...books].sort((a,b)=>String(a.updated_at||'').localeCompare(String(b.updated_at||''))))for(const p of book.data.players){const profile={...p,profileUpdatedAt:p.profileUpdatedAt||book.updated_at||''};if(!profiles.has(p.id)||profile.profileUpdatedAt>=profiles.get(p.id).profileUpdatedAt)profiles.set(p.id,profile);}
 if(current)for(const p of current.players)profiles.set(p.id,p);
 return [...profiles.values()];
}
export function combinedHistory(books,currentId,current){
 const games=new Map();
 for(const book of books){if(book.id===currentId)continue;for(const g of book.data.games)games.set(g.id,g);}
 for(const g of current.games)games.set(g.id,g);
 return {players:current.players,games:[...games.values()]};
}
export function profileUpdates(books,currentBook,data){
 const before=new Map(playerDirectory(books).map(p=>[p.id,p]));
 data={...data,players:data.players.map(p=>{const old=before.get(p.id),changed=!old||p.name!==old.name||Boolean(p.deleted)!==Boolean(old.deleted);return {...p,profileUpdatedAt:changed?new Date().toISOString():old.profileUpdatedAt};})};
 const changed=new Map(data.players.filter(p=>before.has(p.id)&&(p.name!==before.get(p.id).name||Boolean(p.deleted)!==Boolean(before.get(p.id).deleted))).map(p=>[p.id,p]));
 return books.filter(b=>b.id===currentBook.id||b.data.players.some(p=>changed.has(p.id))).map(b=>({id:b.id,revision:b.revision,data:b.id===currentBook.id?data:{...b.data,players:b.data.players.map(p=>changed.has(p.id)?{...p,...changed.get(p.id)}:p)}}));
}
