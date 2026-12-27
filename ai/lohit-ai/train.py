import json, pathlib
from sklearn.pipeline import make_pipeline
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
import joblib
P=pathlib.Path(__file__).parent
examples={
'greeting':['hello','hi there','good morning','hey assistant','నమస్కారం','హలో','శుభోదయం','హాయ్'],
'math':['calculate 12 plus 9','solve equation','what is 5 times 7','calculate percentage','లెక్క చేయి','గణితం చెప్పు','కూడిక చేయి','శాతం లెక్కించు'],
'web':['search internet','latest news','look up online','find current information','వార్తలు చెప్పు','ఇంటర్నెట్ లో వెతుకు','తాజా వార్తలు','ఆన్‌లైన్ లో వెతుకు'],
'device':['open settings','turn on bluetooth','launch camera','open phone app','సెట్టింగ్స్ తెరువు','కెమెరా తెరువు','బ్లూటూత్ ఆన్ చేయి','యాప్ తెరువు'],
'memory':['remember my name','save this note','recall my notes','store this information','గుర్తుంచుకో','నా పేరు గుర్తుంచుకో','నోట్ సేవ్ చేయి','సమాచారం దాచు'],
'chat':['explain science','write a story','help with coding','tell me about history','కథ చెప్పు','సైన్స్ వివరించు','కోడింగ్ సహాయం','చరిత్ర చెప్పు']}
X=[];y=[];T=[];Y=[]
for label, rows in examples.items():
 for i,s in enumerate(rows):
  (T if i in (3,7) else X).append(s); (Y if i in (3,7) else y).append(label)
model=make_pipeline(TfidfVectorizer(analyzer='char',ngram_range=(2,4)),LogisticRegression(max_iter=1000,random_state=42))
model.fit(X,y); pred=model.predict(T)
report={'training_examples':len(X),'held_out_examples':len(T),'accuracy':accuracy_score(Y,pred),'results':[dict(text=t,expected=a,predicted=b) for t,a,b in zip(T,Y,pred)]}
(P/'evaluation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)); (P/'dataset.json').write_text(json.dumps(examples,ensure_ascii=False,indent=2)); joblib.dump(model,P/'router.joblib'); print(report['accuracy'])
