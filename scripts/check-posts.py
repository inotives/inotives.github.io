"""check-posts.py [base]: check the posts and figures this branch changed (rules from AGENTS.md)."""
import re,subprocess,sys,os,glob,xml.dom.minidom as m
base=sys.argv[1] if len(sys.argv)>1 else "origin/master"
g=lambda *a:subprocess.run(['git',*a],capture_output=True,text=True).stdout.split()
ch=set(g('diff','--name-only','--diff-filter=d',base))|set(g('ls-files','--others','--exclude-standard'))
slugs={os.path.basename(f)[:-3] for f in glob.glob('content/posts/*.md')};bad=[]
for f in sorted(ch):
    if f.startswith('content/posts/') and f.endswith('.md'):
        t=open(f,encoding='utf8').read();_,fm,body=t.split('---',2);body=re.sub(r'```.*?```|`[^`\n]*`','',body,flags=re.S)
        for k in('title','date','tags','summary'):
            if not re.search(rf'^{k}:',fm,re.M):bad.append(f'{f}: no {k}')
        if not re.search(r'^## References',body,re.M):bad.append(f'{f}: no References section')
        for alt,u in re.findall(r'!\[(.*?)\]\(([^)\s]+)',body,re.S):
            if u.startswith('http'):continue
            if not u.startswith('/') or not os.path.exists('public'+u):bad.append(f'{f}: image not found {u}')
            if not alt.strip():bad.append(f'{f}: no alt text for {u}')
        for u in re.findall(r'\]\(/notes/([^)#\s]+)',body):
            if u not in slugs:bad.append(f'{f}: broken link /notes/{u}')
    if f.startswith('public/assets/images/') and f.endswith('.svg'):
        try:
            t=open(f,encoding='utf8').read();m.parseString(t.encode())
            if any(x not in t for x in('role="img"','<title','<desc')):bad.append(f'{f}: needs role, title and desc')
        except Exception as e:bad.append(f'{f}: {e}')
print('\n'.join(bad) or f'{len(ch)} changed files ok');sys.exit(bool(bad))
