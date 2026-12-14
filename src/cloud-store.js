import {validateScorebook as validateSharedData} from './validate.js';
export {validateSharedData};
export async function loadScorebook(client, id) {
 const {data,error}=await client.from('scorebooks').select('id,name,invite_code,data,revision').eq('id',id).single();
 if(error) throw error;
 validateSharedData(data.data);
 return data;
}
export async function saveScorebook(client,book,data) {
 validateSharedData(data);
 const result=await client.from('scorebooks').update({data,revision:book.revision+1}).eq('id',book.id).eq('revision',book.revision).select('id,name,invite_code,data,revision').maybeSingle();
 if(result.error) throw result.error;
 if(!result.data) throw Error('Another device changed this scorebook. Your edit was not saved. Refresh the shared scorebook and try again.');
 return result.data;
}
