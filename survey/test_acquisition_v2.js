// Mocked DOM/Supabase regression tests: V2 is live, V1 remains testable for offline legacy queue.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const match=html.match(/<script>\n(\(\(\) => \{[\s\S]*?\}\)\(\);)\n<\/script>/);
assert.ok(match,'inline kiosk exists');
const src=match[1];
assert.ok(src.includes('const ACQUISITION_V2_ENABLED = true;'),'production acquisition V2 is enabled after live schema test');
const packs=JSON.parse(src.match(/const ACQUISITION_PACKS = (\{[^\n]*\});/)[1]);
assert.equal(Object.keys(packs).length,12);
for(const [lang,p] of Object.entries(packs)){
  for(const [key,n] of [['q2',10],['q4',10],['q5',7]]){
    assert.equal(p[key].length,n,lang+' '+key+' choices');
    assert.ok(p[key].every(x=>typeof x==='string'&&x.trim().length),lang+' '+key+' complete');
  }
}
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.events={};this.className='';this.textContent='';this.value='';}
  append(...arr){this.children.push(...arr);}
  replaceChildren(...arr){this.children=arr;}
  addEventListener(key,cb){this.events[key]=cb;}
  setAttribute(key,val){this[key]=val;}
  click(){assert.equal(typeof this.events.click,'function');this.events.click({});}
}
function all(root,pred){
  const out=[];function visit(n){if(!n||typeof n!=='object')return;if(pred(n))out.push(n);for(const child of n.children||[])visit(child);}
  visit(root);return out;
}
function simulate(v2,preview,rejectTravel){
  const elements=Object.fromEntries(['view','connection','setup-banner','footer-message'].map(k=>[k,new Node('div')]));
  const doc={getElementById:k=>elements[k],createElement:k=>new Node(k),addEventListener(){},documentElement:{lang:'en'}};
  const win={RSSL_CONFIG:{submitUrl:'https://yslpaxzfpdzxzhuspmij.supabase.co/functions/v1/rssl-submit',kioskId:'kiosk_test'},location:{search:preview?'?preview_v2=1':''},
    callbacks:{},addEventListener(k,f){this.callbacks[k]=f;}};
  const storage=new Map();
  const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};
  const posts=[];let counter=1;
  const crypto={randomUUID:()=> '00000000-0000-4000-8000-'+String(counter++).padStart(12,'0')};
  const fetch=async(url,opts)=>{
    const body=JSON.parse(opts.body);
    if(rejectTravel && (Object.prototype.hasOwnProperty.call(body,'travel_mode') || body.survey_version===3)){
      return {ok:false,status:400,text:async()=>'column "travel_mode" of relation "rssl_customer_surveys" does not exist'};
    }
    posts.push(body);
    return {ok:true,status:201,text:async()=>''};
  };
  const code=src.replace(/const ACQUISITION_V2_ENABLED = (true|false);/,
    'const ACQUISITION_V2_ENABLED = '+(v2?'true':'false')+';');
  new Function('window','document','navigator','self','crypto','fetch','localStorage','setTimeout',
    'clearTimeout','setInterval','AbortController','console',code)
    (win,doc,{onLine:true},{crypto},crypto,fetch,localStorage,()=>1,()=>{},()=>{},
    class{constructor(){this.signal={}}abort(){}},{error(){}});
  const find=(name)=>all(elements.view,n=>n.className===name);
  const click=(cls,index=0)=>{const matches=find(cls);assert.ok(matches[index],cls+' index '+index);matches[index].click();};
  const lang=(code)=>{const t=all(elements.view,n=>n.className==='language-tile'&&n.lang===code);assert.equal(t.length,1);t[0].click();};
  return {posts,elements,doc,find,click,lang};
}
async function settle(){for(let i=0;i<55;i++)await Promise.resolve();}
function answerTravel(s){
  assert.equal(s.find('option').length,10,'travel page shows mode and time together');
  s.click('option',0);
  assert.equal(s.posts.length,0,'one travel answer does not finish the survey');
  s.click('option',6);
}
(async()=>{
  for(const code of Object.keys(packs)){
    const s=simulate(true,false);s.lang(code);
    assert.equal(s.find('option').length,3);
    s.click('option',0); // first
    assert.equal(s.find('option').length,8,'extended discovery list');
    assert.equal(all(s.elements.view,n=>n.tag==='h2')[0].textContent,packs[code].q2[0]);
    s.click('option',4); // hotel referral
    s.click('option',0); // Google Maps today
    assert.equal(all(s.elements.view,n=>n.tag==='h2')[0].textContent,packs[code].q4[0]);
    assert.equal(s.find('option').length,8);
    s.click('option',0); // convenience
    assert.equal(all(s.elements.view,n=>n.tag==='h2')[0].textContent,packs[code].q5[0]);
    assert.equal(s.find('option').length,5);
    s.click('option',2); // staying nearby
    answerTravel(s);
    await settle();
    assert.equal(s.posts.length,1,code+' insert');
    const p=s.posts[0];
    assert.equal(p.visit_type,'first');
    assert.equal(p.discovery_source,'other','legacy category mapped');
    assert.equal(p.discovery_detail,'host_referral');
    assert.equal(p.google_today,'maps');
    assert.equal(p.choice_reason,'location');
    assert.equal(p.customer_context,'staying_nearby');
    assert.equal(p.experience,null);
    assert.equal(p.improvement,null);
    assert.equal(p.survey_version,3);
    assert.equal(p.travel_mode,'walked');
    assert.equal(p.travel_time,'under_5');
    assert.equal(p.survey_language,code);
    assert.equal(s.doc.documentElement.dir, code==='ar'?'rtl':'ltr', code+' direction');
    s.click('big-button');
    assert.equal(s.find('language-tile').length,12,'reset to language choice');
    assert.equal(s.doc.documentElement.dir,'ltr','reset returns to left-to-right');
    assert.equal(s.doc.documentElement.lang,'en');
  }
  const r=simulate(true,false);r.lang('fr');r.click('option',1); // returning
  r.click('option',5); // Apple maps
  r.click('option',3); // no Google
  assert.equal(r.find('option').length,4,'existing service feedback question retained');
  r.click('option',1);r.click('option',0);
  answerTravel(r);
  await settle();
  assert.equal(r.posts.length,1);
  assert.equal(r.posts[0].discovery_source,'other');
  assert.equal(r.posts[0].discovery_detail,'apple_maps');
  assert.equal(r.posts[0].experience,'good');
  assert.equal(r.posts[0].improvement,'nothing');
  assert.equal(r.posts[0].choice_reason,null);
  assert.equal(r.posts[0].customer_context,null);
  assert.equal(r.posts[0].travel_mode,'walked');
  assert.equal(r.posts[0].survey_version,3);

  const u=simulate(true,false);u.lang('en');u.click('option',2);
  u.click('option',6);u.click('option',3);u.click('option',7);u.click('option',4);
  answerTravel(u);
  await settle();
  assert.equal(u.posts[0].visit_type,'unsure');
  assert.equal(u.posts[0].discovery_detail,'other');
  assert.equal(u.posts[0].choice_reason,'other');
  assert.equal(u.posts[0].customer_context,'prefer_not');

  const pv=simulate(false,true);pv.lang('ja');
  for(let i=0;i<5;i++)pv.click('option',0);
  answerTravel(pv);
  await settle();
  assert.equal(pv.posts.length,0,'preview never posts');
  assert.ok(pv.find('note-box')[0].textContent.includes('プレビュー'));

  const old=simulate(false,false);old.lang('es');old.click('option',0);
  assert.equal(old.find('option').length,6,'legacy screen unchanged');
  for(let i=0;i<4;i++)old.click('option',0);
  await settle();assert.equal(old.posts.length,1);
  assert.ok(!Object.hasOwn(old.posts[0],'survey_version'),'old production payload preserved');
  assert.ok(!Object.hasOwn(old.posts[0],'choice_reason'));
  assert.ok(!Object.hasOwn(old.posts[0],'travel_mode'));

  function progressOf(s){
    const label=all(s.elements.view,n=>n.className==='survey-progress-label')[0];
    const fill=all(s.elements.view,n=>n.className==='survey-progress-fill')[0];
    const track=all(s.elements.view,n=>n.className==='survey-progress-track')[0];
    assert.ok(label&&fill&&track,'progress indicator is shown on a question');
    const width=Number(String(fill.style).match(/width:(\d+)%/)[1]);
    const now=Number(track['aria-valuenow']);
    const max=Number(track['aria-valuemax']);
    assert.equal(width, Math.round(now/max*100));
    assert.ok(now>=1 && now<=max && width<=100, 'step stays inside the active path');
    return {text:label.textContent, now, max, width};
  }
  const en=simulate(true,false); en.lang('en');
  const forward=[progressOf(en)];
  for(let i=0;i<4;i++){ en.click('option',0); forward.push(progressOf(en)); }
  assert.deepEqual(forward.map(p=>p.text),[
    'Question 1 of 6','Question 2 of 6','Question 3 of 6','Question 4 of 6','Question 5 of 6'
  ]);
  assert.deepEqual(forward.map(p=>p.width),[17,33,50,67,83]);
  for(let i=1;i<forward.length;i++){
    assert.equal(forward[i].now, forward[i-1].now+1, 'forward steps do not jump');
    assert.equal(forward[i].max, 6);
  }
  const back=simulate(true,false); back.lang('en');
  back.click('option',0);
  assert.equal(progressOf(back).text,'Question 2 of 6');
  back.click('link-button');
  assert.equal(progressOf(back).width,17);
  assert.equal(progressOf(back).text,'Question 1 of 6');

  const zh=simulate(true,false); zh.lang('zh-CN');
  assert.equal(progressOf(zh).text,'第1题，共6题');
  zh.click('option',1);
  assert.equal(progressOf(zh).text,'第2题，共6题');
  zh.click('option',0); zh.click('option',0);
  const later=progressOf(zh);
  assert.equal(later.text,'第4题，共6题');
  assert.equal(later.width,67);
  assert.equal(later.max,6,'returning branch keeps the same total');

  for(const code of Object.keys(packs)){
    const s=simulate(true,false); s.lang(code);
    const first=progressOf(s);
    assert.equal(first.now,1);
    assert.equal(first.max,6);
    assert.ok(first.text.includes('1')&&first.text.includes('6'), code+' names this step and the total');
    s.click('option',0);
    const second=progressOf(s);
    assert.equal(second.now,2);
    assert.equal(second.max,6, code+' total does not change after the first answer');
  }
  const legacy=simulate(false,false); legacy.lang('en');
  assert.equal(progressOf(legacy).text,'Question 1 of 5');
  const ar=simulate(true,false); ar.lang('ar');
  assert.equal(ar.doc.documentElement.lang,'ar');
  assert.equal(ar.doc.documentElement.dir,'rtl');
  assert.equal(progressOf(ar).text.replace(/[\u2066\u2069]/g,''),'السؤال 1 من 6');
  ar.click('option',0);
  const ar2=progressOf(ar);
  assert.equal(ar2.text.replace(/[\u2066\u2069]/g,''),'السؤال 2 من 6');
  assert.equal(ar2.width,33);
  assert.equal(ar.posts.length,0,'progress check does not submit early');
  await settle();
  ar.click('option',0); ar.click('option',0); ar.click('option',0); ar.click('option',0);
  answerTravel(ar);
  await settle();
  assert.equal(ar.posts.length,1);
  assert.equal(ar.posts[0].survey_language,'ar');
  assert.equal(ar.posts[0].survey_version,3);
  assert.equal(ar.posts[0].travel_mode,'walked');
  const fb=simulate(true,false,true); fb.lang('en');
  for(let i=0;i<5;i++)fb.click('option',0);
  answerTravel(fb);
  await settle();
  assert.equal(fb.posts.length,1,'rejected travel fields are retried without them');
  assert.equal(fb.posts[0].survey_version,2);
  assert.ok(!Object.hasOwn(fb.posts[0],'travel_mode'));
  assert.ok(!Object.hasOwn(fb.posts[0],'travel_time'));
  assert.equal(all(fb.elements.view,n=>n.className.startsWith('note-box'))[0].textContent,'Your anonymous response was received.');
  assert.equal(ar.posts[0].visit_type,'first');
  assert.equal(all(ar.elements.view,n=>n.className==='thanks-cute')[0].textContent,'شكرًا من القلب. أسعدت يومنا.');
  assert.equal(ar.doc.documentElement.dir,'rtl','thanks screen stays right-to-left');
  assert.ok(html.includes('setTimeout(welcome,40000)'),'final screen stays up long enough to scan');
  console.log('PASS: twelve language acquisition branches, new/returning records, preview no-write and legacy production');
})().catch(e=>{console.error(e);process.exitCode=1;});
