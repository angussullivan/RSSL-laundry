// No credentials or live network traffic. Run: node scripts/test_apps_script.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'RSSL_Weekly_Email_Apps_Script.gs'),'utf8');
assert.doesNotThrow(()=>new Function(source),'Apps Script code compiles');
assert.ok(!/sb_secret_[A-Za-z0-9]{15,}/.test(source),'No real Supabase secret in source');
function formatDate(date, timezone, pattern) {
  assert.equal(timezone,'Australia/Sydney');
  if (pattern === 'yyyy-MM-dd') {
    const tokens = new Intl.DateTimeFormat('en-US',{
      timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'
    }).formatToParts(date);
    const o=Object.fromEntries(tokens.map(t=>[t.type,t.value]));
    return o.year+'-'+o.month+'-'+o.day;
  }
  if (pattern === 'Z') {
    const tokens = new Intl.DateTimeFormat('en-US',{
      timeZone:timezone,hour:'2-digit',timeZoneName:'shortOffset'
    }).formatToParts(date);
    const gmt=tokens.find(t=>t.type==='timeZoneName').value;
    const m=gmt.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    assert.ok(m,'Timezone offset returned');
    return m[1]+m[2].padStart(2,'0')+(m[3]||'00');
  }
  throw Error('Unexpected date format '+pattern);
}
const oldKey='sb_secret_'+'fake-only';
const token='0123456789abcdef'.repeat(4);
const oldUrl='https://mfsdnfhoifahvlsjzzxf.supabase.co/rest/v1/rssl_report_transition?select=report_token&id=eq.1&limit=1';
const reportUrl='https://yslpaxzfpdzxzhuspmij.supabase.co/functions/v1/rssl-weekly-read';
const props=new Map([['RSSL_SUPABASE_SECRET_KEY',oldKey]]);
const sent=[];
const triggers=[];
const requests=[];
const logs=[];
const logMock={log:(...args)=>logs.push(args)};
const fakeRow={
  submission_id:'fake-1',
  submitted_at:'2026-11-18T08:00:00Z',
  visit_type:'first',
  discovery_source:'google_maps',
  google_today:'maps',
  experience:'good',
  improvement:'nothing'
};
function response(data,status=200){
  return {getResponseCode:()=>status,getContentText:()=>JSON.stringify(data)};
}
let transition=()=>response([{report_token:token}]);
let read=()=>response([fakeRow]);
const urlFetch={
  fetch(url,options){
    requests.push({url,options});
    return url===oldUrl?transition():read(new URL(url).searchParams);
  }
};
function checkReportRequest(call,offset=0) {
  const url=new URL(call.url);
  assert.equal(url.origin+url.pathname,reportUrl);
  assert.deepEqual([...url.searchParams.keys()].sort(),['from','limit','offset','to']);
  for(const field of ['from','to']){
    const value=url.searchParams.get(field);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert.equal(url.searchParams.get('offset'),String(offset));
  assert.equal(url.searchParams.get('limit'),'1000');
  assert.deepEqual(call.options.headers,{'x-rssl-report':token});
  assert.equal(call.options.followRedirects,false);
  assert.equal(call.options.muteHttpExceptions,true);
  assert.equal(call.options.method,'get');
  return url.searchParams;
}
const PropertiesService={getScriptProperties:()=>({
  getProperty:k=>props.get(k)??null,
  setProperty:(k,v)=>{props.set(k,v);return null;}
})};
const Utilities={formatDate};
const MailApp={sendEmail:message=>{sent.push(message)}};
const Session={getEffectiveUser:()=>({getEmail:()=> 'angussullivan@gmail.com'})};
const LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
const ScriptApp={
  WeekDay:{MONDAY:'MONDAY'},
  getProjectTriggers:()=>triggers,
  deleteTrigger:trigger=>{const index=triggers.indexOf(trigger);if(index>=0)triggers.splice(index,1)},
  newTrigger:handler=>{
    const state={handler};
    const api={
      timeBased:()=>api,
      everyWeeks:n=>(state.everyWeeks=n,api),
      onWeekDay:x=>(state.onWeekDay=x,api),
      atHour:n=>(state.hour=n,api),
      nearMinute:n=>(state.minute=n,api),
      inTimezone:t=>(state.timezone=t,api),
      create:()=>{const trigger={...state,getHandlerFunction:()=>handler};triggers.push(trigger);return trigger}
    };
    return api;
  }
};
const functions=new Function('PropertiesService','Utilities','MailApp','UrlFetchApp',
  'Session','LockService','ScriptApp','console',source+
  '\nreturn {verifyRsslMigration,rsslSurveyRows_,currentRsslMonday_,sydneyMidnightUtc_,rsslBuildReport_,sendTestReportNow,sendWeeklyRsslReport,installMondaySchedule};')
  (PropertiesService,Utilities,MailApp,urlFetch,Session,LockService,ScriptApp,logMock);

assert.equal(functions.currentRsslMonday_(new Date('2026-11-18T08:30:00Z')),'2026-11-16');
assert.equal(functions.sydneyMidnightUtc_('2026-11-16'),'2026-11-15T13:00:00.000Z');
assert.equal(functions.sydneyMidnightUtc_('2026-07-20'),'2026-07-19T14:00:00.000Z');
assert.equal(functions.sydneyMidnightUtc_('2026-10-04'),'2026-10-03T14:00:00.000Z');
// Strict credential validation, no fallback to the project secret for a bad saved token.
for(const bad of ['','a'.repeat(63),'A'.repeat(64),'g'.repeat(64),'a'.repeat(65)]){
  props.set('RSSL_REPORT_TOKEN',bad);
  assert.throws(()=>functions.verifyRsslMigration(),/RSSL_REPORT_TOKEN/);
}
assert.equal(requests.length,0);
props.clear();
assert.throws(()=>functions.verifyRsslMigration(),/RSSL_REPORT_TOKEN/);
assert.equal(requests.length,0);
props.set('RSSL_SUPABASE_SECRET_KEY',oldKey);
const normalTransition=transition;
const normalRead=read;
for(const failure of [
  ()=>response([]),
  ()=>response([{report_token:'A'.repeat(64)}]),
  ()=>response([{report_token:token},{report_token:token}]),
  ()=>response([{report_token:token}],302),
  ()=>{throw Error(oldKey)}
]){
  transition=failure;
  requests.length=0;
  assert.throws(()=>functions.verifyRsslMigration(),err=>!err.message.includes(oldKey));
  assert.equal(requests.length,1);
  assert.equal(requests[0].url,oldUrl);
  assert.equal(requests[0].options.followRedirects,false);
  assert.equal(props.has('RSSL_REPORT_TOKEN'),false);
}
transition=normalTransition;
const page=Array.from({length:1000},(_,i)=>({...fakeRow,submission_id:'row-'+i}));
for(const failure of [
  ()=>response({problem:token},401),
  ()=>response({},302),
  ()=>response({}),
  ()=>response([{report_token:token}]),
  ()=>({getResponseCode:()=>200,getContentText:()=>token}),
  ()=>{throw Error(token)},
  q=>q.get('offset')==='0'?response(page):response([],503)
]){
  read=failure;
  requests.length=0;
  assert.throws(()=>functions.verifyRsslMigration(),err=>!err.message.includes(token));
  assert.equal(requests[0].url,oldUrl);
  checkReportRequest(requests[1]);
  assert.equal(props.has('RSSL_REPORT_TOKEN'),false,'Failed reads cannot persist a token');
}
assert.deepEqual(logs,[]);
requests.length=0;
read=q=>q.get('offset')==='0'?response(page):response([fakeRow]);
assert.equal(functions.verifyRsslMigration(),1001);
assert.equal(requests.length,3);
assert.equal(requests[0].url,oldUrl);
assert.equal(requests[0].options.method,'get');
assert.deepEqual(requests[0].options.headers,{apikey:oldKey});
assert.equal(requests[0].options.followRedirects,false);
const first=checkReportRequest(requests[1]);
const second=checkReportRequest(requests[2],1000);
assert.equal(first.get('from'),second.get('from'));
assert.equal(first.get('to'),second.get('to'));
assert.equal(Date.parse(first.get('to'))-Date.parse(first.get('from')),42*86400000);
assert.equal(props.get('RSSL_REPORT_TOKEN'),token);
assert.equal(props.get('RSSL_SUPABASE_SECRET_KEY'),oldKey,'No existing properties removed');
assert.deepEqual(logs,[[1001]]);
requests.length=0;
props.delete('RSSL_SUPABASE_SECRET_KEY');
read=()=>response([]);
assert.equal(functions.verifyRsslMigration(),0);
assert.equal(requests.length,1);
checkReportRequest(requests[0]);
assert.deepEqual(logs,[[1001],[0]]);
assert.deepEqual(sent,[]);
assert.deepEqual(triggers,[]);
assert.equal(props.has('RSSL_LAST_SENT_WEEK'),false);
read=normalRead;
requests.length=0;
const before=sent.length;
functions.sendTestReportNow();
assert.equal(sent.length,before+1);
assert.equal(sent.at(-1).to,'angussullivan@gmail.com');
assert.ok(sent.at(-1).subject.startsWith('[TEST · Current week to date]'));
assert.ok(sent.at(-1).htmlBody.includes('Google Maps'));
const seed = {
  submission_id:'benchmark',submitted_at:'2026-11-12T02:00:00Z',visit_type:'first',
  discovery_source:'google_maps',google_today:'maps',experience:'excellent',improvement:'nothing'
};
const weekReport=functions.rsslBuildReport_([seed],[seed],[seed,seed,seed,seed,seed,seed],
  '2026-11-09 to 2026-11-15',false,'2026-10-05 to 2026-11-15');
assert.ok(weekReport.body.includes('Survey responses | 1 | 1 | 1.0 per week'),
  '6-week response count is averaged over six calendar weeks');
assert.ok(weekReport.body.includes('6-week sample: 6 responses.'),
  '6-week pooled denominator and reporting window disclosed');
assert.ok(weekReport.htmlBody.includes('6-week average / benchmark'),
  'Email contains a six-week comparison column');
assert.ok(sent.at(-1).htmlBody.includes('6-week average / benchmark'),
  'Live test email contains the six-week benchmark');
assert.equal(requests.length,2);
for(const call of requests)checkReportRequest(call);
functions.installMondaySchedule();
functions.installMondaySchedule();
assert.equal(triggers.length,1,'Installing twice creates only one weekly trigger');
assert.equal(triggers[0].handler,'sendWeeklyRsslReport');
assert.equal(triggers[0].everyWeeks,1);
assert.equal(triggers[0].onWeekDay,'MONDAY');
assert.equal(triggers[0].hour,6);
assert.equal(triggers[0].minute,0);
assert.equal(triggers[0].timezone,'Australia/Sydney');

functions.sendWeeklyRsslReport();
const after=sent.length;
functions.sendWeeklyRsslReport();
assert.equal(sent.length,after,'Duplicate weekly send suppressed');
assert.ok(props.get('RSSL_LAST_SENT_WEEK'));
// Simulate the upgraded backend without changing production's safe-off flag.
assert.ok(source.includes('const RSSL_ACQUISITION_V2_REPORT = true;'),
  'Acquisition V2 reporting is enabled after live schema verification');
const v2Source=source;
const v2=new Function('PropertiesService','Utilities','MailApp','UrlFetchApp',
  'Session','LockService','ScriptApp',v2Source+
  '\nreturn {rsslAcquisitionDetails_,rsslBuildReport_};')
  (PropertiesService,Utilities,MailApp,urlFetch,Session,LockService,ScriptApp);
const sample=[
  {visit_type:'first',discovery_source:'other',discovery_detail:'host_referral',
    choice_reason:'location',customer_context:'staying_nearby',survey_language:'ja'},
  {visit_type:'first',discovery_source:'google_maps',discovery_detail:null,
    choice_reason:'reviews',customer_context:'resident',survey_language:'en'},
  {visit_type:'repeat',discovery_source:'other',discovery_detail:'apple_maps',
    choice_reason:null,customer_context:null,survey_language:'ar'}
];
const details=v2.rsslAcquisitionDetails_(sample,sample);
assert.ok(details.text.includes('Accommodation host / hotel: 1 (50%)'),
  'Accommodation referrals distinguished from legacy other channel');
assert.ok(details.text.includes('Google Maps: 1 (50%)'));
assert.ok(details.text.includes('Convenient location: 1 (50%)'),
  'First-time reasons exclude returners and skipped questions');
assert.ok(details.text.includes('Staying nearby (accommodation): 1 (50%)'));
assert.ok(details.text.includes('Japanese: 1 (33%)'),'Language counts include all respondents');
assert.ok(details.text.includes('Arabic: 1 (33%)'),'Arabic responses have a category');
assert.ok(details.text.includes('n=2'),'First-time denominators visible');
const rated=[
  {...sample[0],survey_version:2,experience:null},
  {...sample[1],survey_version:1,experience:'excellent'},
  {...sample[2],survey_version:2,experience:'needs_work'}
];
const ratedReport=v2.rsslBuildReport_(rated,rated,rated,'v2 rated week',false,'six weeks');
assert.ok(ratedReport.body.includes('Good or Excellent (returning customers, V2 only)'),
  'Satisfaction metric explicitly identifies V2 returning sample');
assert.ok(ratedReport.body.includes('0 / 1 (0%)'),
  'First-time and V1 satisfaction responses do not distort V2 returning rates');
assert.ok(v2.rsslBuildReport_(sample,sample,sample,'test week',false,'six weeks')
  .htmlBody.includes('Why first-time customers chose RSSL'),
  'New acquisition blocks appear in upgraded weekly email');

const snapshot=triggers.slice();
const lastSent=props.get('RSSL_LAST_SENT_WEEK');
const mailCount=sent.length;
functions.verifyRsslMigration();
assert.deepEqual(triggers,snapshot);
assert.equal(sent.length,mailCount);
assert.equal(props.get('RSSL_LAST_SENT_WEEK'),lastSent);
assert.ok(!JSON.stringify(logs).includes(token) && !JSON.stringify(logs).includes(oldKey));
assert.ok(!JSON.stringify(sent).includes(token) && !JSON.stringify(sent).includes(oldKey));
console.log('PASS: token migration and isolation, no-email verification, pagination, Arabic, reporting, Monday trigger, DST and duplicate suppression');
