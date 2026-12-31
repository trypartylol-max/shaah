"""Build production assets without changing auth, CSP or hosting identity."""
import base64, hashlib, pathlib, re
r=pathlib.Path(__file__).resolve().parent.parent
html=(r/'source/index.html').read_text()
import subprocess, tempfile
def minify_css(css):
    """Whitespace/comment-only CSS minification. Keeps every rule, in order,
    including the empty `shaah-section[...]{}` markers the tests rely on."""
    out=[];i=0;n=len(css)
    while i<n:
        c=css[i]
        if c in '"\'':
            j=i+1
            while j<n and css[j]!=c:
                j+=2 if css[j]=='\\' else 1
            out.append(css[i:j+1]);i=j+1;continue
        if css.startswith('/*',i):
            j=css.find('*/',i+2);i=n if j<0 else j+2;continue
        if c.isspace():
            while i<n and css[i].isspace():i+=1
            prev=out[-1][-1:] if out else ''
            nxt=css[i:i+1]
            if prev and prev not in '{};,' and nxt not in '{};,':out.append(' ')
            continue
        if c=='}' and out and out[-1]==';':out.pop()
        out.append(c);i+=1
    return ''.join(out)
def production_bytes(ext):
    src=r/f'source/app.{ext}'
    if ext=='css':return minify_css(src.read_text()).encode()
    with tempfile.TemporaryDirectory() as d:
        dst=pathlib.Path(d)/'app.js'
        subprocess.run(['node',str(r/'scripts/minify-js.cjs'),str(src),str(dst)],check=True)
        return dst.read_bytes()
for ext in ['js','css']:
    data=production_bytes(ext)
    name=f'app.{hashlib.sha256(data).hexdigest()[:16]}.{ext}'
    (r/'assets'/name).write_bytes(data)
    sri='sha384-'+base64.b64encode(hashlib.sha384(data).digest()).decode()
    pattern=r'<(?:script|link)\b[^>]*(?:src|href)="\./assets/app\.[a-f0-9]{16}\.'+ext+r'"[^>]*>'
    def replace(m):
        tag=re.sub(r'app\.[a-f0-9]{16}\.'+ext,name,m.group())
        return re.sub(r'integrity="[^"]*"',f'integrity="{sri}"',tag)
    html,count=re.subn(pattern,replace,html)
    assert count==1,(ext,count)
# Optional local diagnostic module is versioned and integrity-checked independently.
data=(r/'source/performance.js').read_bytes()
name=f'performance.{hashlib.sha256(data).hexdigest()[:16]}.js'
(r/'assets'/name).write_bytes(data)
sri='sha384-'+base64.b64encode(hashlib.sha384(data).digest()).decode()
html,count=re.subn(r'<script data-shaah-performance src="\./assets/performance\.[a-f0-9]{16}\.js"[^>]*></script>',f'<script data-shaah-performance src="./assets/{name}" integrity="{sri}" crossorigin="anonymous"></script>',html)
assert count==1,('performance',count)
# Version the remaining hand-edited scripts atomically with the entrypoint, under the same CSP.
# (Their stylesheets now live in source/app.css.)
for name in ['analytics.js','demo-mode.js','aurora-skin.js','display-adaptation.js','history-back-first-click-20261026.js','today-mobile-disclosure-20261027.js','offline-register.js']:
    data=(r/'assets'/name).read_bytes()
    version=hashlib.sha256(data).hexdigest()[:16]
    sri='sha384-'+base64.b64encode(hashlib.sha384(data).digest()).decode()
    pattern=r'<(?:script|link)\b[^>]*(?:src|href)="\./assets/'+re.escape(name)+r'(?:\?v=[^"\s]+)?"[^>]*>'
    def skin_tag(m):
        tag=re.sub(re.escape(name)+r'(?:\?v=[^"\s]+)?',name+'?v='+version,m.group())
        tag=re.sub(r' integrity="[^"]*"| crossorigin="[^"]*"','',tag)
        return tag[:-1]+' integrity="'+sri+'" crossorigin="anonymous">'
    html,count=re.subn(pattern,skin_tag,html)
    assert count==1,(name,count)
(r/'index.html').write_text(html)
print('Built production assets with verified integrity hashes.')

# Build one coherent, scope-local offline release from the active entrypoint.
# Only referenced static files are cached; no API data, credentials or HTML from
# other pages. Include CSS dependencies (fonts) before installation can succeed.
import json
files={'./index.html'}
queue=re.findall(r'(?:src|href)="(\./assets/[^"\s]+)"',html)
while queue:
    url=queue.pop()
    if url in files: continue
    files.add(url)
    path=r/url.split('?')[0][2:]
    assert path.is_file(),url
    if path.suffix=='.css':
        for dep in re.findall(r'url\([\'\"]?([^\)\'\"]+)',path.read_text()):
            if dep.startswith(('data:','https:','http:')):continue
            target=(path.parent/dep.split('?')[0]).resolve()
            assert target.is_relative_to(r/'assets'),dep
            queue.append('./'+str(target.relative_to(r)))
release=hashlib.sha256((r/'source/sw-template.js').read_bytes()+html.encode()+b''.join((r/url.split('?')[0][2:]).read_bytes() for url in sorted(files) if url!='./index.html')).hexdigest()[:20]
template=(r/'source/sw-template.js').read_text()
integrity={url:'sha384-'+base64.b64encode(hashlib.sha384((r/url.split('?')[0][2:]).read_bytes()).digest()).decode() for url in files}
worker=template.replace('__RELEASE__',json.dumps(release)).replace('__STATIC_FILES__',json.dumps(sorted(files))).replace('__INTEGRITY__',json.dumps(integrity,sort_keys=True))
(r/'sw.js').write_text(worker)
print('Built complete static offline release:',release)
