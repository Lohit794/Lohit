"""Exercise the packaged interface in Chromium with test events in place of a live stream."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,threading,sys
folder=Path.cwd()
os.chdir(Path(__file__).resolve().parents[1]/'app/src/main/assets')
class Static(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Static)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':393,'height':852},device_scale_factor=2,is_mobile=True,has_touch=True)
 errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.on('console',lambda msg:print('console:',msg.text[:200]) if msg.type=='error' and 'ERR_FAILED' not in msg.text else None)
 page.route("https://**/*",lambda r:r.abort())
 page.add_init_script("window.actions=[];window.Freeify={updated:()=>0,act:t=>actions.push(JSON.parse(t)),light:()=>50,volume:()=>80}")
 page.goto('http://127.0.0.1:%d/index.html'%server.server_port)
 page.set_default_timeout(4500)
 def until(expression):
  for _ in range(100):
   if page.evaluate(expression):return
   page.wait_for_timeout(100)
  raise AssertionError(expression)
 def snap(k):
  page.wait_for_timeout(300)
  page.screenshot(path=folder/(k+'.png'),omit_background=True)
 def act(k,v=None):
  page.locator('[data-act="'+k+'"]'+('[data-v="'+v+'"]' if v is not None else '')+':visible').first.click()
 page.wait_for_timeout(1100)
 print('errors',errors)
 snap('home')
 print(page.evaluate('[data.length,ranked.filter(c=>c.country==="IN").length,ranked.filter(c=>c.tel).length,heroes.map(c=>c.name)]'))
 act('save');act('saved');assert 'DD Sports' in page.inner_text('#page')
 act('live');page.fill('#query','tv9 telugu');snap('live');assert page.locator('.pick').count()>=1
 act('play')
 assert page.evaluate('actions.some(a=>a.op==="tune" && a.url.startsWith("https:"))')
 page.evaluate("nativeEvent('state',{token:playing.token,status:'playing',height:360,heights:[240,360,720,1080],bytes:1000000,buffer:4000,speed:1})")
 snap('player')
 act('quality');act('setquality','saver')
 assert page.evaluate("actions.some(a=>a.op==='quality' && a.value==='saver')")
 act('speed');act('setspeed','1.5')
 act('settings');snap('settings');act('dismiss');act('switch');page.fill('#switchQuery','dd sports');act('play','DDSports.in')
 page.evaluate("nativeEvent('state',{token:playing.token,status:'error',code:2004})")
 assert page.evaluate('playing.src===1')
 page.evaluate("nativeEvent('state',{token:playing.token,status:'error',code:2004})")
 assert page.is_visible('#problem')
 act('retry');act('back');act('home')
 act('play');act('next');assert page.evaluate("playing.c.id==='ETVTelugu.in'")
 act('prev');assert page.evaluate("playing.c.id==='DDSports.in'")
 act('back');assert page.evaluate("prefs.quality==='saver'")
 act('data');act('saver');assert page.evaluate("prefs.quality==='auto'")
 act('data');act('saver');assert page.evaluate("prefs.quality==='saver'")
 act('plus');snap('plus');act('plan','2');act('checkout');act('activate')
 assert page.evaluate("premium() && defaultQuality()==='best'")
 page.reload();page.wait_for_selector('#hero')
 assert page.evaluate("premium() && saved.includes('DDSports.in')")
 act('plus');act('cancel');assert page.evaluate("!premium() && prefs.quality==='auto'")
 act('home')
 for w,h in [(320,640),(360,780),(428,930),(780,360),(1200,800)]:
  page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(120)
  assert page.evaluate("document.body.scrollWidth<=innerWidth")
  if w in (320,1200):snap('size'+str(w))
 act('prefs');act('pref','http')
 until("data.some(c=>c.sources[0].u.startsWith('http:'))")
 print('With HTTP opt-in',page.evaluate('data.length'))
 page.evaluate("window.Worker=class {constructor(){throw Error('test local fallback')}}; prefs.http=false;load()")
 until("data.length>8000 && !data.some(c=>c.sources[0].u.startsWith('http:'))")
 assert not errors,errors
 print('UI suite passed')
 b.close()
server.shutdown()
