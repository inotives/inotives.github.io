import random
random.seed(7)
# tail amplification: 1% of backend calls slow
print('## tail');
def call(): return random.uniform(800,1200) if random.random()<.01 else random.gauss(20,3)
for n in (1,5,10,25,50,100):
    R=sorted(max(call() for _ in range(n)) for _ in range(20000))
    print(n,'calc %.1f%%'%((1-.99**n)*100),'sim slow %.1f%%'%(100*sum(x>500 for x in R)/len(R)),'p50 %.0f p99 %.0f'%(R[10000],R[19800]))
one=[call() for _ in range(200000)];one.sort();print('mean %.1f p50 %.1f p95 %.1f p99 %.1f p99.9 %.1f'%(sum(one)/len(one),one[100000],one[190000],one[198000],one[199800]))
# retries
print('## retry')
for idem in (False,True):
    random.seed(3);charged=0;seen=set();cust=0
    for r in range(10000):
        while True:
            if random.random()<.01: continue        # request lost before reaching the server
            if not(idem and r in seen): charged+=1;seen.add(r)
            if random.random()<.02: continue        # response lost, client retries
            break
    print('idempotency key',idem,'payments asked 10000 charged',charged)
# fan-out
print('## fanout');p=5700;print('pull',10_000_000/5,'x200',10_000_000/5*200,'push',p*200)
# disks
for mttf in (10,50): print('disks 10000 MTTF',mttf,'years -> per day %.2f'%(10000/(mttf*365)))
# serialisation compat
import json
print('## compat')
class V1:
    def __init__(s,d): s.name=d['name'];s.interests=d['interests']
    def dump(s): return {'name':s.name,'interests':s.interests}
new={'name':'Martin','interests':['hacking'],'photo_url':'me.jpg'}
u=V1(new);u.interests.append('cycling');print('old code writes back',json.dumps(u.dump()))
