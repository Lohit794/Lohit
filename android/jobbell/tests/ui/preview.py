from playwright.sync_api import sync_playwright
from pathlib import Path
from contextlib import contextmanager
import json,sys
root=Path('assets').resolve()
data=json.load(open('build/test/state.json'))
@contextmanager
def launch(w=393,h=852):
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1,is_mobile=True,has_touch=True)
  p.set_default_timeout(3800)
  errors=[]
  def logerr(e):
   print('JS error',e);errors.append(str(e))
  p.on("pageerror",logerr)
  p.on('console',lambda m: print(m.type,m.text[:300]) if m.type=='error' else None)
  p.route("https://appassets.androidplatform.net/**",lambda r:r.fulfill(path=root/r.request.url.split('/')[-1])if (root/r.request.url.split('/')[-1]).is_file() else r.abort())
  p.add_init_script('''window.mock='''+json.dumps(data,ensure_ascii=False)+''';window.calls=[];window.Android=new Proxy({ready:()=>boot(window.mock),save:(x)=>{window.mock.cfg=JSON.parse(x);window.calls.push(['save'])}},{get:(x,k)=>x[k]||((...args)=>window.calls.push([k,...args]))});''')
  p.goto('https://appassets.androidplatform.net/index.html')
  p.wait_for_selector('article.card')
  p.evaluate("document.fonts.ready")
  def snap(n):
   p.wait_for_timeout(280)
   p.screenshot(path='build/test/'+n+'.png')
   overflow=p.evaluate('''()=>Array.from(document.querySelectorAll('#main,#app,#sheet,#thread,article.card,.panel')).filter(x=>x.scrollWidth>x.clientWidth+2).map(x=>[x.localName,x.className,x.scrollWidth-x.clientWidth])''')
   if overflow:print('layout',n,overflow)
  yield p,snap,errors
  b.close()
