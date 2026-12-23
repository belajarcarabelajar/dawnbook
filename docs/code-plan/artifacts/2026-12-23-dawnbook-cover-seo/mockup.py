
# Mockup of the approved layout (1C). The CSS block is the reference for books/shared-header.css; not product code.
import re,glob,runpy,io,contextlib,html
S='/home/belajarcarabelajar/.cache/tmp/dawnbook-cover-seo-20261223'; D='/home/belajarcarabelajar/Proyek/dawnbook'
with contextlib.redirect_stdout(io.StringIO()): g=runpy.run_path(S+'/mock3.py')
M,im,e,F=g['M'],g['im'],html.escape,g['F']
for s,m in M.items():
    m['diag']=sum(len(re.findall(r'^\s*(?:> ?)*\x60{3}mermaid',open(f).read(),re.M)) for f in glob.glob(f'{D}/books/{s}/src/content/*.md'))
    L=re.findall(r'^\s*- \[(.*?)\]\((.*?)\)',open(f'{D}/books/{s}/src/SUMMARY.md').read(),re.M); m['bab']=[]; m['ref']=0
    for t,f in L:
        x=open(f'{D}/books/{s}/src/{f.removeprefix("./")}').read(); m['bab'].append((t.replace('\\',''),max(1,round(len(x.split())/200))))
        if re.search(r'referensi|pustaka',t+f,re.I): m['ref']+=sum(1 for l in x.split('\n') if re.search(r'https?://',l))
print('ref 0:',[s for s in M if not M[s]['ref']],'diagram 0:',sum(not m['diag'] for m in M.values()),'ref',sorted(m['ref'] for m in M.values()))
def cells(m):
    c=[('Bidang',m['subj']),('Bahasa','Indonesia'),('Isi',f"{m['ch']} bab"),('Waktu baca',f"±{m['menit']} menit"),('Rujukan',f"{m['ref']} sumber" if m['ref'] else ''),('Diagram',str(m['diag']) if m['diag'] else ''),('Terbit',re.sub(r' (\w{3})\w* ',r' \1 ',m['tgl'])),('Akses','Gratis, pakai akun')]
    c=[x for x in c if x[1]]
    if len(c)%2: c=[x for x in c if x[0]!='Bahasa']
    return c
def tabel(m):
    c=cells(m); return '<table class="tb"><tbody>'+''.join('<tr>'+''.join(f'<th scope="row">{a}</th><td>{e(b)}</td>' for a,b in c[i:i+2])+'</tr>' for i in range(0,len(c),2))+'</tbody></table>'
def strip(m):
    c=cells(m); return '<dl class="st n'+str(len(c))+'">'+''.join(f'<div><dt>{a}</dt><dd>{e(b)}</dd></div>' for a,b in c)+'</dl>'
def kls(m): n=len(m['title']); return 'p3' if n>44 else 'p2' if n>22 else 'p1'
def hd(m): return f'<div class="hd"><p class="t">{e(m["title"])}</p><p class="s">{e(m["sub"])}</p><p class="a">oleh {e(m["author"])}</p></div><p class="d">{e(m["desc"])}</p>'
def A(m): return f'<div class="G {kls(m)}">{im(m)}{hd(m)}{tabel(m)}</div>'
def B(m): return f'<div class="K"><div class="G {kls(m)}">{im(m)}{hd(m)}</div>{strip(m)}</div>'
def C(m):
    b=m['bab']; h=(len(b)+1)//2
    def r(i): return f'<td class="no">{i+1}</td><td><a href="#">{e(b[i][0])}</a></td><td class="mn">{b[i][1]} mnt</td>' if i<len(b) else '<td></td><td></td><td></td>'
    col=lambda a,z:'<table class="di"><tbody>'+''.join('<tr>'+r(i)+'</tr>' for i in range(a,z))+'</tbody></table>'
    return A(m)+f'<div class="DI"><p class="h">Daftar bab</p><div class="dc">{col(0,h)}{col(h,len(b))}</div></div>'
CSS='''
.G p,.DI p{margin:0}.t{font-family:Syne,"Open Sans",sans-serif!important;font-weight:700;line-height:1.15!important;text-wrap:balance;margin-top:-.1em!important}
.G .s{font-size:1.1em;line-height:1.4;margin-top:.45em}.G .a{opacity:.75;margin-top:.3em}
.G img{border-radius:4px;height:auto;display:block;width:260px;grid-row:1/4;box-shadow:0 1px 3px rgba(0,0,0,.25),0 10px 24px rgba(0,0,0,.18)}
.G{--g:color-mix(in srgb,var(--fg) 22%,transparent);display:grid;grid-template-columns:260px 1fr;column-gap:32px;grid-template-rows:auto 1fr auto;margin:.8cm 0 0}
.G .d{align-self:center;line-height:1.55;padding:10px 0}.p1 .t{font-size:2.3em}.p2 .t{font-size:1.7em}.p3 .t{font-size:1.3em}.p2 .d,.p3 .d{line-height:1.5}
.tb,.di{border-collapse:collapse;width:100%!important;margin:0!important;font-size:.92em}.tb{align-self:end}.di{align-self:start}
.tb tr,.di tr{background:none!important;border:0!important}.tb th,.tb td{border:1px solid color-mix(in srgb,var(--fg) 22%,transparent)!important;padding:7px 10px!important;text-align:left;line-height:1.3;white-space:nowrap}
.tb th{font-weight:400;background:color-mix(in srgb,var(--fg) 5%,transparent);width:1%}.tb td{font-weight:600}
.K{border:1px solid color-mix(in srgb,var(--fg) 22%,transparent);border-radius:6px;margin:.8cm 0 0;overflow:hidden}.K .G{margin:0;padding:24px;grid-template-columns:200px 1fr;column-gap:28px;grid-template-rows:auto 1fr}.K .G img{width:200px;grid-row:1/3}.K .G .d{align-self:center;padding:10px 0 0}.K .G .s{font-size:1.2em}.K .G .d{font-size:1.05em;line-height:1.65}
.st{display:grid;grid-template-columns:repeat(4,1fr);margin:0;gap:1px;background:color-mix(in srgb,var(--fg) 22%,var(--bg));border-top:1px solid color-mix(in srgb,var(--fg) 22%,var(--bg))}.st div{background:var(--bg);padding:12px 16px}.st.n6{grid-template-columns:repeat(3,1fr)}.st dt{font-size:.8em;opacity:.72;font-weight:400;margin:0;line-height:1.3}.st dd{margin:2px 0 0;font-weight:600;line-height:1.3}
.DI{margin-top:28px}.DI .h{font-family:Syne,"Open Sans"!important;font-weight:700;font-size:1.15em;margin-bottom:10px}.dc{display:grid;grid-template-columns:1fr 1fr;column-gap:28px;align-items:start}
.di td{border:0!important;border-bottom:1px solid color-mix(in srgb,var(--fg) 22%,transparent)!important;padding:8px 4px!important;line-height:1.35;vertical-align:top}.di tr:first-child td{border-top:1px solid color-mix(in srgb,var(--fg) 22%,transparent)!important}.di .no,.di .mn{opacity:.7;width:1%;white-space:nowrap}.di a{text-decoration:none}
.table-wrapper{margin:0}
@container bk (max-width:739px){.G,.K .G{grid-template-columns:128px 1fr;column-gap:18px;grid-template-rows:auto auto auto}.G img,.K .G img{width:128px;grid-row:1}.G .hd{align-self:center}.p1 .t{font-size:1.5em}.p2 .t{font-size:1.25em}.p3 .t{font-size:1.1em}.G .s{font-size:.95em}.G .d,.G .tb,.K .G .d{grid-column:1/3}.G .d{padding:18px 0 14px}.K .G{padding:16px}.K .G .d{padding:14px 0 0}.st,.st.n6{grid-template-columns:1fr 1fr}.dc{grid-template-columns:1fr}.dc .di+.di tr:first-child td{border-top:0!important}.tb th,.tb td{padding:7px 8px!important}}
@container bk (max-width:479px){.G{grid-template-columns:112px 1fr;column-gap:14px}.G img{width:112px}.p1 .t{font-size:1.35em}.p2 .t{font-size:1.15em}.p3 .t{font-size:1em}.G .s{font-size:.9em;line-height:1.3}.G .a{font-size:.9em}.tb,.tb tbody{display:block}.tb tr{display:grid!important;grid-template:auto auto/1fr 1fr;grid-auto-flow:column}.tb th,.tb td{width:auto;white-space:normal;padding:0 10px!important}.tb th{background:none;font-size:.88em;opacity:.75;border-bottom:0!important;padding-top:7px!important}.tb td{border-top:0!important;padding-bottom:7px!important}.tb tr+tr th{border-top:0!important}.tb td:last-child,.tb th:nth-of-type(2){border-left:0!important}}.wrap{container:bk/inline-size}#mdbook-sidebar{display:none}.page-wrapper{transform:none!important;margin-inline-start:0!important}
'''
def page(s,inner,th='light',w=None):
    b=re.sub(r'<script[\s\S]*?</script>','',open(f'{S}/p-{s}').read())
    b=re.sub(r'<head>',f'<head><base href="https://dawnbook.belajarcarabelajar.com/books/{s}/">',b,count=1); b=re.sub(r'<html([^>]*)class="[^"]*"',rf'<html\1class="{th}"',b,count=1)
    return b.replace('<main>','<main><div class="wrap">'+inner+'</div>'+('<style>.wrap{width:%dpx}</style>'%w if w else ''),1).replace('</head>',F+'<style>'+CSS+'</style></head>',1)
st='filosofi-stoikisme'
for n,fn in [('A',A),('B',B),('C',C)]: open(f'{S}/m6-{n}.html','w').write(page(st,fn(M[st])))
open(f'{S}/m6-navy.html','w').write(page(st,C(M[st]),'navy').replace('<body','<body data-x',1))
js='''<script>addEventListener('load',()=>document.fonts.ready.then(()=>{document.title='R'+JSON.stringify([...document.querySelectorAll('.G')].map(b=>{const r=q=>b.querySelector(q).getBoundingClientRect(),l=b.querySelector('.tb')?r('.tb'):r('.d');const cs=[...b.querySelectorAll('th,td')].some(c=>c.scrollWidth>c.clientWidth+1);return [b.querySelector('.t').textContent.slice(0,28),Math.round(r('img').height),Math.round(l.bottom-r('.hd').top),Math.round(l.right-b.getBoundingClientRect().right),cs?1:0,Math.round(b.getBoundingClientRect().width),Math.round(r('.hd').height)]}))}))</script>'''
for n,fn in [('A',A),('B',B)]: open(f'{S}/m6-all{n}.html','w').write(page(st,''.join(fn(m) for m in M.values())).replace('</body>',js+'</body>'))

open(f'{S}/m8-hp.html','w').write(page(st,C(M[st]),'light',335))
open(f'{S}/m8-hpl.html','w').write(page(L if (L:=max(M,key=lambda s:len(M[s]['title']))) else st,C(M[L]),'light',335))
