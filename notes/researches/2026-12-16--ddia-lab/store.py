import sqlite3,time,random,os,subprocess,duckdb,statistics as st
from rocksdict import Rdict,Options,WriteOptions
random.seed(1)
def t(f,n=1):
    a=time.perf_counter()
    for _ in range(n): f()
    return (time.perf_counter()-a)/n
# 1 the book's two-function database
print('## log file db')
for N in (1000,100000,1000000,5000000):
    with open('database.log','w') as f:
        for i in range(N): f.write(f'{i},{{"city":"c{i%977}"}}\n')
    g=lambda: subprocess.run("grep '^42,' database.log | sed -e 's/^42,//' | tail -n 1",shell=True,capture_output=True)
    g(); r=t(g,5)*1000
    off={}
    with open('database.log','rb') as f:
        p=0
        for l in f: off[l.split(b',',1)[0]]=p; p+=len(l)
    h=open('database.log','rb')
    def look():
        h.seek(off[b'42']); h.readline()
    print(N,'grep ms %.1f'%r,'hash index us %.2f'%(t(look,20000)*1e6),'size MB %.0f'%(os.path.getsize('database.log')/1e6))
a=lambda: open('database.log','a').write('42,{"city":"x"}\n')
print('append us %.1f'%(t(a,2000)*1e6))
# 2 index read and write cost
print('## sqlite index')
N=5_000_000
rows=[(i,random.randrange(N),random.randrange(N),random.randrange(N),random.randrange(N),random.randrange(N),'x'*40) for i in range(N)]
c=sqlite3.connect('i.db');c.execute('pragma journal_mode=wal');c.execute('pragma synchronous=normal');c.execute('create table p(id integer primary key,a int,b int,c int,d int,e int,pad text)')
c.executemany('insert into p values(?,?,?,?,?,?,?)',rows);c.commit()
v=[random.randrange(N) for _ in range(5)]
c.execute('select count(*) from p where a=1').fetchone()
scan=st.median([t(lambda x=x:c.execute('select * from p where a=?',(x,)).fetchall()) for x in v])
s0=os.path.getsize('i.db');c.execute('create index ia on p(a)');c.commit();c.execute('pragma wal_checkpoint(truncate)')
ks=[random.randrange(N) for _ in range(20000)];it=iter(ks)
ix=t(lambda:c.execute('select * from p where a=?',(next(it),)).fetchall(),20000)
print('scan ms %.1f index us %.1f ratio %.0f'%(scan*1000,ix*1e6,scan/ix),'size MB',s0/1e6,os.path.getsize('i.db')/1e6);c.close()
M=1_000_000
for k in range(6):
    f=f'w{k}.db';c=sqlite3.connect(f);c.execute('pragma journal_mode=wal');c.execute('pragma synchronous=normal');c.execute('create table p(id integer primary key,a int,b int,c int,d int,e int,pad text)')
    for col in 'abcde'[:k]: c.execute(f'create index i{col} on p({col})')
    a=time.perf_counter()
    for i in range(0,M,1000): c.executemany('insert into p values(?,?,?,?,?,?,?)',rows[i:i+1000]);c.commit()
    c.execute('pragma wal_checkpoint(truncate)');d=time.perf_counter()-a;c.close()
    print('indexes',k,'secs %.2f rows/s %.0f size %.0f MB'%(d,M/d,os.path.getsize(f)/1e6))
# 3 row vs column
print('## row vs column')
c=sqlite3.connect('i.db');q='select sum(b) from p where c<1000000'
c.execute(q).fetchone();r=st.median([t(lambda:c.execute(q).fetchone()) for _ in range(5)])
d=duckdb.connect('c.duckdb');d.execute("install sqlite;load sqlite") 
d.execute("create table p as select * from sqlite_scan('i.db','p')");d.execute('checkpoint')
for th in (1,0):
    if th: d.execute('set threads=1')
    else: d.execute('reset threads')
    d.execute(q).fetchone();x=st.median([t(lambda:d.execute(q).fetchone()) for _ in range(9)]);print('agg sqlite ms %.1f duckdb ms %.2f threads'%(r*1000,x*1000),'1' if th else 'all','ratio %.0f'%(r/x))
it=iter(ks);lk=t(lambda:c.execute('select * from p where id=?',(next(it),)).fetchall(),5000)
it=iter(ks);dl=t(lambda:d.execute('select * from p where id=?',[next(it)]).fetchall(),300)
print('one row by id sqlite us %.1f duckdb us %.0f'%(lk*1e6,dl*1e6),'sizes',os.path.getsize('i.db')/1e6,os.path.getsize('c.duckdb')/1e6)
