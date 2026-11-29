// Tests v20.7 patch D (sessie 114, CEO-GO 29-11-2026 14:03) — Vrijdag vult index- en VSTOXX-slot van de instapvrijdag uit de database.
// Draaien: node tests/test_vrslot_v20_7.js <bestand.html>
// Voorbeeldpositie PUT 5500 × 100, premie 2,00, kas € 400.000 (instap vr 23-10, afrekening vr 30-10): geen echte positie of kas
// (dit bestand staat in de openbare repo). Vaste klok per test, gestubde fetch per URL. Oefenweek + testhaak OESX_TEST_AVSLOT=true.
const fs=require('fs'),{JSDOM}=require('jsdom');
const BESTAND=process.argv[2]||'eurostoxx50_dashboard_v20_7.html';
const HTML=fs.readFileSync(BESTAND,'utf8');
let ok=0,fout=0;const F=[];
function t(naam,cond,extra){if(cond)ok++;else{fout++;F.push(naam+(extra!==undefined?' → '+JSON.stringify(extra):''))}}
const tik=(ms=0)=>new Promise(r=>setTimeout(r,ms));
const POS={K:5500,n:100,premie:2.0,instap:6047,slot:6068.22,vslot:21.9152,kasApp:400000,datum:new Date(2026,9,23),v1625:22.957,kasDatum:'2026-10-23'};
// rijen van de instapvrijdag vr 30-10 zoals de database ze teruggeeft (wintertijd: 16:56Z = 17:56 Amsterdam)
const RIJ_I={datum:'2026-10-30',index_slot:6064.8,bron:'Yahoo ^STOXX50E (chart-API, opgehaald door Claude vr 30-10 17:56, slot 17:30)',opgeslagen_op:'2026-10-30T16:56:27.8+00:00'};
const RIJ_V={datum:'2026-10-30',vstoxx_slot:22.2897,bron:'Opgave CEO (Börse-website, schermafdruk vr 30-10 17:50)',opgeslagen_op:'2026-10-30T16:56:28.8+00:00'};
const LINK='VSTOXX op Börse Frankfurt';
const NIET='Nog niet binnen (komt rond 18:30). Typ hem zelf of probeer later opnieuw.';
async function open(opts){
 const o=Object.assign({klok:new Date(2026,9,30,18,40),idx:[RIJ_I],vx:[RIJ_V],haak:true,fetchFout:false,vrijdag:true},opts||{});
 const log=[];const st={nu:o.klok.getTime()};
 const dom=new JSDOM(HTML,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://sven50xx.github.io/eurostoxx-dasboard/x.html',
  beforeParse(w){
   const RD=w.Date;
   class FD extends RD{constructor(...a){if(a.length===0)super(st.nu);else super(...a)}static now(){return st.nu}}
   w.Date=FD;
   w.OESX_TEST_START='0210';w.OESX_TEST_POS=Object.assign({},POS,{datum:new FD(2026,9,23)});
   if(o.haak)w.OESX_TEST_AVSLOT=true;w.OESX_TEST_TIMEOUT=500;
   w.scrollTo=()=>{};
   w.fetch=async(url,init)=>{log.push(String(url));
    const u=String(url);const json=(x,s=200)=>({ok:s<300,status:s,text:async()=>JSON.stringify(x),json:async()=>x});
    if(u.includes('index_dagkoersen')){if(o.fetchFout)return json({message:'stuk'},500);return json(typeof o.idx==='function'?o.idx():o.idx)}
    if(u.includes('vstoxx_dagkoersen')&&u.includes('datum=eq.')){if(o.fetchFout)return json({message:'stuk'},500);return json(typeof o.vx==='function'?o.vx():o.vx)}
    return json([]);
   };
  }});
 const w=dom.window;await tik(30);
 if(o.vrijdag){w.tab('vrijdag');await tik(30)}
 return{w,$:id=>w.document.getElementById(id),log,st,zet(d){st.nu=d.getTime()},dom,
  ververs:async()=>{w.tekenVrijdag();await tik(30)},
  typ:(id,val)=>{const e=w.document.getElementById(id);e.value=val;e.dispatchEvent(new w.Event('input'))}};
}
const h=(v,id)=>v.$(id+'-h').textContent;
const yahooGelezen=v=>v.log.some(u=>/yahoo/i.test(u));
(async()=>{
 // ---------- V1: vr 30-10 18:40, beide rijen → ingevuld, met de korte bron ----------
 {const v=await open();
  t('V1 Vrijdag staat open',v.$('vr-open').style.display==='',v.$('vr-open').style.display);
  t('V1 indexslot ingevuld',v.$('vr-slot').value==='6.064,8',v.$('vr-slot').value);
  t('V1 VSTOXX-slot exact',v.$('vr-vslot').value==='22,2897',v.$('vr-vslot').value);
  t('V1 bron index kort',h(v,'vr-slot')==='slot vr 30-10 · Yahoo',h(v,'vr-slot'));
  t('V1 bron VSTOXX kort + link',h(v,'vr-vslot')==='slot vr 30-10 · jouw opgave (Börse) · '+LINK,h(v,'vr-vslot'));
  t('V1 link blijft een link',!!v.$('vr-vslot-h').querySelector('a[href="https://live.deutsche-boerse.com/indices/euro-stoxx-50-volatility-vstoxx?mic=XFRA"]'));
  t('V1 query alleen de instapvrijdag',v.log.some(u=>u.includes('index_dagkoersen?select=datum,index_slot,bron,opgeslagen_op&datum=eq.2026-10-30'))&&v.log.some(u=>u.includes('vstoxx_dagkoersen?select=datum,vstoxx_slot,bron,opgeslagen_op&datum=eq.2026-10-30')),v.log);
  t('V1 geen Yahoo gelezen',!yahooGelezen(v),v.log);
  t('V1 geen "straks vanzelf van Yahoo"',!v.$('v-vrijdag').textContent.includes('straks vanzelf'));
  // V2: typen wint, ook na nieuwe teken-rondes
  v.typ('vr-slot','6100');v.st.nu+=120000;await v.ververs();
  t('V2 eigen invoer blijft',v.$('vr-slot').value==='6100',v.$('vr-slot').value);
  t('V2 label jouw invoer',h(v,'vr-slot')==='jouw invoer',h(v,'vr-slot'));
  t('V2 VSTOXX blijft uit de database',h(v,'vr-vslot').startsWith('slot vr 30-10 · '),h(v,'vr-vslot'));
  // V3: leegmaken blijft leeg
  v.typ('vr-vslot','');v.st.nu+=120000;await v.ververs();
  t('V3 leeg blijft leeg',v.$('vr-vslot').value==='',v.$('vr-vslot').value);
  t('V3 reden',h(v,'vr-vslot')==='je maakte het veld leeg · typ het slot · '+LINK,h(v,'vr-vslot'));
  v.w.close()}
 // ---------- V4: nog geen rij → leeg met de zin; komt hij binnen, dan na een minuut ingevuld ----------
 {let n=0;const v=await open({klok:new Date(2026,9,30,17,40),idx:()=>(++n<2?[]:[RIJ_I]),vx:()=>(n<2?[]:[RIJ_V])});
  t('V4 leeg',v.$('vr-slot').value===''&&v.$('vr-vslot').value==='',[v.$('vr-slot').value,v.$('vr-vslot').value]);
  t('V4 zin index',h(v,'vr-slot')===NIET,h(v,'vr-slot'));
  t('V4 zin VSTOXX + link',h(v,'vr-vslot')===NIET+' · '+LINK,h(v,'vr-vslot'));
  const voor=v.log.filter(u=>u.includes('index_dagkoersen')).length;
  v.st.nu+=30000;await v.ververs();
  t('V4 geen herhaling binnen een minuut',v.log.filter(u=>u.includes('index_dagkoersen')).length===voor);
  v.st.nu+=40000;await v.ververs();await tik(30);
  t('V4 na een minuut opnieuw en ingevuld',v.$('vr-slot').value==='6.064,8'&&v.$('vr-vslot').value==='22,2897',[v.$('vr-slot').value,v.$('vr-vslot').value]);
  t('V4 geen Yahoo gelezen',!yahooGelezen(v),v.log);
  v.w.close()}
 // ---------- V5: alleen de rij van donderdag → niets ----------
 {const v=await open({idx:[Object.assign({},RIJ_I,{datum:'2026-10-29',index_slot:6011.1})],vx:[Object.assign({},RIJ_V,{datum:'2026-10-29'})]});
  t('V5 nooit het slot van een andere dag',v.$('vr-slot').value===''&&v.$('vr-vslot').value==='',[v.$('vr-slot').value,v.$('vr-vslot').value]);
  t('V5 zin',h(v,'vr-slot')===NIET,h(v,'vr-slot'));
  v.w.close()}
 // ---------- V6: rij opgeslagen vóór 17:35 → niet gebruikt ----------
 {const v=await open({idx:[Object.assign({},RIJ_I,{opgeslagen_op:'2026-10-30T16:20:00+00:00'})]});
  t('V6 vroege rij niet gebruikt',v.$('vr-slot').value==='',v.$('vr-slot').value);
  t('V6 zin',h(v,'vr-slot')===NIET,h(v,'vr-slot'));
  t('V6 VSTOXX wel',v.$('vr-vslot').value==='22,2897',v.$('vr-vslot').value);
  v.w.close()}
 // ---------- V6b: lege of nul-waarde ----------
 {const v=await open({idx:[Object.assign({},RIJ_I,{index_slot:null})],vx:[Object.assign({},RIJ_V,{vstoxx_slot:0})]});
  t('V6b leeg/nul niet ingevuld',v.$('vr-slot').value===''&&v.$('vr-vslot').value==='',[v.$('vr-slot').value,v.$('vr-vslot').value]);
  v.w.close()}
 // ---------- V7: database stuk ----------
 {const v=await open({fetchFout:true});
  t('V7 leeg',v.$('vr-slot').value==='');
  t('V7 reden',h(v,'vr-slot')==='database niet bereikbaar · typ het slot zelf',h(v,'vr-slot'));
  t('V7 geen terugval op Yahoo',!yahooGelezen(v),v.log);
  v.w.close()}
 // ---------- V8: zaterdag 31-10 → nog steeds het slot van vr 30-10 ----------
 {const v=await open({klok:new Date(2026,9,31,10,0)});
  t('V8 zaterdag: rij van de instapvrijdag',v.log.some(u=>u.includes('index_dagkoersen')&&u.includes('datum=eq.2026-10-30'))&&!v.log.some(u=>u.includes('datum=eq.2026-10-31')),v.log);
  t('V8 zaterdag ingevuld',v.$('vr-slot').value==='6.064,8',v.$('vr-slot').value);
  t('V8 zaterdag bron',h(v,'vr-slot')==='slot vr 30-10 · Yahoo',h(v,'vr-slot'));
  v.w.close()}
 // ---------- V9: oefenweek zonder haak leest niets ----------
 {const v=await open({haak:false});
  t('V9 geen leesactie',!v.log.some(u=>u.includes('datum=eq.')),v.log);
  t('V9 leeg',v.$('vr-slot').value===''&&v.$('vr-vslot').value==='');
  t('V9 geen tekst onder het indexslot',h(v,'vr-slot')==='',h(v,'vr-slot'));
  t('V9 alleen de link onder het VSTOXX-slot',h(v,'vr-vslot')===LINK,h(v,'vr-vslot'));
  v.w.close()}
 // ---------- V10: geoefend moment (Vrijdag nog dicht, "doe alsof het 17:45 is") → niets uit de database ----------
 {const v=await open({klok:new Date(2026,9,30,15,0)});
  t('V10 vóór 17:30 dicht',v.$('vr-dicht').style.display==='',v.$('vr-dicht').style.display);
  v.$('vr-oefen-moment').click();await tik(30);
  t('V10 geoefend: open',v.$('vr-open').style.display==='',v.$('vr-open').style.display);
  t('V10 geoefend: geen leesactie',!v.log.some(u=>u.includes('datum=eq.')),v.log);
  t('V10 geoefend: leeg',v.$('vr-slot').value===''&&v.$('vr-vslot').value==='');
  t('V10 geoefend: geen tekst',h(v,'vr-slot')==='',h(v,'vr-slot'));
  v.w.close()}
 // ---------- V11: korte bronnamen ----------
 for(const [b,w] of [['Börse Frankfurt, opgehaald 2026-11-10 18:30','Börse Frankfurt'],['Börse Frankfurt (voorlopig), opgehaald 2026-11-09 18:30','Börse Frankfurt (voorlopig)'],
   ['yahoo','Yahoo'],['Dashboard-invoer CEO vr 27-11 (user_weeks id 141, 16:55 UTC), Börse-slot 17:30','jouw opgave (Börse)'],
   ['stoxx.com officiële V2TX-reeks','database'],['','database'],['<img src=x id=boef>','database']]){
  const v=await open({vx:[Object.assign({},RIJ_V,{bron:b})]});
  t('V11 bron "'+b.slice(0,24)+'" → '+w,h(v,'vr-vslot')==='slot vr 30-10 · '+w+' · '+LINK&&!v.w.document.getElementById('boef'),h(v,'vr-vslot'));
  v.w.close()}
 // ---------- V12: de controle "Je week" rekent met het ingevulde slot (oefenknop vult de rest) ----------
 {const v=await open();
  const vul={'vr-instap':'6.047','vr-v1625':'22,957','vr-strike':'5500','vr-n':'100','vr-prem':'2,00','vr-marge':'60','vr-kas':'400.000,00'};
  for(const id in vul)v.typ(id,vul[id]);await tik(20);
  t('V12 slot uit de database blijft na de andere velden',v.$('vr-slot').value==='6.064,8'&&h(v,'vr-slot')==='slot vr 30-10 · Yahoo',[v.$('vr-slot').value,h(v,'vr-slot')]);
  const wk=v.$('vr-week').textContent;
  t('V12 Je week compleet: PUT 5500 × 100',wk.includes('PUT 5500 × 100'),wk.slice(0,200));
  t('V12 drempel = VSTOXX-slot + 4 = 26,2897',wk.includes('26,2897')||wk.includes('26,29'),wk);
  v.w.close()}
 // ---------- V13: Aanpassen (vr 23-10, positie van die vrijdag al bewaard) → niets uit de database ----------
 {const v=await open({klok:new Date(2026,9,23,18,40),idx:[Object.assign({},RIJ_I,{datum:'2026-10-23',opgeslagen_op:'2026-10-23T16:56:00Z'})],vx:[Object.assign({},RIJ_V,{datum:'2026-10-23',opgeslagen_op:'2026-10-23T16:56:00Z'})]});
  t('V13 eerst "bewaard"',v.$('vr-klaar').style.display==='',v.$('vr-klaar').style.display);
  v.$('vr-aanpassen').click();await tik(30);
  t('V13 aanpassen: open',v.$('vr-open').style.display==='',v.$('vr-open').style.display);
  t('V13 aanpassen: geen leesactie',!v.log.some(u=>u.includes('datum=eq.')),v.log);
  t('V13 aanpassen: niets uit de database',v.$('vr-slot').value!=='6.064,8'&&v.$('vr-vslot').value!=='22,2897',[v.$('vr-slot').value,v.$('vr-vslot').value]);
  t('V13 aanpassen: geen databasetekst',!h(v,'vr-slot').startsWith('slot ')&&!h(v,'vr-slot').startsWith('Nog niet'),h(v,'vr-slot'));
  v.w.close()}
 console.log(ok+'/'+(ok+fout)+' tests geslaagd');
 if(fout){F.forEach(f=>console.log(f));process.exit(1)}
})().catch(e=>{console.error('FOUT',e);process.exit(2)});
