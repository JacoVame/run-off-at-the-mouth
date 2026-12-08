import pycosat, random, time, json, statistics
random.seed(42)
def inst(n,m):
    cl=[]
    for _ in range(m):
        vs=random.sample(range(1,n+1),3)
        cl.append([v if random.random()<0.5 else -v for v in vs])
    return cl
res={}
ratios=[round(2.0+0.25*i,2) for i in range(21)]
for n in (40,80,150):
    rows=[]
    for r in ratios:
        m=int(round(r*n)); sat=0; ts=[]
        T=300 if n<150 else 120
        for _ in range(T):
            c=inst(n,m); t=time.perf_counter(); s=pycosat.solve(c); ts.append(time.perf_counter()-t)
            sat+= (s!="UNSAT")
        rows.append([r,sat/T,statistics.median(ts)*1000])
    res[n]=rows
    print(n,[ (r,round(p,2),round(t,2)) for r,p,t in rows])
json.dump(res,open('sat.json','w'))
