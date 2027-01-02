"""Puts out/*.gz into index.html as <script type="text/plain" id="folk-NAME">."""
import base64,glob,os,re
H=os.path.dirname(os.path.abspath(__file__));P=os.path.join(H,'..','..','index.html');t=open(P,encoding='utf8').read()
for f in sorted(glob.glob(H+'/out/*.gz')):
    n=os.path.basename(f)[:-3];a=f'<script type="text/plain" id="folk-{n}">';i=t.index(a)+len(a);j=t.index('</script>',i);t=t[:i]+base64.b64encode(open(f,'rb').read()).decode()+t[j:]
open(P,'w',encoding='utf8').write(t)
