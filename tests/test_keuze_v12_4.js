// Tests rekentool v12.4 patch E (sessie 114, CEO-GO 29-11-2026 14:33) — drie keuzeknoppen.
// Draaien: node tests/test_keuze_v12_4.js <v12_4.html> <v12_3.html>
// Alleen voorbeeldkassen (€ 400.000), nooit een echte kas: dit bestand staat in de openbare repo. De VSTOXX-sloten en koersen zijn openbare marktdata.
const fs=require('fs'),{JSDOM}=require('jsdom');
const NIEUW=fs.readFileSync(process.argv[2]||'eurostoxx50_rekentool_v12_4.html','utf8');
const OUD=fs.readFileSync(process.argv[3]||'eurostoxx50_rekentool_v12_3.html','utf8');
let ok=0,fout=0;const F=[];
function t(naam,cond,extra){if(cond)ok++;else{fout++;F.push(naam+(extra!==undefined?' → '+JSON.stringify(extra).slice(0,400):''))}}
const tik=(ms=0)=>new Promise(r=>setTimeout(r,ms));
// VSTOXX-slot per beursdag (vstoxx_dagkoersen), 29-09 t/m 26-11-2026
const SLOTEN={'2026-09-29':18.0142,'2026-09-30':18.1129,'2026-10-01':20.7369,'2026-10-02':19.2989,'2026-10-05':19.0261,'2026-10-06':17.7418,'2026-10-07':19.1229,
 '2026-10-08':20.0598,'2026-10-09':18.8383,'2026-10-12':18.6553,'2026-10-13':18.6678,'2026-10-14':18.1131,'2026-10-15':18.6149,'2026-10-16':17.219,'2026-10-19':18.8999,
 '2026-10-20':19.2305,'2026-10-21':18.0741,'2026-10-22':20.414,'2026-10-23':21.9152,'2026-10-26':20.4496,'2026-10-27':20.4253,'2026-10-28':20.2986,'2026-10-29':19.2245,
 '2026-10-30':22.0907,'2026-11-02':20.6541,'2026-11-03':21.0606,'2026-11-04':18.6269,'2026-11-05':20.6798,'2026-11-06':21.2793,'2026-11-09':19.3109,'2026-11-10':18.6308,
 '2026-11-11':17.2119,'2026-11-12':16.7547,'2026-11-13':17.1081,'2026-11-16':18.3239,'2026-11-17':21.8684,'2026-11-18':22.1821,'2026-11-19':22.5282,'2026-11-20':28.3629,
 '2026-11-23':23.1256,'2026-11-24':25.2271,'2026-11-25':28.8237,'2026-11-26':23.9979};
// drie instapvrijdagen: twee na een sprong (bouwplan §6.3), één zonder sprong (voorbeeldkoers en voorbeeldkas)
const DAGEN={
 '23-10':{klok:[2026,9,23,16,26],koers:'6047',vstoxx:'22,455',kas:'400000',sprong:true},
 '27-11':{klok:[2026,10,27,16,26],koers:'6078,45',vstoxx:'23,34',kas:'400000',sprong:true},
 '06-11':{klok:[2026,10,6,16,26],koers:'6150',vstoxx:'21',kas:'400000',sprong:false}};
async function open(html,o){
 o=Object.assign({ls:null,dbFout:false},o);
 const st={nu:new Date(...o.klok).getTime()};const log=[];
 const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://sven50xx.github.io/eurostoxx-dasboard/x.html',
  beforeParse(w){
   const RD=w.Date;class FD extends RD{constructor(...a){if(a.length===0)super(st.nu);else super(...a)}static now(){return st.nu}}w.Date=FD;
   if(o.ls)w.localStorage.setItem('oesx_rekentool_v12',JSON.stringify(o.ls));
   w.OESX_TEST_TIMEOUT=500;w.scrollTo=()=>{};w.confirm=()=>true;
   w.fetch=async(url)=>{const u=decodeURIComponent(String(url));log.push(u);
    const j=(x,s=200)=>({ok:s<300,status:s,json:async()=>x,text:async()=>JSON.stringify(x)});
    if(u.includes('vstoxx_dagkoersen')){if(o.dbFout)return j({message:'stuk'},500);
     const van=(u.match(/datum=gte\.([\d-]+)/)||[])[1],tot=(u.match(/datum=lt\.([\d-]+)/)||[])[1];
     return j(Object.keys(SLOTEN).filter(d=>d>=van&&d<tot).sort().reverse().map(d=>({datum:d,vstoxx_slot:SLOTEN[d]})))}
    return j([]);}
  }});
 const w=dom.window;w.document.dispatchEvent(new w.Event('DOMContentLoaded'));await tik(40);
 return{w,$:id=>w.document.getElementById(id),log,st,dom};
}
async function vul(v,d){for(const id of ['koers','vstoxx','kas']){v.$(id).value=d[id];v.w.veldGewijzigd(id)}await tik(40)}
const html=(v,id)=>v.$(id).innerHTML,txt=(v,id)=>v.$(id).textContent;
async function strikeHtml(v,K){v.$('strike-check').value=String(K);v.w.veldGewijzigd('strike-check');await tik(5);return html(v,'strike-check-uit')}
const STRIKES=[5475,5495,5800,5950,6300,6475];
(async()=>{
 // ---------- K1/K2: Standaard = v12.3 op P99; Strike checken byte-gelijk bij elk van de drie knoppen ----------
 for(const naam of Object.keys(DAGEN)){const d=DAGEN[naam];
  const o=await open(OUD,{klok:d.klok}),n=await open(NIEUW,{klok:d.klok});
  await vul(o,d);await vul(n,d);
  t('K0 '+naam+' sloten compleet (routebewijs)',txt(n,'result-main').includes('Sprong: ')&&txt(n,'result-main').includes(d.sprong?'hooguit 60% marge':'hooguit 75% marge'),txt(n,'result-main').slice(0,300));
  t('K1 '+naam+' Standaard: advies = v12.3',html(n,'result-main')===html(o,'result-main'),[html(n,'result-main').slice(0,200)]);
  t('K1 '+naam+' Standaard: noten = v12.3',html(n,'liq-inhoud')===html(o,'liq-inhoud'));
  t('K1 '+naam+' Standaard: alle P-niveaus = v12.3',html(n,'alle-p')===html(o,'alle-p'));
  const ref={};for(const K of STRIKES)ref[K]=await strikeHtml(o,K);
  for(const k of ['99-40','99-75','999-75']){n.w.setKeuze(k);await tik(5);
   for(const K of STRIKES){const h=await strikeHtml(n,K);t('K2 '+naam+' '+k+' Strike checken '+K+' = v12.3',h===ref[K]&&h.length>50,[h.slice(0,120),ref[K].slice(0,120)])}}
  o.w.close();n.w.close()}
 // ---------- K3/K4/K5: de norm van je keuze ----------
 const mpc=(K,S)=>10*Math.max(0.05*K,K-0.8999*S);
 const strikeVan=v=>Number((v.$('result-main').querySelector('.strike')||{}).textContent.replace(/\./g,''));
 const maxN=v=>{const r=[...v.$('result-main').querySelectorAll('.rij')].find(x=>x.querySelector('.lbl').textContent.startsWith('Max. contracten'));return r?{lbl:r.querySelector('.lbl').textContent,n:Number(r.querySelector('.waarde').firstChild.textContent)}:null};
 for(const naam of ['27-11','06-11']){const d=DAGEN[naam],S=Number(d.koers.replace(',','.')),kas=Number(d.kas.replace(',','.'));
  const v=await open(NIEUW,{klok:d.klok});await vul(v,d);
  v.w.setKeuze('99-75');await tik(5);const Kstd=strikeVan(v),nStd=maxN(v);
  v.w.setKeuze('99-40');await tik(5);const Kdef=strikeVan(v),nDef=maxN(v);
  t('K3 '+naam+' Defensief zelfde strike als Standaard',Kdef===Kstd&&Kdef>0,[Kdef,Kstd]);
  t('K3 '+naam+' Defensief label',nDef&&nDef.lbl==='Max. contracten bij 40% (Defensief)',nDef);
  t('K3 '+naam+' Defensief aantal = floor(0,40 × kas ÷ marge)',nDef&&nDef.n===Math.floor(0.40*kas/mpc(Kdef,S)),[nDef,Math.floor(0.40*kas/mpc(Kdef,S))]);
  t('K5 '+naam+' Defensief blijft 40% (ook '+(d.sprong?'na':'zonder')+' sprong)',txt(v,'result-main').includes('hooguit 40% marge (Defensief)'),txt(v,'result-main').slice(0,200));
  t('K3 '+naam+' Standaard label',nStd&&nStd.lbl==='Max. contracten bij '+(d.sprong?'60% (sprong)':'75%'),nStd);
  t('K3 '+naam+' Standaard aantal',nStd&&nStd.n===Math.floor((d.sprong?0.60:0.75)*kas/mpc(Kstd,S)),[nStd]);
  v.w.setKeuze('999-75');await tik(5);const K9=strikeVan(v),n9=maxN(v);
  t('K4 '+naam+' P99,9 strike verder weg',K9>0&&K9<Kstd,[K9,Kstd]);
  t('K4 '+naam+' P99,9 label',n9&&n9.lbl==='Max. contracten bij '+(d.sprong?'60% (sprong)':'75%'),n9);
  t('K4 '+naam+' P99,9 aantal',n9&&n9.n===Math.floor((d.sprong?0.60:0.75)*kas/mpc(K9,S)),[n9]);
  t('K4 '+naam+' P99,9 kop',v.$('result-main').querySelector('.advies-kop').textContent==='PUT · P99.9');
  v.w.close()}
 {const v=await open(NIEUW,{klok:DAGEN['27-11'].klok});await vul(v,DAGEN['27-11']);v.w.setKeuze('99-40');await tik(5);
  // rekensom: marge per contract 10 × max(5% × 5525 ; 5525 − 0,8999 × 6.078,45) = € 2.762,50; 0,40 × 400.000 ÷ 2.762,50 = 57,9 → 57
  t('K4b 27-11 Defensief: strike 5525, 57 contracten',strikeVan(v)===5525&&maxN(v).n===57,[strikeVan(v),maxN(v)]);
  v.w.setKeuze('999-75');await tik(5);
  // rekensom: 10 × max(5% × 5340 ; 5340 − 5.470,0) = € 2.670; 0,60 × 400.000 ÷ 2.670 = 89,9 → 89
  t('K4b 27-11 P99,9: strike 5340, 89 contracten',strikeVan(v)===5340&&maxN(v).n===89,[strikeVan(v),maxN(v)]);
  v.w.close()}
 // ---------- K6: knoppen, zinnen, uitleg ----------
 {const v=await open(NIEUW,{klok:DAGEN['06-11'].klok});
  t('K6 drie knoppen in de goede volgorde',[...v.$('p-tab-section').querySelectorAll('.segment button')].map(b=>b.id).join()==='keuze-99-40,keuze-99-75,keuze-999-75');
  t('K6 namen en P',[...v.$('p-tab-section').querySelectorAll('.segment button')].map(b=>b.textContent).join('|')==='DefensiefP99 · 40%|StandaardP99 · 75% ★|P99,9 · 75%');
  t('K6 start op Standaard',v.$('keuze-99-75').className==='aan'&&v.$('keuze-99-40').className===''&&v.$('keuze-999-75').className==='');
  t('K6 zin Standaard',txt(v,'keuze-zin')==='Standaard: het advies, en wat Sven zelf elke week doet.',txt(v,'keuze-zin'));
  v.w.setKeuze('99-40');await tik(5);
  t('K6 zin Defensief',txt(v,'keuze-zin')==='Defensief: voor een week waarin je niet kunt opletten, bijvoorbeeld op vakantie. Hooguit 40% marge: minder contracten, minder premie, een kleinere klap. De ochtendregel blijft gelden.',txt(v,'keuze-zin'));
  t('K6 knop Defensief aan',v.$('keuze-99-40').className==='aan'&&v.$('keuze-99-75').className==='');
  v.w.setKeuze('999-75');await tik(5);
  t('K6 zin P99,9',txt(v,'keuze-zin')==='Voor een week met een bekend risico of een slecht onderbuikgevoel door het nieuws. De strike ligt verder van de koers: minder premie per contract. Hooguit 75% marge, na een sprong 60%.',txt(v,'keuze-zin'));
  t('K6 geen P97/P98-knop',!v.$('ptab-97')&&!v.$('ptab-98')&&!v.$('ptab-99')&&!v.$('ptab-999'));
  t('K6 geen setP meer',typeof v.w.setP==='undefined');
  const u5=v.$('u5').textContent,kop=[...v.w.document.querySelectorAll('.uitleg-toggle')].map(b=>b.textContent).find(x=>x.includes('Defensief'));
  t('K6 uitleg kop',kop==='▶ Defensief, Standaard of P99,9: wat is het verschil?',kop);
  t('K6 uitleg inhoud',u5.includes('in 99 van de 100 vergelijkbare weken sinds 2007 niet dieper zakte')&&u5.includes('schatting')&&u5.includes('Het advies, en wat Sven zelf elke week doet.')&&u5.includes('De rode kaart van jouw keuze staat op de advieskaart.'));
  t('K6 uitleg zonder P97/P98',!/P97|P98/.test(u5));
  v.w.close()}
 // ---------- K7: onthouden alleen die dag ----------
 {const d=DAGEN['06-11'];const v=await open(NIEUW,{klok:d.klok});await vul(v,d);v.w.setKeuze('99-40');await tik(5);
  const opgeslagen=JSON.parse(v.w.localStorage.getItem('oesx_rekentool_v12'));
  t('K7 keuze opgeslagen',opgeslagen.keuze==='99-40'&&opgeslagen.p===99,opgeslagen);
  v.w.close();
  const zelfde=await open(NIEUW,{klok:[2026,10,6,16,40],ls:opgeslagen});
  t('K7 zelfde dag: Defensief',zelfde.$('keuze-99-40').className==='aan'&&txt(zelfde,'keuze-zin').startsWith('Defensief'));
  t('K7 zelfde dag: invoer terug',zelfde.$('koers').value==='6150');zelfde.w.close();
  const later=await open(NIEUW,{klok:[2026,10,13,16,26],ls:opgeslagen});
  t('K7 volgende vrijdag: Standaard',later.$('keuze-99-75').className==='aan'&&later.$('keuze-99-40').className==='');later.w.close();
  const ts=new Date(2026,10,6,15,0).toISOString();
  for(const [oud,verwacht] of [[{p:98,toggle:'put',tijdstip:ts},'99-75'],[{p:97,toggle:'put',tijdstip:ts},'99-75'],[{p:999,toggle:'put',tijdstip:ts},'999-75'],[{p:99,toggle:'put',tijdstip:ts},'99-75'],[{p:99,keuze:'98-75',tijdstip:ts},'99-75']]){
   const x=await open(NIEUW,{klok:[2026,10,6,16,0],ls:oud});
   t('K7 oude stand '+JSON.stringify(oud).slice(0,22)+' → '+verwacht,x.$('keuze-'+verwacht).className==='aan',[...x.$('p-tab-section').querySelectorAll('.segment button')].map(b=>b.className));x.w.close()}}
 // ---------- K8: P97/P98 blijven als informatie in Achtergrond ----------
 {const v=await open(NIEUW,{klok:DAGEN['06-11'].klok});await vul(v,DAGEN['06-11']);v.w.setKeuze('99-40');await tik(5);
  const a=txt(v,'alle-p');t('K8 Achtergrond toont P97 en P98',a.includes('P97')&&a.includes('P98')&&a.includes('P99.9'),a.slice(0,200));
  v.w.close()}
 // ---------- K9: zonder sloten geen contractenadvies, ook niet bij Defensief ----------
 {const v=await open(NIEUW,{klok:DAGEN['06-11'].klok,dbFout:true});await vul(v,DAGEN['06-11']);v.w.setKeuze('99-40');await tik(5);
  t('K9 geen contractenadvies',txt(v,'result-main').includes('Geen contractenadvies')&&!txt(v,'result-main').includes('bij 40%'),txt(v,'result-main').slice(0,300));
  v.w.close()}
 console.log(ok+'/'+(ok+fout)+' tests geslaagd');
 if(fout){F.forEach(f=>console.log(f));process.exit(1)}
})().catch(e=>{console.error('FOUT',e);process.exit(2)});
