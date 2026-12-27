import pathlib,joblib,os,json,urllib.request
P=pathlib.Path(__file__).parent
model=joblib.load(P/'router.joblib')
def respond(message):
 probs=model.predict_proba([message])[0]; i=probs.argmax(); intent=model.classes_[i]
 if probs[i]<0.32: intent='chat'
 if intent=='greeting': return 'Hello! నమస్కారం! I am Lohit AI.'
 if intent=='memory': return 'Use /remember followed by a note, or /notes to retrieve notes.'
 if intent=='device': return 'Device automation is not implemented; Android permissions and integration are required.'
 if intent=='web': return 'Live web search is not connected.'
 url=os.getenv('LOHIT_CHAT_URL'); name=os.getenv('LOHIT_CHAT_MODEL')
 if url and name:
  data=json.dumps({'model':name,'messages':[{'role':'user','content':message}]}).encode(); headers={'Content-Type':'application/json'}
  if os.getenv('LOHIT_API_KEY'): headers['Authorization']='Bearer '+os.environ['LOHIT_API_KEY']
  try:
   with urllib.request.urlopen(urllib.request.Request(url,data,headers),timeout=60) as r: return json.load(r)['choices'][0]['message']['content']
  except Exception as e: return 'Model connection failed: '+str(e)
 return 'Detected intent: '+intent+'. Connect a local or online language model to generate an answer.'
if __name__=='__main__':
 while True:
  s=input('You: ')
  if s=='/quit': break
  if s.startswith('/remember '):
   with (P/'notes.txt').open('a') as f: f.write(s[10:]+'\n')
   print('Saved locally.'); continue
  if s=='/notes': print((P/'notes.txt').read_text() if (P/'notes.txt').exists() else 'No notes.'); continue
  print(respond(s))
