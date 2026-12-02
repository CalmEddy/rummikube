const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function makeShareLink(base,code,game){
 if(!uuid.test(code))throw Error('This scorebook does not have a valid invite code.');
 const url=new URL(base);url.search='';url.hash=new URLSearchParams({join:code,...(game?{game}:{})}).toString();return url.href;
}
export function parseInvitation(hash){const params=new URLSearchParams(hash.replace(/^#/,''));if(!params.has('join'))return null;const code=params.get('join'),game=params.get('game');if(!uuid.test(code)||game&&!/^[a-zA-Z0-9_-]+$/.test(game))throw Error('This invitation link is invalid.');return {code,game:game||null};}
