# Baut ui/index.html und ui/app.js aus ui/src. Musiklogik und Oberfläche sind dieselben Dateien wie im Browser-Prototyp.
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ui'))
rd=lambda f:open('src/'+f,encoding='utf-8').read()
def sub(s,a,b):
    assert s.count(a)==1,(s.count(a),a[:80]); return s.replace(a,b)
h=rd('head.html').replace('@@LOGO@@',rd('inline.svg'))
i=h.index('<link href="https://fonts');h=h[:i]+"<style>@font-face{font-family:Geist;src:url(geist.woff2);font-weight:100 900}@font-face{font-family:'Geist Mono';src:url(geist-mono.woff2);font-weight:100 900}body{user-select:none;-webkit-user-select:none;cursor:default}input{user-select:text;-webkit-user-select:text}</style>"+h[h.index('>',i)+1:]
i=h.index('<script src="https://cdnjs');h=h[:i]+'<script src="three.min.js"></script>\n<script src="app.js"></script></body></html>\n'
core=rd('core.js');core=core[:core.index('/* Audio */')]
core=sub(core,"try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}","sync()")
core=sub(core,"try{const o=JSON.parse(localStorage.getItem(KEY));if(ok(o))S=o}catch(e){}","")
ui=sub(rd('ui.js'),"S=JSON.parse(undo.pop())","S=mig(JSON.parse(undo.pop()))")
v=open('src/roll.js',encoding='utf-8').read()
st=rd('stage.js');a=st.index("window.claude?.hot?.snapshot");e=st.index("const go=d=>");st=st[:a]+st[e:]
a=st.index("window.claude?.hot?.ready");b=st.index("window.__qt=");st=st[:a]+"call('init').then(i=>{let s=null;try{s=JSON.parse(i.state)}catch(e){}ready=true;go(s&&{S:s});lastJ='';flush()});\n"+"}\n"
open('app.js','w',encoding='utf-8').write('{\n'+core+rd('native.js')+ui+v+st)
open('index.html','w',encoding='utf-8').write(h)
