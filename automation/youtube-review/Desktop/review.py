"""Optional desktop route. A localhost preview requires a fresh Allow for one MP4."""
import argparse, hashlib, json, os, secrets, shutil, tempfile, threading, time, webbrowser
from html import escape
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs

CH='UCA_N9ms_QZT3ojXB9Aczv0w'
SCOPES=['https://www.googleapis.com/auth/youtube.readonly','https://www.googleapis.com/auth/youtube.upload']
ROOT=Path.home()/'.lohit-youtube'
METEOR='49caa8ebbca1fe3df774cb726d7637c1eee3cf592fd200b8b3e6df510c90494b'
TITLE='రాలే చుక్క నిజంగా నక్షత్రమేనా? ✨ | Geminids & Ursids in Telugu #Shorts'
def digest(path):
    with path.open('rb') as file:
        h=hashlib.sha256()
        for b in iter(lambda:file.read(1024*1024),b''):h.update(b)
        return h.hexdigest()
def details(file,h):
    meta=file.with_suffix('.json')
    obj=json.loads(meta.read_text('utf-8-sig')) if meta.exists() else {}
    if not isinstance(obj,dict) or set(obj)-{'title','description','tags','categoryId'}:
        raise ValueError('Unexpected metadata field. Nothing uploaded.')
    defaults={'title':TITLE if h==METEOR else file.stem.replace('_',' '),
              'description':'చివర్లో మీకు ఎన్ని ఉల్కలు కనిపించాయి? AI గాత్రంతో రూపొందించిన యానిమేషన్. #Telugu #Shorts' if h==METEOR else '',
              'categoryId':'28' if h==METEOR else '22','tags':[]}
    defaults.update(obj)
    title,desc,category,tags=(defaults[k] for k in ('title','description','categoryId','tags'))
    if (not isinstance(title,str) or not 1<=len(title.strip())<=100 or not isinstance(desc,str)
        or len(desc.encode())>5000 or any(x in title+desc for x in '<>') or not isinstance(tags,list)
        or not all(isinstance(t,str) and t.strip() for t in tags) or len(','.join(tags))+2*len(tags)>500
        or not isinstance(category,str) or not category.isdigit() or not 1<=len(category)<=3):
        raise ValueError('Invalid metadata. Nothing uploaded.')
    defaults.update(title=title.strip(),defaultLanguage='te',defaultAudioLanguage='te')
    if not tags:defaults.pop('tags')
    return {'snippet':defaults,'status':{'privacyStatus':'private'}}
def identity(client):
    channels=client.channels().list(part='id',mine=True,maxResults=2).execute()
    if [x.get('id') for x in channels.get('items',[])]!=[CH]:
        raise ValueError('Wrong channel. Select @Lohit.Officiall. Nothing was uploaded.')

def connect():
    import keyring
    from google_auth_oauthlib.flow import InstalledAppFlow
    from google.oauth2.credentials import Credentials
    from google.auth.transport.requests import Request
    from googleapiclient.discovery import build
    config=ROOT/'client_secret.json'
    if not config.exists(): raise ValueError('Put your own Google Desktop OAuth JSON in '+str(config))
    if os.name!='nt':config.chmod(0o600)
    installed=json.loads(config.read_text())['installed']
    if (installed['auth_uri'] not in ('https://accounts.google.com/o/oauth2/auth','https://accounts.google.com/o/oauth2/v2/auth')
        or installed['token_uri']!='https://oauth2.googleapis.com/token'
        or not installed['client_id'].endswith('.apps.googleusercontent.com')):
        raise ValueError('Use the unmodified Desktop client file downloaded from Google Cloud.')
    key='lohit-youtube-review:'+installed['client_id']
    store=keyring.get_keyring()
    secure=store.__class__.__module__ in {'keyring.backends.Windows','keyring.backends.macOS','keyring.backends.SecretService','keyring.backends.kwallet'}
    refresh=keyring.get_password(key,CH) if secure else None
    if refresh:
        cred=Credentials(None,refresh_token=refresh,token_uri=installed['token_uri'],client_id=installed['client_id'],client_secret=installed['client_secret'],scopes=SCOPES)
        try:cred.refresh(Request())
        except Exception:
            print('Sign in again to continue.')
            refresh=None
    if not refresh:
        flow=InstalledAppFlow.from_client_secrets_file(str(config),SCOPES,autogenerate_code_verifier=True)
        cred=flow.run_local_server(host='127.0.0.1',port=0,prompt='consent',authorization_prompt_message='Complete sign-in in your browser.',timeout_seconds=300)
    client=build('youtube','v3',credentials=cred,cache_discovery=False)
    identity(client)
    if secure and cred.refresh_token:keyring.set_password(key,CH,cred.refresh_token)
    elif not secure:print('No supported secure keychain. Sign-in will last for this session only.')
    return client

def review(snapshot,name,meta,h,opener=webbrowser.open,timeout=3600):
    route='/'+secrets.token_urlsafe(32)+'/'
    csrf=secrets.token_urlsafe(32)
    done=threading.Event();lock=threading.Lock()
    answer=[]
    deadline=time.monotonic()+timeout
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*args):pass
        def respond(self,status,typ,length,extra=None):
            self.send_response(status)
            for k,v in {'Content-Type':typ,'Content-Length':str(length),'Cache-Control':'no-store',
                'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
                'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; media-src 'self'; frame-ancestors 'none'; form-action 'self'",**(extra or {})}.items():self.send_header(k,v)
            self.end_headers()
        def valid(self):
            return self.headers.get('Host')==host and not done.is_set() and time.monotonic()<deadline
        def do_GET(self):
            if not self.valid():return self.send_error(403)
            if self.path==route:
                page=('''<!doctype html><html lang="en"><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1">
<title>Review for Lohit</title><style>body{max-width:730px;margin:25px auto;padding:0 14px;background:#091c2a;color:#e3fbff;font:17px/1.45 system-ui}video{width:100%;height:44vh;background:#000}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;background:#113447;padding:14px}input,button{font:inherit;padding:10px;border-radius:8px}button{background:#ffdb79;border:0;cursor:pointer}</style>
<h2>@Lohit.Officiall · <b>Private only</b></h2><video controls preload="metadata" src="movie.mp4"></video><pre>'''+
                  escape(name+'\n\n'+json.dumps(meta['snippet'],ensure_ascii=False,indent=2)+'\n\nSHA-256 '+h)+
                  '''</pre><form method="post" autocomplete="off"><input type="hidden" name="csrf" value="'''+csrf+'''">
<p>Watch and check the details. Type <b>Allow</b> to upload this exact video privately. Any other reply cancels. This page expires in one hour.</p><input aria-label="Reply" name="reply" maxlength="32" placeholder="Your reply"><button>Send reply</button></form></html>''').encode()
                self.respond(200,'text/html; charset=UTF-8',len(page));self.wfile.write(page);return
            if self.path!=route+'movie.mp4':return self.send_error(404)
            n=snapshot.stat().st_size
            start,end=0,n-1;span=self.headers.get('Range')
            extra={'Accept-Ranges':'bytes'}
            if span:
                import re
                m=re.fullmatch(r'bytes=(\d+)-(\d*)',span)
                if not m:return self.send_error(416)
                start=int(m[1]);end=min(n-1,int(m[2])) if m[2] else n-1
                if not 0<=start<=end<n:return self.send_error(416)
                extra['Content-Range']=f'bytes {start}-{end}/{n}'
            self.respond(206 if span else 200,'video/mp4',end-start+1,extra)
            try:
                with snapshot.open('rb') as f:
                    f.seek(start)
                    while start<=end and self.valid():
                        block=f.read(min(end-start+1,256*1024))
                        if not block:break
                        self.wfile.write(block);start+=len(block)
            except (ConnectionError,FileNotFoundError):pass
        def do_POST(self):
            if not self.valid() or self.path!=route or self.headers.get('Origin')!='http://'+host:return self.send_error(403)
            length=self.headers.get('Content-Length','')
            if self.headers.get_content_type()!='application/x-www-form-urlencoded' or not length.isdigit() or int(length)>512:return self.send_error(400)
            fields=parse_qs(self.rfile.read(int(length)).decode(),keep_blank_values=True)
            if fields.get('csrf')!=[csrf]:return self.send_error(403)
            with lock:
                if not self.valid() or answer:return self.send_error(409)
                yes=fields.get('reply')==['Allow']
                answer.append(yes)
                msg=b'Reply received. Check your terminal for the result.' if yes else b'Cancelled. No upload.'
                self.respond(200,'text/plain',len(msg))
                try:self.wfile.write(msg)
                finally:done.set()
    with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
        host='127.0.0.1:'+str(server.server_port)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            print('Review the private preview in your browser. No upload until Allow.')
            opener('http://'+host+route)
            return bool(done.wait(max(0,deadline-time.monotonic())) and answer==[True])
        finally:server.shutdown();thread.join()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('video',nargs='?',type=Path);p.add_argument('--watch',action='store_true',help='Watch the dedicated Ready folder.')
    opts=p.parse_args()
    ROOT.mkdir(mode=0o700,exist_ok=True)
    ready=ROOT/'Ready'; ready.mkdir(mode=0o700,exist_ok=True)
    if not opts.video and not opts.watch:
        print('Ready folder:',ready);print('Put the Desktop OAuth client file at',ROOT/'client_secret.json');return
    from googleapiclient.http import MediaFileUpload
    client=connect()
    shown=set()
    while True:
        for src in ([opts.video] if opts.video else sorted(ready.glob('*.mp4'))):
            if not src.is_file() or src.is_symlink() or src.suffix.lower()!='.mp4':continue
            if opts.watch and time.time()-src.stat().st_mtime<30:continue
            side=src.with_suffix('.json')
            version=(src,src.stat().st_mtime_ns,side.stat().st_mtime_ns if side.exists() else None)
            if version in shown:continue
            shown.add(version)
            with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
                snap=Path(tmp)/'review.mp4'
                shutil.copyfile(src,snap)
                h=digest(snap);stamp=ROOT/(h+'.receipt')
                if stamp.exists():print('Previously attempted. Check Studio.');continue
                data=details(src,h)
                if not review(snap,src.name,data,h):
                    print('Cancelled or expired. Nothing uploaded.');continue
                identity(client)
                if digest(src)!=h or details(src,h)!=data or digest(snap)!=h:
                    print('Content changed. Nothing uploaded.');continue
                with stamp.open('x') as out:out.write('Check Studio before any retry.\n')
                media=MediaFileUpload(str(snap),mimetype='video/mp4',resumable=True,chunksize=8*1024*1024)
                try:
                    req=client.videos().insert(part='snippet,status',body=data,media_body=media,notifySubscribers=False)
                    result=None
                    while result is None:_,result=req.next_chunk(num_retries=0)
                    if result['snippet']['channelId']!=CH or result['status']['privacyStatus']!='private':
                        raise RuntimeError('Check Studio')
                    url='https://studio.youtube.com/video/'+result['id']+'/edit'
                    stamp.write_text(url+'\n'); print('Accepted privately:',url)
                finally:media.stream().close()
        if not opts.watch:return
        time.sleep(15)
if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:print('Stopped. Check Studio if an upload had begun.')
    except Exception as error:
        print('Stopped:',type(error).__name__+'. Check the setup and Studio before trying again. No automatic retry.')
        if isinstance(error,ValueError) and error.args and str(error).startswith(('Wrong channel.','Put your own','Invalid metadata','Unexpected metadata','Use the unmodified')): print(error)
        raise SystemExit(1)
