import psycopg2,threading
D='host=127.0.0.1 port=55432 user=postgres password=lab'
def q(s,*a):
    c=psycopg2.connect(D);c.autocommit=True;k=c.cursor();k.execute(s,a);r=k.fetchall() if k.description else None;c.close();return r
q('drop table if exists doctors,counters'); q('create table doctors(name text primary key,on_call bool)'); q('create table counters(k text primary key,v int)')
for level in ('REPEATABLE READ','SERIALIZABLE'):
    bad=ab=0
    for n in range(200):
        q('delete from doctors');q("insert into doctors values('Aaliyah',true),('Bryce',true)")
        b=threading.Barrier(2);res=[]
        def leave(me):
            c=psycopg2.connect(D);c.set_session(isolation_level=level);k=c.cursor()
            try:
                k.execute('select count(*) from doctors where on_call');m=k.fetchone()[0];b.wait()
                if m>=2:k.execute('update doctors set on_call=false where name=%s',(me,))
                c.commit();res.append('ok')
            except psycopg2.errors.SerializationFailure: c.rollback();res.append('abort')
            c.close()
        t=[threading.Thread(target=leave,args=(x,)) for x in('Aaliyah','Bryce')];[x.start() for x in t];[x.join() for x in t]
        bad+=q('select count(*) from doctors where on_call')[0][0]==0;ab+='abort' in res
    print('write skew',level,'rounds 200 nobody on call',bad,'aborted',ab)
def counter(mode,W=8,N=250):
    q("delete from counters");q("insert into counters values('likes',0)");fails=[0]
    def w():
        c=psycopg2.connect(D);
        if mode=='repeatable read': c.set_session(isolation_level='REPEATABLE READ')
        k=c.cursor()
        for _ in range(N):
            while True:
                try:
                    if mode=='atomic': k.execute("update counters set v=v+1 where k='likes'")
                    else:
                        k.execute("select v from counters where k='likes'"+(' for update' if mode=='for update' else ''));v=k.fetchone()[0];k.execute("update counters set v=%s where k='likes'",(v+1,))
                    c.commit();break
                except psycopg2.errors.SerializationFailure: c.rollback();fails[0]+=1
        c.close()
    t=[threading.Thread(target=w) for _ in range(W)];[x.start() for x in t];[x.join() for x in t]
    print('counter',mode,'expected',W*N,'got',q('select v from counters')[0][0],'retries',fails[0])
for m in('read committed','atomic','for update','repeatable read'):counter(m)
