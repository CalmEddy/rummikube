import pkg from '../package.json' with {type:'json'};
const {version}=pkg;

// Only use the public responder URL from scripts/create-feedback.gs.
const publicForm = 'https://docs.google.com/forms/d/e/1FAIpQLSfyhELxF-pWMunbmjNpoxqdw2rLWNQILqEne8iQuTD8oe7Nxw/viewform?usp=pp_url&entry.1643042050=APP_VERSION';
const configuredLink = import.meta.env?.VITE_FEEDBACK_URL || publicForm;

export function feedbackUrl(edition, link=configuredLink) {
  if (!link) return null;
  const url = new URL(link);
  const field = [...url.searchParams].find(([key,value])=>/^entry\.\d+$/.test(key) && value==='APP_VERSION');
  if (url.origin!=='https://docs.google.com' || !/^\/forms\/d\/(e\/)?[\w-]+\/viewform$/.test(url.pathname) || !field)
    throw Error('Expected the Google Forms prefilled responder link.');
  url.search = '';
  url.hash = '';
  url.searchParams.set(field[0],edition+' v'+version);
  return url;
}

export function addFeedback(edition) {
  const footer=document.createElement('footer');
  footer.className='feedback-footer';
  footer.textContent='Tile & Tally '+edition+' v'+version;
  document.querySelector('main').append(footer);
  let url;
  try { url=feedbackUrl(edition); }
  catch (e) { console.warn(e.message); return; }
  if (!url) return;
  const button=document.createElement('button');
  button.className='text-btn';
  button.textContent='Give feedback';
  footer.append(button);
  button.onclick=()=>{
    const dialog=document.createElement('dialog');
    dialog.className='feedback-dialog';
    dialog.setAttribute('aria-label','Give feedback');
    dialog.innerHTML='<button class="close" aria-label="Close feedback">×</button><h2>Give feedback</h2><p>Only the edition and version are prefilled. Your scores stay private.</p><a target="_blank" rel="noopener noreferrer">Open Google Forms in a new tab</a><iframe title="Tile & Tally feedback" referrerpolicy="no-referrer"></iframe>';
    dialog.querySelector('a').href=url.href;
    const embedded=new URL(url);
    embedded.searchParams.set('embedded','true');
    dialog.querySelector('iframe').src=embedded.href;
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    footer.append(dialog);
    dialog.showModal();
  };
}
