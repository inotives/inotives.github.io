# the book's resume example: one profile, many positions/education, shared region
import psycopg2,random,json,time,statistics as st
random.seed(2);c=psycopg2.connect('host=127.0.0.1 port=55432 user=postgres password=lab');c.autocommit=True;k=c.cursor()
k.execute("""drop table if exists users,positions,education,contact,regions,docs;
create table regions(id int primary key,name text);create table users(id int primary key,name text,region_id int);
create table positions(id serial primary key,user_id int,title text,org text);create table education(id serial primary key,user_id int,school text);create table contact(id serial primary key,user_id int,kind text,url text);
create table docs(id int primary key,d jsonb);
insert into regions select g,'Region '||g from generate_series(1,500) g;
insert into users select g,'User '||g,1+(g::bigint*7919)%500 from generate_series(1,200000) g;
insert into positions(user_id,title,org) select 1+(g::bigint*104729)%200000,'Title '||g%50,'Org '||g%9000 from generate_series(1,600000) g;
insert into education(user_id,school) select 1+(g::bigint*15485863)%200000,'School '||g%3000 from generate_series(1,400000) g;
insert into contact(user_id,kind,url) select 1+(g::bigint*32452843)%200000,'site','https://e.com/'||g from generate_series(1,400000) g;
create index on positions(user_id);create index on education(user_id);create index on contact(user_id);create index on users(region_id);
insert into docs select u.id,jsonb_build_object('name',u.name,'region',r.name,'positions',(select coalesce(jsonb_agg(jsonb_build_object('title',title,'org',org)),'[]') from positions where user_id=u.id),'education',(select coalesce(jsonb_agg(school),'[]') from education where user_id=u.id),'contact',(select coalesce(jsonb_agg(url),'[]') from contact where user_id=u.id)) from users u join regions r on r.id=u.region_id;
analyze""")
ids=[random.randint(1,200000) for _ in range(3000)]
def lat(f,xs):
    for x in xs[:300]: f(x)
    v=[]
    for x in xs:
        a=time.perf_counter();f(x);v.append((time.perf_counter()-a)*1e6)
    return st.median(v)
def rel(i):
    k.execute('select u.name,r.name from users u join regions r on r.id=u.region_id where u.id=%s',(i,));k.fetchall()
    for t in('positions','education','contact'): k.execute(f'select * from {t} where user_id=%s',(i,));k.fetchall()
def doc(i): k.execute('select d from docs where id=%s',(i,));k.fetchall()
print('profile read: relational 4 queries us %.0f, document us %.0f'%(lat(rel,ids),lat(doc,ids)))
a=time.perf_counter();k.execute("update regions set name='Greater Region 7' where id=7");r=k.rowcount;b=time.perf_counter();k.execute("update docs set d=jsonb_set(d,'{region}','\"Greater Region 7\"') where d->>'region'='Region 7'");print('rename region: rows touched',r,k.rowcount,'ms %.1f %.0f'%((b-a)*1e3,(time.perf_counter()-b)*1e3))
