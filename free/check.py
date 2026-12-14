from playwright.sync_api import sync_playwright
import os
import json
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 page=b.new_page(viewport={'width':375,'height':812})
 page.set_default_timeout(2500)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 requests=[]
 page.on('request',lambda r:requests.append(r.url))
 page.goto("http://127.0.0.1:8421/Tile-and-Tally.html")
 click=page.click
 click('#books')
 data=dict(players=[dict(id='a',name='Ann'),dict(id='b',name='Bob')],games=[dict(id='g',title='Friday',players=['a','b'],created='2026-01-02',status='active',rounds=[dict(id='r',scores={'a':5,'b':-5})])])
 page.set_input_files('input[type=file]',dict(name='Home.json',mimeType='application/json',buffer=json.dumps(data).encode()))
 page.wait_for_selector('#counts')
 click(".dialog-help")
 assert "Local scorebooks" in page.inner_text("#help-dialog")
 click("#help-dialog button")
 assert '2 players · 1 session' in page.inner_text('#modal')
 click('#modal [type=submit]')
 page.reload()
 assert 'Friday' in page.inner_text('main')
 click("[data-game=g]")
 click('#share-game')
 page.wait_for_selector('#game-code canvas[width]')
 for width in [484,375,320,768]:
  page.set_viewport_size({'width':width,'height':936})
  size=page.eval_on_selector('#game-code canvas',"""c=>{
    const modal=c.closest('dialog');
    return [c.clientWidth,c.clientHeight,c.parentElement.clientWidth,modal.scrollWidth-modal.clientWidth];
  }""")
  print(width,size)
  assert size[0]==size[1] and 0<size[0]<=size[2] and size[3]==0
 click('#modal .close')
 page.set_viewport_size({'width':375,'height':812})
 click("#add-round")
 page.select_option("[name=mode]","manual")
 page.fill("[name=tiles-a]","8")
 page.fill("[name=tiles-b]","-8")
 page.locator("#modal form").evaluate("form=>form.requestSubmit()")
 page.reload()
 click('#books')
 with page.expect_download() as dl:click('#export')
 saved=json.loads(dl.value.path().read_text())
 assert saved['games'][0]['rounds'][0]==data['games'][0]['rounds'][0]
 assert saved['games'][0]['rounds'][1]['scores']=={'a':8,'b':-8}
 page.evaluate('''() => {
   navigator.canShare=({files})=>files.length===1 && files[0].type==='application/json';
   navigator.share=async({files})=>{window.sent=JSON.parse(await files[0].text())};
 }''')
 downloads=[]
 page.on('download',lambda item:downloads.append(item))
 click('#send')
 page.wait_for_function('window.sent !== undefined')
 assert page.evaluate('window.sent')==saved
 page.evaluate("() => {navigator.share=async()=>{throw new DOMException('Canceled','AbortError')}}")
 click('#send')
 assert 'canceled' in page.inner_text('#send-status') and not downloads
 page.evaluate('navigator.canShare=()=>false')
 with page.expect_download() as fallback:click('#send')
 assert json.loads(fallback.value.path().read_text())==saved
 click('#paste summary')
 page.fill('#paste textarea','{}')
 click('#review')
 assert 'Invalid' in page.inner_text('[role=alert]')
 page.fill('#paste textarea',json.dumps(saved))
 click('#review')
 assert 'Home' in page.inner_text('#duplicate')
 click('#modal [type=submit]')
 click('#books')
 assert 'Home (2)' in page.inner_text('#library')
 page.select_option('#library','0')
 assert 'Friday' not in page.inner_text('main')
 click('#books')
 click('#create')
 click('#modal [type=submit]')
 assert not errors,errors
 assert all(url==page.url for url in requests),requests
 print('Local scorebook checks passed')
