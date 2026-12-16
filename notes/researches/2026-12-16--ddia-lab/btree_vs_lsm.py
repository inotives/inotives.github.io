import sys,os,time,random,sqlite3,ctypes,shutil,struct
from rocksdict import Rdict,Options,BlockBasedOptions,Cache,WriteBatch,DBCompressionType,AccessType
N=int(sys.argv[2]);kind=sys.argv[1];random.seed(5);B=1000
lib=ctypes.CDLL('/usr/lib/libproc.dylib')
def io():
    b=(ctypes.c_uint64*64)();lib.proc_pid_rusage(os.getpid(),4,ctypes.byref(b));return b[2+16],b[2+17]   # diskio read, written
def size(p): return sum(os.path.getsize(os.path.join(d,f)) for d,_,fs in os.walk(p) for f in fs) if os.path.isdir(p) else os.path.getsize(p)
keys=[random.getrandbits(63).to_bytes(8,'big')*2 for _ in range(N)];val=lambda i: random.randbytes(100)
i0=io();t0=time.perf_counter();marks=[]
if kind=='lmdb':
    import lmdb
    p='lm';shutil.rmtree(p,ignore_errors=True);e=lmdb.open(p,map_size=8<<30,sync=False,metasync=False)
    for i in range(0,N,B):
        with e.begin(write=True) as x:
            for k in keys[i:i+B]: x.put(k,val(0))
        if (i+B)%(N//10)==0: marks.append(time.perf_counter()-t0)
    e.sync(True);w=time.perf_counter()-t0;rx=e.begin();get=rx.get
    def rng(k):
        cu=rx.cursor();cu.set_range(k);r=[]
        for x in cu:
            r.append(x)
            if len(r)==1000:break
        return r
elif kind.startswith('btree'):
    p='bt.db'; [os.path.exists(p+s) and os.remove(p+s) for s in('','-wal','-shm')]
    c=sqlite3.connect(p);c.execute('pragma page_size=%d'%(16384 if kind=='btree16' else 4096));c.execute('pragma journal_mode=wal');c.execute('pragma synchronous=normal');c.execute('pragma cache_size=-131072');c.execute('create table k(k blob primary key,v blob) without rowid')
    for i in range(0,N,B):
        c.executemany('insert or replace into k values(?,?)',[(k,val(0)) for k in keys[i:i+B]]);c.commit()
        if (i+B)%(N//10)==0: marks.append(time.perf_counter()-t0)
    c.execute('pragma wal_checkpoint(truncate)');w=time.perf_counter()-t0
    get=lambda k:c.execute('select v from k where k=?',(k,)).fetchone()[0]
    rng=lambda k:c.execute('select k,v from k where k>=? order by k limit 1000',(k,)).fetchall()
else:
    p='lsm';shutil.rmtree(p,ignore_errors=True);o=Options(raw_mode=True);o.create_if_missing(True);o.set_write_buffer_size(32<<20);o.set_max_write_buffer_number(2);o.set_compression_type(DBCompressionType.none())
    b=BlockBasedOptions();b.set_block_cache(Cache(64<<20));b.set_bloom_filter(10,False);o.set_block_based_table_factory(b)
    d=Rdict(p,o)
    for i in range(0,N,B):
        wb=WriteBatch(raw_mode=True)
        for k in keys[i:i+B]: wb.put(k,val(0))
        d.write(wb)
        if (i+B)%(N//10)==0: marks.append(time.perf_counter()-t0)
    d.flush();load=time.perf_counter()-t0
    while int(d.property_value('rocksdb.num-running-compactions') or 0) or int(d.property_value('rocksdb.compaction-pending') or 0): time.sleep(.1)
    w=time.perf_counter()-t0;get=d.get
    def rng(k):
        r=[]
        for x in d.items(from_key=k):
            r.append(x)
            if len(r)==1000:break
        return r
i1=io();data=N*116
print(kind,'N',N,'load s %.1f'%w,'rows/s %.0f'%(N/w),'written MB %.0f'%((i1[1]-i0[1])/1e6),'write amp %.1f'%((i1[1]-i0[1])/data),'size MB %.0f'%(size(p)/1e6),'space amp %.2f'%(size(p)/data),'last tenth s %.1f first %.1f'%(marks[-1]-marks[-2],marks[0]))
qs=random.sample(keys,100000);[get(k) for k in qs[:20000]]
t=time.perf_counter();[get(k) for k in qs];print(' read us %.2f'%((time.perf_counter()-t)/1e5*1e6))
miss=[random.getrandbits(63).to_bytes(8,'big')*2 for _ in range(50000)]
mg=(lambda k:c.execute('select v from k where k=?',(k,)).fetchone()) if kind.startswith('btree') else get
t=time.perf_counter();[mg(k) for k in miss];print(' missing key us %.2f'%((time.perf_counter()-t)/5e4*1e6))
t=time.perf_counter();[rng(k) for k in qs[:500]];print(' range of 1000 ms %.2f'%((time.perf_counter()-t)/500*1e3))
