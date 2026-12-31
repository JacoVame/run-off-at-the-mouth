# Reference numbers for RV31E, from the built page. Run from the repository root after `npx astro build`: python3 numbers.py (needs numpy)
import json,re,sys,itertools
import numpy as np
s=open('dist/esplora/index.html').read()
d=json.loads(re.search(r'id="map-data"[^>]*>(.*?)</script>',s,re.S).group(1).replace('\\u003c','<'))
N=[x['id'] for x in d['nodes']]; E=d['edges']; n=len(N); ix={k:i for i,k in enumerate(N)}
A=np.zeros((n,n)); B=np.zeros((n,n)); D=np.zeros((n,n)); W=np.full((n,n),np.inf); np.fill_diagonal(W,0)
for e in E:
    a,b=ix[e['a']],ix[e['b']]; w=1/e['distance']; A[a,b]=A[b,a]=w; B[a,b]=B[b,a]=1; W[a,b]=W[b,a]=e['distance']
    if not e['derived']: D[a,b]=w
adj=[[j for j in range(n) if B[i,j]] for i in range(n)]
seen=set();comp=[]
for i in range(n):
    if i in seen: continue
    st=[i];c=[]
    while st:
        u=st.pop()
        if u in seen: continue
        seen.add(u);c.append(u);st+=adj[u]
    comp.append(c)
print('n',n,'m',len(E),'components',[len(c) for c in comp],'independent cycles',len(E)-n+len(comp),'isolated',[N[c[0]] for c in comp if len(c)==1])
print('triangles',round(np.trace(np.linalg.matrix_power(B,3))/6))
# simple cycles undirected
cnt=0
sys.setrecursionlimit(10000)
def dfs(s,u,vis,l):
    global cnt
    for v in adj[u]:
        if v==s and l>=3: cnt+=1
        elif v>s and not vis>>v&1: dfs(s,v,vis|1<<v,l+1)
for s0 in range(n): dfs(s0,s0,1<<s0,1)
print('simple cycles, undirected',cnt//2)
R=(D>0).astype(int); C=R.copy()
for k in range(n): C|=(C[:,[k]]&C[[k],:])
print('directed: direct pairs',R.sum(),'closure pairs',C.sum(),'nodes on a directed cycle',int(np.trace(C)))
F=W.copy()
for k in range(n): F=np.minimum(F,F[:,[k]]+F[[k],:])
G=np.where(np.isinf(F),-1,F); i,j=np.unravel_index(G.argmax(),G.shape); print('diameter',G.max(),N[i],N[j])
w,v=np.linalg.eigh(A); print('eig A',np.round(w[::-1],3))
deg=A.sum(1); s=np.where(deg>0,1/np.sqrt(np.where(deg>0,deg,1)),0); L=s[:,None]*A*s; w,v=np.linalg.eigh(L); print('eig norm',np.round(w[::-1],3))
o=np.argsort(-w); print('2nd vec', sorted([(round(v[k,o[1]],2),N[k]) for k in range(n)]))
U,S,Vt=np.linalg.svd(D); print('sv directed',np.round(S,3),'rank',np.linalg.matrix_rank(D),'share k=1,2,3',np.round(np.cumsum(S**2)[:4]/(S**2).sum(),2))
print('hub',sorted([(round(abs(U[k,0]),2),N[k]) for k in range(n)])[-3:],'auth',sorted([(round(abs(Vt[0,k]),2),N[k]) for k in range(n)])[-3:])
# longest simple path by distance, DP per component
best=(0,0)
for c in comp:
    m=len(c); 
    if m>18 or m<2: print('comp',m); continue
    p={k:i for i,k in enumerate(c)}; dp=np.full((1<<m,m),-1.0,np.float32)
    for i in range(m): dp[1<<i,i]=0
    for S_ in range(1,1<<m):
        r=dp[S_]
        for i in np.nonzero(r>=0)[0]:
            for y in adj[c[i]]:
                q=p[y]
                if S_>>q&1: continue
                z=r[i]+W[c[i],y]
                if z>dp[S_|1<<q,q]: dp[S_|1<<q,q]=z
    print('longest simple, comp',m,'distance',dp.max(),'cubes',max(bin(S_).count('1') for S_ in range(1<<m) if dp[S_].max()>=0))
