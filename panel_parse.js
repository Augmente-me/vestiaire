/* Lecture des PDF PANEL Pôle Premium dans la page (port du parseur Python validé).
   Entrée : lignes de texte reconstruites par pdf.js (cellules séparées par deux espaces). */
const PanelParse=(()=>{
const N='-?\\d{1,3}(?: \\d{3})*(?:,\\d+)?', NT='-?\\d{1,3}(?:\\u2009\\d{3})*(?:,\\d+)?', ND='non disponible';
const f=s=>parseFloat(String(s).replace(/[  €%]/g,'').replace(',','.'));
const clean=t=>t.replace(/ /g,' ').replace(/ /g,' ');
const norm=l=>l.replace(/\s+/g,' ').trim();
const day=t=>{const m=t.match(/Indicateurs de performance du (\d\d)\/(\d\d)\/(\d\d)/);if(!m)throw new Error('date du rapport introuvable');return new Date(Date.UTC(2000+ +m[3],+m[2]-1,+m[1]))};
const KEYS=['ca','ca1','pca','eca','v','v1','pv','ev','tt','tt1','ptt','ett','iv','iv1','piv','eiv','pm','pm1','ppm','epm','obj','rea','d'];
const ROWP=`(X) € (X) € (X)% (X)% (X) (X) (X)% (X)% (X)% (X)% (X)% (X)% (X) (X) (X)% (X)% (X) € (X) € (X)% (X)% (X) € (X)% (X) pts`;
const ROWT=new RegExp(ROWP.replace(/X/g,NT));
function agg(line){let t=line;for(let i=0;i<3;i++)t=t.replace(/(^|[^\d,])(\d{1,3}(?: \d{3})*) (\d{3})(?![\d,])/g,'$1$2 $3');
 const s=t.replace(/[ \t\r\n ]+/g,' ');const m=s.match(ROWT);if(!m)return null;const d={};KEYS.forEach((k,i)=>d[k]=f(m[i+1]));d._l=norm(line);return d}
const aggl=(part,full)=>{const d=agg(part);if(d)d._l=norm(full);return d};
function regions(L){const i=L.findIndex(l=>l.startsWith('Régions'));if(i<0)throw new Error('tableau des régions introuvable');const out={};
 for(const l of L.slice(i+1)){if(l.startsWith('TOTAL Réseau'))return [out,aggl(l.replace(/^TOTAL Réseau\s+\d+\s+\d+\s+\d+\s+/,''),l)];
  const m=l.match(/^([A-Z][A-Z'\/ -]+?)\s{2,}\d+\s+\d+\s+\d+\s+(.*)/);if(m&&agg(m[2]))out[m[1].trim()]=aggl(m[2],l)}throw new Error('total réseau introuvable')}
function brandFrance(L){const i=L.findIndex(l=>l.trim()==='TOTAL Réseau par enseigne');const out={};
 for(const l of L.slice(i+1,i+8)){const m=l.match(/^\s*(MORGAN|CAROLL)\s+\d+\s+\d+\s+\d+\s+(.*)/);if(m)out[m[1]]=aggl(m[2],l)}return out}
function brandRegions(L){const out={MORGAN:{},CAROLL:{}};L.forEach((l,i)=>{const m=l.match(/^\s*TOTAL Réseau (.+?) par enseigne/);if(!m)return;
 for(const l2 of L.slice(i+1,i+8)){const mm=l2.match(/^\s*(MORGAN|CAROLL)\s+(?:\d+\s+){2,3}?(\d{1,3}(?: \d{3})* € .*)/);if(mm&&agg(mm[2]))out[mm[1]][m[1].trim()]=aggl(mm[2],l2)}});return out}
function store(l,D){l=clean(l);
 const m=l.match(/^\s*(Morgan|Caroll)\s+(?:CENTRE\s+)?(\d[\d ]*?)\s([A-Z][A-Z0-9 '\/-]+?)\s{2,}(A|S)\s+(\d\d)\/(\d\d)\/(\d\d)\s+(\d)\s+(\d)\s+(.*)$/);if(!m)return null;
 const brand=m[1],code=m[2].replace(/ /g,''),name=m[3].trim();if(name.startsWith('ZZ'))return null;
 const yy=+m[7],opening=new Date(Date.UTC(yy<50?2000+yy:1900+yy,+m[6]-1,+m[5])),cdg=+m[8];
 let s=m[10].replace(/\s+/g,' ').replace(/^\d+ \d+ /,'').replace(/(\d)€/g,'$1 €');
 const r={_l:norm(l),brand,code,name,opening,cdg};
 const end=s.match(new RegExp(`(${N}) € (${N})%(?: (${N}) pts)?$`));if(!end)throw new Error('ligne magasin illisible : '+name);
 r.obj=f(end[1]);r.rea=f(end[2]);r.d=end[3]!=null?f(end[3]):null;s=s.slice(0,end.index).trim();
 const pmb=s.match(new RegExp(`(${N}) € (${N}) € (${N})%(?: (${N})%)?$`));
 if(pmb){r.pm=f(pmb[1]);r.pm1=f(pmb[2]);r.ppm=f(pmb[3]);r.epm=pmb[4]!=null?f(pmb[4]):null;s=s.slice(0,pmb.index).trim()}
 const ivb=s.match(new RegExp(`(\\d+,\\d\\d) (\\d+,\\d\\d) (${N})%(?: (${N})%)?$`));
 if(ivb){r.iv=f(ivb[1]);r.iv1=f(ivb[2]);r.piv=f(ivb[3]);r.eiv=ivb[4]!=null?f(ivb[4]):null;s=s.slice(0,ivb.index).trim()}
 const cab=s.match(new RegExp(`(${N}) € (${N}) € (${N})%(?: (${N})%)?`));if(!cab)throw new Error('CA illisible : '+name);
 r.ca=f(cab[1]);r.ca1=f(cab[2]);r.pca=f(cab[3]);r.eca=cab[4]!=null?f(cab[4]):null;
 const mid=s.slice(cab.index+cab[0].length).split(/\s+/).filter(Boolean),pcts=mid.filter(x=>x.includes('%')).map(f),ints=mid.filter(x=>!x.includes('%')),ints2=[];
 for(const x of ints){if(ints2.length&&x.length===3&&ints2[ints2.length-1].length<=3&&ints.length>2)ints2[ints2.length-1]+=x;else ints2.push(x)}
 let v=null,v1=null;if(ints2.length===2){v=+ints2[0];v1=+ints2[1]}else if(ints2.length===1)v1=+ints2[0];
 r.v=v;r.v1=v1||0;r.ev=r.tt=r.ett=null;r.pv=r.tt1=r.ptt=0;
 if(v&&v1){if(pcts.length>=6)[r.pv,r.ev,r.tt,r.tt1,r.ptt,r.ett]=pcts;else if(pcts.length===4)[r.pv,r.tt,r.tt1,r.ptt]=pcts}
 else if(v)r.tt=pcts.length>1?pcts[1]:null;
 r.new=(D-opening)/864e5<365;r.corner=name.startsWith('PR ');r.hors_panel=cdg===0&&!r.new;
 if(r.new)r.eca=r.eiv=r.epm=r.ev=r.ett=null;return r}
function bisTotals(L){const tot={},k=L.findIndex(l=>l.trim()==='TOTAL Réseau par enseigne');
 for(const l of L.slice(k,k+8)){const m=l.match(/^\s*(MORGAN|CAROLL)\s+\d+\s+\d+\s+\d+\s+(.*)/);if(m)tot[m[1]]=aggl(m[2],l)}
 const t=L.find(l=>l.startsWith('TOTAL Réseau'));tot.TOTAL=aggl(t.replace(/^TOTAL Réseau\s+\d+\s+\d+\s+\d+\s+/,''),t);return tot}
function fr(x,dec,unit='',sign=false){let s=Math.abs(x).toFixed(dec).replace('.',',');const [a,b]=s.split(',');s=a.replace(/\B(?=(\d{3})+(?!\d))/g,' ')+(b!=null?','+b:'');
 if(x<0&&+Math.abs(x).toFixed(dec)!==0)s='-'+s;else if(sign&&x>0)s='+'+s;return s+unit}
function fmt(d,isnew=false){const g=k=>d[k],o={};
 o.ca=fr(g('ca'),0,' €');o.eca=g('eca')==null?ND:fr(g('eca'),1,' %',true);
 const cnt=g('v')!=null&&g('v')!==0;o.v=cnt?fr(g('v'),0):ND;
 o.ev=cnt&&g('ev')!=null?fr(g('ev'),1,' %',true):ND;o.tt=cnt&&g('tt')!=null?fr(g('tt'),1,' %'):ND;o.ett=cnt&&g('ett')!=null?fr(g('ett'),1,' %',true):ND;
 const ivok=g('iv')!=null&&g('iv')!==0;o.iv=ivok?fr(g('iv'),2):ND;o.eiv=ivok&&g('eiv')!=null?fr(g('eiv'),1,' %',true):ND;
 o.pm=ivok?fr(g('pm'),1,' €'):ND;o.epm=ivok&&g('epm')!=null?fr(g('epm'),1,' %',true):ND;
 o.obj=fr(g('obj'),0,' €');o.rea=fr(g('rea'),1,' %');
 o.d=g('d')==null||(isnew&&g('eca')==null)?ND:fr(g('d'),1,' pts',true);
 o.oldca=g('ca1')?fr(g('ca1'),0,' €'):'0€';o.prog=g('pca')!=null?fr(g('pca'),1,'%'):ND;
 o.oldv=fr(g('v1')||0,0);o.progv=fr(g('pv')||0,1,'%');o.oldtt=fr(g('tt1')||0,1,'%');o.progtt=fr(g('ptt')||0,1,'%');
 if(!ivok&&g('iv1')==null){o.oldiv=o.progiv=o.oldpm=o.progpm=ND}
 else{o.oldiv=fr(g('iv1')||0,2);o.progiv=fr(g('piv')||0,1,'%');o.oldpm=fr(g('pm1')||0,1,' €');o.progpm=fr(g('ppm')||0,1,'%')}return o}
const pad=n=>String(n).padStart(2,'0');
function sname(s){if(s.new)return `${s.name} (ouv. ${pad(s.opening.getUTCDate())}/${pad(s.opening.getUTCMonth()+1)}/${pad(s.opening.getUTCFullYear()%100)})`;
 if(s.corner)return s.hors_panel?`${s.name} (corner, hors panel)`:`${s.name} (corner)`;return s.name}
const tidy=n=>n.replace(/\s+/g,' ').trim().replace(/^TOURS LES ATLANTES CARREF\w*$/,'TOURS LES ATLANTES');
/* res, bis : tableaux de lignes de texte des deux PDF */
function build(res,bis){
 res=res.map(clean);bis=bis.map(clean);
 const tJ=res.join('\n'),bJ=bis.join('\n');
 /* le PANEL Réseau (FR + LU, ~65 pages) est bien plus long que le PANEL Centre Bis (~18 pages) : l'ordre de sélection importe peu */
 if(bis.length>res.length)return build(bis,res);
 if(!tJ.includes('TOTAL Réseau CENTRE par enseigne')||!/Réseau POLE PREMIUM\s+FR\s+LU/.test(tJ))throw new Error('Le PDF « PANEL Réseau POLE PREMIUM VEILLE vs N-1 » est introuvable parmi les deux fichiers.');
 if(!bJ.includes('TOP 30 Réseau')||/Réseau POLE PREMIUM\s+FR\s+LU/.test(bJ))throw new Error('Le PDF « PANEL CENTRE BIS POLE PREMIUM VEILLE vs N-1 » est introuvable parmi les deux fichiers.');
 const D=day(tJ);if(+day(bJ)!==+D)throw new Error('Les deux PDF ne sont pas du même jour.');
 const cmp=(tJ.match(/comparés à la période du (\d\d\/\d\d\/\d\d)/)||[])[1]||'';
 const i=res.findIndex(l=>l.trim()==='CENTRE'),j=res.findIndex((l,k)=>k>i&&l.includes('TOTAL Réseau CENTRE par enseigne'));
 const STR=res.slice(i,j).map(l=>store(l,D)).filter(Boolean);
 const ib=bis.findIndex(l=>l.includes('TOP 30 Réseau'));const BST=bis.slice(ib,ib+60).map(l=>store(l,D)).filter(Boolean);
 const [REG,FRT]=regions(res),BF=brandFrance(res),BR=brandRegions(res),BT=bisTotals(bis);
 const EX=['OUTLET'],arec=(name,brand,d)=>Object.assign({name,brand},fmt(d),{_l:d._l});
 const srec=s=>Object.assign({name:tidy(sname(s)),brand:s.brand},fmt(s,s.new),{_l:s._l});
 const out={regions:Object.entries(REG).filter(([n])=>!EX.includes(n)).map(([n,d])=>arec(n,'Pôle Premium',d)),
  regions_caroll:Object.entries(BR.CAROLL).filter(([n])=>!EX.includes(n)).map(([n,d])=>arec(n,'Caroll',d)),
  regions_morgan:Object.entries(BR.MORGAN).filter(([n])=>!EX.includes(n)).map(([n,d])=>arec(n,'Morgan',d)),
  stores:STR.map(srec),bis_stores:BST.map(srec),bis_all:[arec('Centre Bis','Pôle Premium',BT.TOTAL)],
  bis_totals:[arec('TOTAL CAROLL CENTRE BIS','Caroll',BT.CAROLL),arec('TOTAL MORGAN CENTRE BIS','Morgan',BT.MORGAN)],
  france:[arec('FRANCE (FR LU)','Pôle Premium',FRT)],brand_france:[arec('Caroll France','Caroll',BF.CAROLL),arec('Morgan France','Morgan',BF.MORGAN)]};
 /* contrôles bloquants */
 const sum=a=>a.reduce((x,y)=>x+y,0),errs=[],tol=n=>n/2+0.5,chk=(a,b,n,m)=>{const d=a-b;if(Math.abs(d)>tol(n))errs.push(m+' (écart '+Math.round(d)+' €)')};
 chk(sum(Object.values(REG).map(d=>d.ca)),FRT.ca,Object.keys(REG).length,'la somme des régions ne fait pas le total France');
 chk(sum(STR.map(s=>s.ca)),REG.CENTRE.ca,STR.length,'la somme des magasins ne fait pas le total Centre');
 chk(sum(Object.values(BR.CAROLL).map(d=>d.ca)),BF.CAROLL.ca,Object.keys(BR.CAROLL).length,'régions Caroll ≠ Caroll France');
 chk(sum(Object.values(BR.MORGAN).map(d=>d.ca)),BF.MORGAN.ca,Object.keys(BR.MORGAN).length,'régions Morgan ≠ Morgan France');
 const bad=[];for(const [g,rows] of Object.entries(out))for(const r of rows){const line=' '+r._l.replace(/(\d)€/g,'$1 €')+' ';
  for(const [k,v] of Object.entries(r)){if(['name','brand','_l'].includes(k)||v===ND||['0','0,0%','0,00','0,0 €','0€'].includes(v))continue;
   const t=v.replace('+','').replace(' %','%');const re=new RegExp('(^|[^\\d,])'+t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\d,])');if(!re.test(line))bad.push(r.name+' · '+k)}
  delete r._l}
 if(bad.length)errs.push(bad.length+' valeur(s) non retrouvée(s) dans le PDF ('+bad.slice(0,3).join(', ')+')');
 if(errs.length)throw new Error('Contrôles en échec : '+errs.join(' ; '));
 return {date:D,cmp,data:out}}
/* reconstruction des lignes depuis pdf.js (une cellule = un élément de texte) */
async function linesFromPdf(pdfjsLib,buf){const doc=await pdfjsLib.getDocument({data:buf}).promise,lines=[];
 for(let p=1;p<=doc.numPages;p++){const tc=await (await doc.getPage(p)).getTextContent();
  const it=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],y:i.transform[5]})).sort((a,b)=>b.y-a.y||a.x-b.x);
  const rows=[];for(const i of it){const r=rows.find(r=>Math.abs(r.y-i.y)<1.6);if(r)r.items.push(i);else rows.push({y:i.y,items:[i]})}
  rows.sort((a,b)=>b.y-a.y);for(const r of rows)lines.push(r.items.sort((a,b)=>a.x-b.x).map(i=>i.s).join('  '))}
 return lines}
return {build,linesFromPdf}})();
if(typeof module!=='undefined')module.exports=PanelParse;
