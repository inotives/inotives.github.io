// Time one token's worth of DeepSeek V4.1 Flash reads from each tier.
//   engram: 48 small reads at random offsets (2 modules x 3 orders x 8 heads)
//   expert: 240 reads of 8.5 MB (40 layers x 6 experts), issued 6 at a time,
//           because a layer's router has to run before its reads are known
// SSD reads use F_NOCACHE on a file this program writes first.
// Build: cc -O2 -o tiers tiers.c -lpthread
// Run:   ./tiers <test-file> <GiB> [small reads] [experts per layer] [expert bytes]
//        The defaults are DeepSeek V4.1 Flash's; Qwen4-35B-A3B is 16 8 1730000.
#include <fcntl.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <time.h>
#include <unistd.h>

#define MAXT 48
static int fd; static char *ram; static size_t ramlen, filelen;
typedef struct { off_t off; size_t len; char *buf; int from_ram; } Job;
static Job jobs[256]; static int njobs, next_job; static pthread_mutex_t mu = PTHREAD_MUTEX_INITIALIZER;

static double now(void){ struct timespec t; clock_gettime(CLOCK_MONOTONIC,&t); return t.tv_sec*1e3+t.tv_nsec/1e6; }
static uint64_t s = 88172645463325252ull;
static uint64_t rnd(void){ s^=s<<13; s^=s>>7; s^=s<<17; return s; }

static void *work(void *a){ (void)a;
  for(;;){ pthread_mutex_lock(&mu); int i = next_job<njobs ? next_job++ : -1; pthread_mutex_unlock(&mu);
    if(i<0) return 0; Job *j=&jobs[i];
    if(j->from_ram) memcpy(j->buf, ram+j->off, j->len);
    else { size_t got=0; while(got<j->len){ ssize_t n=pread(fd,j->buf+got,j->len-got,j->off+got); if(n<=0){perror("pread");exit(1);} got+=n; } } } }
static void run(int threads){ pthread_t t[MAXT]; next_job=0;
  for(int i=0;i<threads;i++) pthread_create(&t[i],0,work,0);
  for(int i=0;i<threads;i++) pthread_join(t[i],0); }
static int cmp(const void*a,const void*b){ double x=*(double*)a,y=*(double*)b; return x<y?-1:x>y; }

int main(int c,char**v){ if(c<3) return 1; int SM=c>3?atoi(v[3]):48, PER=c>4?atoi(v[4]):6; size_t EB=c>5?atol(v[5]):8500*1000; if(SM>MAXT||PER>MAXT) return 1; size_t gib=atoi(v[2]); filelen=gib<<30;
  struct stat st; size_t B=64<<20; char *b; posix_memalign((void**)&b,16384,B);
  if(stat(v[1],&st)||(size_t)st.st_size!=filelen){ int w=open(v[1],O_CREAT|O_TRUNC|O_WRONLY,0600); fcntl(w,F_NOCACHE,1);
    for(size_t o=0;o<filelen;o+=B){ for(size_t i=0;i<B/8;i++) ((uint64_t*)b)[i]=rnd(); if(write(w,b,B)!=(ssize_t)B){perror("write");return 1;} } fsync(w); close(w); }
  fd=open(v[1],O_RDONLY); fcntl(fd,F_NOCACHE,1); fcntl(fd,F_RDAHEAD,0);
  ramlen=(size_t)4<<30; posix_memalign((void**)&ram,16384,ramlen); for(size_t i=0;i<ramlen/8;i++) ((uint64_t*)ram)[i]=rnd();
  size_t EXP=EB/16384*16384; char *bufs; posix_memalign((void**)&bufs,16384,48*(EXP+16384)); memset(bufs,1,48*(EXP+16384));
  printf("tier,what,read_bytes,reads,threads,median_ms,p95_ms,tokens_sampled\n");
  size_t sizes[]={4096,16384};
  for(int r=0;r<2;r++) for(int k=0;k<2;k++){ double t[400]; int N=400;
    for(int n=0;n<N;n++){ njobs=SM; size_t lim=r?ramlen:filelen;
      for(int i=0;i<SM;i++) jobs[i]=(Job){(off_t)(rnd()%(lim/sizes[k])*sizes[k]),sizes[k],bufs+i*16384,r};
      double a=now(); run(r?1:SM); t[n]=now()-a; }
    qsort(t,N,sizeof(double),cmp); printf("%s,engram,%zu,%d,%d,%.3f,%.3f,%d\n",r?"ram":"ssd",sizes[k],SM,r?1:SM,t[N/2],t[N*95/100],N); fflush(stdout); }
  for(int r=0;r<2;r++){ double t[15]; int N=15;
    for(int n=0;n<N;n++){ double a=now(); for(int l=0;l<40;l++){ njobs=PER; size_t lim=(r?ramlen:filelen)-EXP;
        for(int i=0;i<PER;i++) jobs[i]=(Job){(off_t)(rnd()%(lim/16384)*16384),EXP,bufs+i*EXP,r}; run(PER); } t[n]=now()-a; }
    qsort(t,N,sizeof(double),cmp); printf("%s,expert,%zu,%d,%d,%.1f,%.1f,%d\n",r?"ram":"ssd",EXP,40*PER,PER,t[N/2],t[N*95/100],N); fflush(stdout); }
  return 0; }
