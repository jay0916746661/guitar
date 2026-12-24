import numpy as np,cv2,re,json,os
D='/home/claude/panel/jam/stage/';os.makedirs(D,exist_ok=True);P={}
def den(a):
    m=a.max()+1e-6;g=(np.sqrt(np.clip(a/m,0,1))*255).astype(np.uint8);return cv2.fastNlMeansDenoising(g,None,7,5,15).astype(np.float32)/255,m
for o in('Floor','Curtain'):
    A=[np.load(f'bk_{o}_{i}.npy').mean(2) for i in range(5)];n=o.lower();ch=[];pk=[]
    A=[cv2.medianBlur(x.astype(np.float32),3) for x in A]
    warm=(1+.8+.58)/3;amb=(.3+.36+.5)/3;org=(1+.5+.28)/3
    for x in A[:3]:
        g,m=den(x/warm);ch.append(g);pk.append(round(float(m),4))
    g,m=den(A[3]/org+A[4]*.6);pk.append(round(float(m),4));P[n]=pk
    cv2.imwrite(D+n+'-light.webp',(np.dstack([ch[2],ch[1],ch[0]])*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92])
    cv2.imwrite(D+n+'-glow.webp',(np.dstack([g]*3)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
w=cv2.imread('tex/f.jpg').astype(np.float32)/255;lin=w**2.2*np.array([.32,.44,.62]);cv2.imwrite(D+'wood.webp',(lin**(1/2.2)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
# 地毯：真布料紋理染色＋鑲邊
H,W=850,1024;t=cv2.imread('tex/r.jpg',0).astype(np.float32)/255;t=cv2.resize(t,(420,420),interpolation=cv2.INTER_AREA);t=np.tile(t,(3,3))[:H,:W];t=(t-t.mean())/t.std()
y,x=np.mgrid[:H,:W];d=np.minimum(np.minimum(x,W-1-x),np.minimum(y,H-1-y))
R=np.zeros((H,W,3),np.float32);navy=np.array([.17,.09,.055]);red=np.array([.07,.065,.27]);gold=np.array([.22,.42,.56])
R[:]=navy;R[d<95]=red
for a,b in((14,20),(84,90),(100,103)):R[(d>=a)&(d<b)]=gold
R*=(1+.30*t[...,None]);rng=np.random.default_rng(1);R*=1+.12*rng.standard_normal((H,W,1));cv2.imwrite(D+'rug.webp',(np.clip(R,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
p='/home/claude/build/lib/stage/scene.ts';s=open(p).read();s=re.sub(r'const PEAK = \{.*?\} /\*','const PEAK = '+json.dumps(P)+' /*',s);open(p,'w').write(s);print(P)
