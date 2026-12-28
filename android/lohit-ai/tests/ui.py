from playwright.sync_api import sync_playwright
import os,pathlib
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME'))
 p=b.new_page(viewport={'width':380,'height':800},is_mobile=True,has_touch=True)
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script('window.calls=[];window.Lohit={post:(op,s)=>calls.push({op,...JSON.parse(s)})}')
 p.goto((pathlib.Path(__file__).resolve().parents[1]/'assets/index.html').as_uri())
 def click(a):p.locator('[data-a="'+a+'"]').first.click()
 def last():return p.evaluate('calls.at(-1)')
 def send(s):p.fill('#ask',s);click('send')
 def emit(id,v):p.evaluate('msg=>receive(msg)',{'id':id,'v':v})
 assert not errors,errors
 p.screenshot(path='home.png')
 send('15% of 2400');assert '360' in p.inner_text('#main')
 send('నమస్కారం');assert 'లోహిత్' in p.inner_text('#main')
 click('new');click('note');p.fill('#note','My note');click('saveNote')
 click('tab:memory');click('toggle:memory');click('tab:chat')
 send('Tell me about circuits');r=last();assert r['op']=='local' and 'My note' in r['notes']
 emit(r['id'],{'text':'Electricity'});assert 'Electricity' in p.inner_text('#main')
 click('lang');click('language:te-IN');click('mic:ask');assert last()['lang']=='te-IN'
 click('tab:studio');p.screenshot(path='studio.png')
 click('generate');assert 'Connect Agnes' in p.inner_text('#sheet');click('close')
 emit('state',{'key':True,'big':False,'small':True})
 click('example');click('generate');click('yes');r=last();assert r['op']=='video'
 emit(r['id'],{'videoId':'a'});click('close');p.wait_for_timeout(3200);assert last()['op']=='poll'
 emit(r['id'],{'url':'https://example.org/clip.mp4'})
 click('export:'+r['id']);assert last()['op']=='save';emit('save',{'saved':True})
 click('kind:image');click('generate');click('yes');r=last();assert r['op']=='image'
 emit(r['id'],{'url':'https://example.org/x.png'});click('close');click('animate:'+r['id'])
 assert p.input_value('[data-field="first"]')=='https://example.org/x.png'
 click('kind:story');click('example');click('generate');click('yes')
 for r in p.evaluate('calls.slice(-3)'):
  assert r['op']=='video';emit(r['id'],{'url':'https://example.org/a.mp4'})
 p.locator('#all [data-a^="join:"]').click();assert len(last()['urls'])==3
 click('close');click('tab:settings');click('tab:chat');click('models');click('choose:cloud');click('yes');send('Hello from my phone')
 assert last()['op']=='cloud' and 'notes' not in last()
 assert not errors,errors
 print('UI and mock bridge tests passed')
 b.close()
