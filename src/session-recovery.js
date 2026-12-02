// Keep token refresh single-flight even when focus/online/visibility fire together.
export function createSessionRecovery(auth,now=()=>Date.now()) {
 let inFlight=null;
 return function recover(){
  if(inFlight)return inFlight;
  inFlight=(async()=>{
   const result=await auth.getSession();
   if(result.error)throw result.error;
   let session=result.data.session;
   if(session&&session.expires_at&&session.expires_at*1000<=now()+60000){
    const refreshed=await auth.refreshSession();
    if(refreshed.error)throw refreshed.error;
    session=refreshed.data.session;
   }
   return session;
  })().finally(()=>{inFlight=null;});
  return inFlight;
 };
}
