// Tests dashboard v20.7 patch E2 (sessie 114, CEO-GO 29-11-2026 14:33) — het keuzeveld op Vrijdag.
// Draaien: node tests/test_keuze_v20_7.js <bestand.html>
// Voorbeeldpositie PUT 5500 × 100, premie 2,00, kas € 400.000 (instap vr 23-10, afrekening vr 30-10): geen echte positie of kas
// (dit bestand staat in de openbare repo). De VSTOXX-sloten zijn openbare marktdata. Oefenweek; Bewaar schrijft daar niets.
const fs=require('fs'),{JSDOM}=require('jsdom');
const BESTAND=process.argv[2]||'eurostoxx50_dashboard_v20_7.html';
const HTML=fs.readFileSync(BESTAND,'utf8');
let ok=0,fout=0;const F=[];
function t(naam,cond,extra){if(cond)ok++;else{fout++;F.push(naam+(extra!==undefined?' → '+JSON.stringify(extra).slice(0,300):''))}}
const tik=(ms=0)=>new Promise(r=>setTimeout(r,ms));
const POS={K:5500,n:100,premie:2.0,instap:6047,slot:6068.22,vslot:21.9152,kasApp:400000,datum:new Date(2026,9,23),v1625:22.957,kasDatum:'2026-10-23'};
const SLOTEN={'2026-10-12':18.6553,'2026-10-13':18.6678,'2026-10-14':18.1131,'2026-10-15':18.6149,'2026-10-16':17.219,'2026-10-19':18.8999,'2026-10-20':19.2305,
 '2026-10-21':18.0741,'2026-10-22':20.414,'2026-10-23':21.9152,'2026-10-26':20.4496,'2026-10-27':20.4253,'2026-10-28':20.2986,'2026-10-29':19.2245};
// vr 30-10: laagste slot 16-10 = 17,219 → grens 22,38; VSTOXX 16:25 22,957 = sprong (spelregel 60%); 21,0 = geen sprong (75%)
async function open(opts){
 const o=Object.assign({klok:new Date(2026,9,30,18,40),rt:null},opts||{});
 const st={nu:o.klok.getTime()};const log=[];
 const dom=new JSDOM(HTML,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://sven50xx.github.io/eurostoxx-dasboard/x.html',
  beforeParse(w){
   const RD=w.Date;class FD extends RD{constructor(...a){if(a.length===0)super(st.nu);else super(...a)}static now(){return st.nu}}w.Date=FD;
   w.OESX_TEST_START='0210';w.OESX_TEST_POS=Object.assign({},POS,{datum:new FD(2026,9,23)});w.OESX_TEST_TIMEOUT=500;w.scrollTo=()=>{};
   if(o.rt)w.localStorage.setItem('oesx_rekentool_v12',JSON.stringify(o.rt));
   w.fetch=async(url)=>{const u=decodeURIComponent(String(url));log.push(u);
    const j=(x,s=200)=>({ok:s<300,status:s,json:async()=>x,text:async()=>JSON.stringify(x)});
    if(u.includes('vstoxx_dagkoersen')&&u.includes('datum=gte.')){const v=(u.match(/gte\.([\d-]+)/)||[])[1],tt=(u.match(/lt\.([\d-]+)/)||[])[1];
     return j(Object.keys(SLOTEN).filter(d=>d>=v&&d<tt).sort().reverse().map(d=>({datum:d,vstoxx_slot:SLOTEN[d]})))}
    return j([]);};
  }});
 const w=dom.window;await tik(30);w.tab('vrijdag');await tik(40);
 return{w,$:id=>w.document.getElementById(id),log,st,dom,
  typ(id,val){const e=w.document.getElementById(id);e.value=val;e.dispatchEvent(new w.Event('input'))},
  kies(val){const e=w.document.getElementById('vr-keuze');e.value=val;e.dispatchEvent(new w.Event('change'))}};
}
async function vulAlles(v,marge,v1625){
 const vul={'vr-slot':'6.064,8','vr-vslot':'22,0907','vr-instap':'6.047','vr-v1625':v1625||'22,957','vr-strike':'5500','vr-n':'100','vr-prem':'2,00','vr-marge':marge,'vr-kas':'400.000,00'};
 for(const id in vul)v.typ(id,vul[id]);await tik(40);v.w.vrBereken();await tik(10);
}
const wk=v=>v.$('vr-week').textContent;
const RT=(keuze,uur)=>({p:keuze==='999-75'?999:99,keuze,toggle:'put',koers:'6.047',vstoxx:'22,957',kas:'400000',tijdstip:new Date(2026,9,uur[0],uur[1],uur[2]).toISOString()});
(async()=>{
 // ---------- Q1: het veld ----------
 {const v=await open();
  const opties=[...v.$('vr-keuze').options].map(o=>o.value+'='+o.textContent);
  t('Q1 drie keuzes in de goede volgorde',opties.join('|')==='99-40=Defensief · P99 · 40%|99-75=Standaard · P99 · 75% ★|999-75=P99,9 · 75%',opties);
  t('Q1 start op Standaard',v.$('vr-keuze').value==='99-75');
  t('Q1 zonder rekentool geen hulptekst',v.$('vr-keuze-h').textContent==='',v.$('vr-keuze-h').textContent);
  t('Q1 label',v.w.document.querySelector('label[for="vr-keuze"]').textContent==='Keuze');
  v.w.close()}
 // ---------- Q2: voorgevuld uit de rekentool van de instapvrijdag ----------
 {const v=await open({rt:RT('99-40',[30,16,26])});
  t('Q2 keuze uit de rekentool',v.$('vr-keuze').value==='99-40',v.$('vr-keuze').value);
  t('Q2 hulptekst',v.$('vr-keuze-h').textContent==='uit de rekentool, 16:26 · klopt dit?',v.$('vr-keuze-h').textContent);
  t('Q2 instapkoers ook (zoals altijd)',v.$('vr-instap').value==='6.047');
  // Q4: zelf kiezen wint, ook na een nieuwe teken-ronde
  v.kies('999-75');v.st.nu+=120000;v.w.tekenVrijdag();await tik(20);
  t('Q4 eigen keuze blijft',v.$('vr-keuze').value==='999-75',v.$('vr-keuze').value);
  t('Q4 geen rekentool-tekst meer',v.$('vr-keuze-h').textContent==='',v.$('vr-keuze-h').textContent);
  v.w.close()}
 {const v=await open({rt:RT('99-40',[29,16,26])});
  t('Q3 rekentool van een andere dag: Standaard',v.$('vr-keuze').value==='99-75'&&v.$('vr-keuze-h').textContent==='',[v.$('vr-keuze').value,v.$('vr-keuze-h').textContent]);
  v.w.close()}
 {const v=await open({rt:{p:98,toggle:'put',koers:'6.047',vstoxx:'22,957',tijdstip:new Date(2026,9,30,16,26).toISOString()}});
  t('Q3b oude rekentool (geen keuze): Standaard',v.$('vr-keuze').value==='99-75'&&v.$('vr-keuze-h').textContent==='',[v.$('vr-keuze').value]);
  v.w.close()}
 // ---------- Q5: de controle rekent met de norm van je keuze ----------
 {const v=await open();await vulAlles(v,'45');
  t('Q5 sloten gelezen (routebewijs)',wk(v).includes('Sprong')&&wk(v).includes('ja · hooguit 60% marge'),wk(v).slice(0,500));
  t('Q5 Standaard 45%: niet boven de norm',!wk(v).includes('boven de norm'),wk(v));
  v.kies('99-40');await tik(10);
  t('Q5 Defensief: hooguit 40% (Defensief)',wk(v).includes('ja · hooguit 40% marge (Defensief)'),wk(v).slice(0,500));
  t('Q5 Defensief 45%: boven de norm van 40% (Defensief)',wk(v).includes('45,0% · boven de norm van 40% (Defensief)'),wk(v));
  v.typ('vr-marge','65');await tik(10);v.kies('99-75');await tik(10);
  t('Q5 Standaard 65%: boven de norm van 60% (sprong)',wk(v).includes('65,0% · boven de norm van 60% (sprong)')&&!wk(v).includes('Defensief'),wk(v));
  v.kies('999-75');await tik(10);
  t('Q5 P99,9 65%: boven de norm van 60% (sprong)',wk(v).includes('65,0% · boven de norm van 60% (sprong)'),wk(v));
  v.w.close()}
 {const v=await open();await vulAlles(v,'72','21');
  t('Q5b geen sprong, Standaard 72%: hooguit 75%, niet boven',wk(v).includes('nee · hooguit 75% marge')&&!wk(v).includes('boven de norm'),wk(v).slice(0,500));
  v.kies('99-40');await tik(10);
  t('Q5b geen sprong, Defensief 72%: boven de norm van 40% (Defensief)',wk(v).includes('nee · hooguit 40% marge (Defensief)')&&wk(v).includes('72,0% · boven de norm van 40% (Defensief)'),wk(v));
  v.w.close()}
 // ---------- Q6: Bewaar zet de keuze in posities.profiel ----------
 for(const [k,pr] of [['99-40','P99-40'],['99-75','P99-75'],['999-75','P999-75']]){
  const v=await open();await vulAlles(v,'45');v.kies(k);await tik(10);
  const c=v.w.vrBereken();
  t('Q6 '+k+' positie draagt de keuze',c.ok&&c.positie.keuze===k,[c.ok,c.positie&&c.positie.keuze]);
  v.w.OESX_TEST_KLOK=new Date(2026,9,30,18,40).toISOString();
  v.w.sbMetLogin=async()=>[];v.w.sbFetch=async()=>[];v.w.yahooHaalJson=async()=>({});
  v.w.yahooWeek=()=>({open:6000,close:6064.8,high:6100,low:5990,dagen:[]});
  let plan=null,fout=null;try{plan=await v.w.maakSchrijfplan(c.positie)}catch(e){fout=e.message}
  t('Q6 '+k+' → profiel '+pr,plan&&plan.positie.profiel===pr,fout||(plan&&plan.positie.profiel));
  v.w.close()}
 // ---------- Q7: lezen uit de database ----------
 {const v=await open();
  const rij=pr=>({datum:'23-10-2026',put_strike:5500,contracten:100,put_premie:2,ref_koers:6047,vstoxx_instap:22.957,margin_instap:59.9,ref_vrijdag:6068.22,profiel:pr});
  for(const [pr,k] of [['P99-40','99-40'],['P99-75','99-75'],['P999-75','999-75'],[null,'99-75'],['onzin','99-75']])
   t('Q7 profiel '+pr+' → '+k,v.w.rijNaarPositie(rij(pr),null).keuze===k,v.w.rijNaarPositie(rij(pr),null).keuze);
  v.w.close()}
 // ---------- Q8: Aanpassen houdt de bewaarde keuze ----------
 {const v=await open({klok:new Date(2026,9,23,18,40),rt:RT('99-75',[23,16,26])});
  v.w.zetPositie(Object.assign({},POS,{keuze:'999-75'}));v.w.vrVulVanPositie();v.w.tekenVrijdag();await tik(20);
  t('Q8 bewaarde keuze in het veld',v.$('vr-keuze').value==='999-75',v.$('vr-keuze').value);
  v.w.vrVoorvullen();await tik(5);
  t('Q8 rekentool overschrijft de bewaarde keuze niet',v.$('vr-keuze').value==='999-75',v.$('vr-keuze').value);
  v.w.close()}
 // ---------- Q9: na Bewaar (oefenweek) weer Standaard; oefenknop = Standaard ----------
 {const v=await open();await vulAlles(v,'45');v.kies('99-40');await tik(10);
  v.$('vr-bewaar').click();await tik(800);
  t('Q9 bewaard (oefenweek)',v.$('vr-klaar').style.display==='',v.$('vr-klaar').style.display);
  t('Q9 keuze terug op Standaard',v.$('vr-keuze').value==='99-75',v.$('vr-keuze').value);
  v.w.close()}
 {const v=await open({rt:RT('99-40',[30,16,26])});
  v.$('vr-oefen-vul').click();await tik(10);
  t('Q9b oefenknop: Standaard',v.$('vr-keuze').value==='99-75',v.$('vr-keuze').value);
  v.w.close()}
 // ---------- Q10: weekpagina ----------
 {const v=await open();const wp=v.$('v-week')?v.w.document.body.textContent:'';
  t('Q10 weekpagina-zin',wp.includes('Anders: alleen een PUT, met jouw keuze (Defensief P99 · 40%, Standaard P99 · 75% of P99,9 · 75%); na een sprong (VSTOXX om 16:25 op of boven 1,30 × het laagste VSTOXX-slot van de 10 beursdagen ervoor) hooguit 60% (bij Defensief blijft het 40%).'));
  t('Q10 oude zin weg',!wp.includes('Anders: P99, alleen een PUT, hooguit 75% marge'));
  v.w.close()}
 console.log(ok+'/'+(ok+fout)+' tests geslaagd');
 if(fout){F.forEach(f=>console.log(f));process.exit(1)}
})().catch(e=>{console.error('FOUT',e);process.exit(2)});
