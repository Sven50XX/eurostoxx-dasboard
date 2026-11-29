// Tests v20.7 patch C (bug #115, CEO-GO zo 29-11-2026): margenoemer zoals Saxo en "Saxo sluit tot ± 90%".
// Draaien: node tests/test_marge_v20_7.js <bestand.html>
// Voorbeeldposities: geen echte positie of kas (dit bestand staat in de openbare repo).
const fs=require('fs'),{JSDOM}=require('jsdom');
const BESTAND=process.argv[2]||'eurostoxx50_dashboard_v20_7.html';
const HTML=fs.readFileSync(BESTAND,'utf8');
let ok=0,fout=0;const F=[];
function t(naam,cond,extra){if(cond)ok++;else{fout++;F.push(naam+(extra!==undefined?' → '+JSON.stringify(extra):''))}}
const tik=(ms=0)=>new Promise(r=>setTimeout(r,ms));
const POS={K:5500,n:100,premie:2.0,instap:6047,slot:6068.22,vslot:21.9152,kasApp:400000,datum:new Date(2026,9,23),v1625:22.957,kasDatum:'2026-10-23'};
// Eigen rekenkern van de toets (niet uit het dashboard gelezen): zelfde formules als Skill A §23.11.
const Nd=x=>{const z=Math.abs(x)/Math.SQRT2,u=1/(1+0.3275911*z);const y=1-(((((1.061405429*u-1.453152027)*u)+1.421413741)*u-0.284496736)*u+0.254829592)*u*Math.exp(-z*z);return x>=0?0.5*(1+y):0.5*(1-y)};
const owT=(S,v,K)=>{const T=3.77/365,s=v/100*(1+0.075*Math.abs(S-K)/S*100),sT=s*Math.sqrt(T),d1=(Math.log(S/K)+0.5*s*s*T)/sT,d2=d1-sT;return K*Nd(-d2)-S*Nd(-d1)};
const mpcT=(S,K)=>10*Math.max(0.05*K,K-0.8999*S);
async function open(){
 const st={nu:new Date(2026,9,27,20,41).getTime()};
 const dom=new JSDOM(HTML,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://sven50xx.github.io/eurostoxx-dasboard/x.html',
  beforeParse(w){
   const RD=w.Date;
   class FD extends RD{constructor(...a){if(a.length===0)super(st.nu);else super(...a)}static now(){return st.nu}}
   w.Date=FD;w.OESX_TEST_START='0210';w.OESX_TEST_POS=Object.assign({},POS,{datum:new FD(2026,9,23)});w.OESX_TEST_TIMEOUT=500;
   w.scrollTo=()=>{};
   w.fetch=async()=>({ok:true,status:200,text:async()=>'[]'});
  }});
 const w=dom.window;await tik(30);
 return{w,ev:x=>w.eval(x),$:id=>w.document.getElementById(id)};
}
(async()=>{
 const v=await open();
 // C1: noemer = kas uit de Saxo-app − € 1,11 per contract − waarde van de PUT's (model)
 {const S=5800,vv=25,K=5500,n=100,ka=400000;
  const verwacht=n*mpcT(S,K)/(ka-n*1.11-n*10*owT(S,vv,K));
  const m=v.ev('marge('+S+','+vv+')');
  t('C1 marge = n·onderpand ÷ (kas − n·1,11 − n·10·waarde)',Math.abs(m-verwacht)<1e-9,{m,verwacht});
  const oud=n*mpcT(S,K)/(Math.round(ka-(n*10*2-n*1.11))-n*10*owT(S,vv,K));
  t('C1 niet meer de oude noemer (kas min netto premie)',Math.abs(m-oud)>1e-6,{m,oud});}
 // C2: routebewijs: marge() leest ow() echt (override moet het getal veranderen)
 {const voor=v.ev('marge(6068.22,21.9152)');
  v.w.ow=()=>2.0;
  const na=v.ev('marge(6068.22,21.9152)');
  const verwacht=100*2750/(400000-111-2000);
  t('C2 override van ow() werkt (route)',Math.abs(voor-na)>1e-9,{voor,na});
  t('C2 bij waarde 2,00 en onderpand op de vloer: 100 × 2.750 ÷ (400.000 − 111 − 2.000)',Math.abs(na-verwacht)<1e-12,{na,verwacht});
  // C3: bij precies 125% sluit Saxo tot 90%: rest = floor(0,90 × noemer ÷ onderpand), dus ± 28% dicht
  let a=5501,b=6068.22;for(let i=0;i<80;i++){const m=(a+b)/2;if(v.ev('marge('+m+',30)')>=1.25)a=m;else b=m}
  const S125=(a+b)/2,mp=mpcT(S125,5500),no=400000-111-2000;
  const rst=v.ev('rest('+S125+',30)');
  t('C3 rest bij 125% = floor(0,90 × noemer ÷ onderpand)',rst===Math.floor(0.90*no/mp),{rst,verwacht:Math.floor(0.90*no/mp)});
  t('C3 bij 125% sluit Saxo ± 28% (28 of 29 van 100)',100-rst===28||100-rst===29,{sluit:100-rst});
  t('C3 marge na de sluiting op of onder 90%',rst*mp/no<=0.90+1e-12,{na:rst*mp/no});
  t('C3 één contract meer staan laten gaat boven 90%',(rst+1)*mp/no>0.90,{plus1:(rst+1)*mp/no});
  // C4: hogere marge → groter deel dicht
  let a2=5501,b2=6068.22;for(let i=0;i<80;i++){const m=(a2+b2)/2;if(v.ev('marge('+m+',30)')>=1.40)a2=m;else b2=m}
  const r140=v.ev('rest('+((a2+b2)/2)+',30)');
  t('C4 bij 140% sluit Saxo ± 36% (35 tot 37 van 100)',100-r140>=35&&100-r140<=37,{sluit:100-r140});
  // C5: noemer 0 of kleiner → niets blijft staan
  v.w.ow=()=>400;
  t('C5 noemer ≤ 0: rest 0',v.ev('rest(5600,30)')===0,v.ev('rest(5600,30)'));
  t('C5 noemer ≤ 0: marge oneindig',v.ev('marge(5600,30)')===Infinity);
 }
 // C6: kasMarge rekent hetzelfde als marge() (derde kernregel)
 {const v2=await open();
  const p=v2.ev('POS');
  const km=v2.ev('kasMarge(POS,POS.kasApp)'),m=v2.ev('marge(POS.slot,POS.vslot)');
  t('C6 kasMarge = marge op het slot',Math.abs(km-m)<1e-12,{km,m});
  const verwacht=p.n*mpcT(p.slot,p.K)/(p.kasApp-p.n*1.11-p.n*10*owT(p.slot,p.vslot,p.K));
  t('C6 kasMarge met de nieuwe noemer',Math.abs(km-verwacht)<1e-9,{km,verwacht});}
 // C7: teksten
 {const tx=v.ev("saxoTekst(29,71)");
  t('C7 saxoTekst noemt rond 90% en ± 28%',tx.includes('tot je marge rond 90% is')&&tx.includes('Bij 125% is dat ± 28% van je contracten'),tx);
  t('C7 saxoTekst met de aantallen',tx.endsWith('Dan: Saxo sluit ≈ 29 contracten, de andere ≈ 71 laat Saxo staan.'),tx);
  t('C7 geen "liquideert. Saxo sluit" meer',!HTML.includes("Saxo liquideert. Saxo sluit"));
  const w=v.$('wp-waarom');
  const zichtbaar=[...w.querySelectorAll('p,table,details')].filter(e=>!e.closest('[hidden]')).map(e=>e.textContent).join(' ');
  t('C7 uitklapper: geen "vijfde" meer zichtbaar',!zichtbaar.includes('vijfde'),zichtbaar.slice(0,300));
  t('C7 uitklapper: regel met 90% en 28%',zichtbaar.includes('tot je marge rond 90% is')&&zichtbaar.includes('± 28%'));
  t('C7 uitklapper: tabel 14 weken uit',v.$('wp-tab-vgl').hidden&&v.$('wp-t14').hidden);
  t('C7 uitklapper: voorbeeld Chinese beurscrash uit',v.$('wp-tab-vb').hidden);
  t('C7 uitklapper: zin over het opnieuw rekenen',zichtbaar.includes('De voorbeelden worden opnieuw gerekend'));
  t('C7 tabel 14 weken wordt nog gevuld (geen weeselement)',v.$('wp-t14-tab').innerHTML.length>0);
  t('C7 Vrijdag: uitleg verschil met de rekentool',HTML.includes('De rekentool rekende vóór je order: met de VSTOXX van 16:25, zijn advies en zonder je premie.'));
  t('C7 Vrijdag: oude zin weg',!HTML.includes('je kas min je netto premie, zoals de rekentool'));}
 console.log(ok+'/'+(ok+fout)+' tests geslaagd');
 if(fout){console.log(F.join('\n'));process.exit(1)}
 process.exit(0);
})().catch(e=>{console.log('CRASH',e);process.exit(2)});
