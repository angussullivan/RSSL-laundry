(() => {
'use strict';
const english = {
  "about": "About",
  "how": "How to use",
  "pricing": "Pricing",
  "contact": "Contact",
  "fresh": "Fresh & clean, every time",
  "lead": "Do your own laundry, or let us do it for you. Two simple ways to get fresh, clean clothes in Surry Hills.",
  "directions": "Get directions",
  "choose": "Choose how you do laundry",
  "selfLabel": "Do it yourself · walk in",
  "selfTitle": "Self-service laundry",
  "selfDesc": "Use our washers and dryers at your own pace. No booking needed—just bring your laundry.",
  "selfPrice": "$8 wash · $8 dry",
  "selfDetail": "Open every day · Contactless payment · Free WiFi while you wait",
  "selfLink": "See how self-service works →",
  "soon": "COMING SOON",
  "foldLabel": "We do it for you",
  "foldTitle": "We wash, dry & fold",
  "foldDesc": "Leave your laundry with us. We’ll wash it, dry it and fold it—ready for you to collect.",
  "foldPrice": "$8 per kg",
  "foldDetail": "5 kg / $40 minimum · Monday–Saturday · Drop before 10am · Collect after 3pm, once ready",
  "closed": "Online bookings coming soon",
  "neighbour": "Your neighbourhood laundry",
  "aboutLead": "A convenient self-service laundry in the heart of Surry Hills. Walk in, wash, dry and go.",
  "aboutText": "A clean, well-maintained space with commercial-grade machines. Wash and dry on your own schedule; no booking required.",
  "hours": "Opening hours",
  "hoursText": "Every day, 6am–midnight. Open 365 days, including public holidays.",
  "location": "Location",
  "maps": "Open in Google Maps →",
  "offer": "Our services",
  "offerText": "Self-service washing and drying with contactless payment. Laundry powder is $2 per pack, one pack per wash. Wash-and-fold is coming soon.",
  "wifi": "Free WiFi",
  "wifiText": "Browse, stream or catch up on emails while your laundry runs.",
  "multi": "Choose your language",
  "multiText": "Use the language selector at the top of the page to translate this website and the machine instructions.",
  "busy": "Busy times",
  "busyText": "Check these charts to plan your visit and avoid queues.",
  "instructions": "Machine instructions",
  "instructionIntro": "Follow these steps when using our washers and dryers.",
  "washer": "Washer",
  "wash1": "1. Touch the payment screen until it turns white. Tap to pay and wait for the green tick confirming payment.",
  "wash2": "2. Select Powerwash, Normal or Delicate.",
  "wash3": "3. Add washing powder in the drawer labelled MAYTAG.",
  "wash4": "4. Press the green button to start.",
  "dryer": "Dryer",
  "dry1": "2. Select Heavy Duty, Normal or Delicate. Use Heavy Duty for towels.",
  "dry2": "3. Close the door to start. Open the door to stop at any time; reselect the drying cycle to restart.",
  "tap": "Contactless payment · Tap to pay at the machines",
  "fair": "Simple, fair pricing",
  "fairText": "No hidden fees or subscriptions. Straightforward prices for washing and drying.",
  "wash": "Wash",
  "dry": "Dry",
  "powder": "Laundry powder",
  "washTime": "28 minutes per cycle",
  "dryTime": "48 minutes per cycle",
  "pack": "Per pack",
  "packText": "One pack per wash · Available on-site",
  "textUs": "Text us",
  "contactText": "Questions about our services or machines? Send a text and we’ll get back to you. Text messages only—no phone calls, please.",
  "sms": "Text / SMS only",
  "wfHero": "Your laundry. Our to-do list.",
  "wfLead": "Drop it off in the morning. Pick it up fresh, folded and ready to put away.",
  "drop": "Drop before 10am",
  "collect": "Collect after 3pm",
  "week": "Monday–Saturday",
  "explore": "Explore pricing →",
  "capacity": "67A Reservoir Street · Two bookings per day",
  "less": "One less thing to do",
  "minimum": "5 kg minimum charge · $40 minimum",
  "included": "Washing, drying and folding · Standard detergent included · Same-day collection once ready",
  "premium": "Organic or sensitive detergent +$3 per order",
  "bookStep": "01 / Book",
  "pickDay": "Pick a day.",
  "bookText": "When bookings open, choose Monday–Saturday, estimate the weight and pay online.",
  "dropStep": "02 / Drop",
  "leave": "Leave your bag.",
  "leaveText": "Drop before 10am in the designated area. Attach your booking reference to every closed bag.",
  "collectStep": "03 / Collect",
  "freshHome": "Take home fresh.",
  "collectText": "Collect from the same area after 3pm, once we confirm your order is ready.",
  "plan": "Plan your wash",
  "clothes": "Everyday clothes, towels and sheets, washed, tumble-dried and folded.",
  "faqItems": "What can go in my bag?",
  "items": "Only machine-washable, tumble-dry-safe items. Empty pockets first. Doonas, dry-clean-only garments and hand-wash delicates are excluded.",
  "faqPrice": "How is the final price calculated?",
  "weightPolicy": "Pay for the estimated weight when booking. We weigh laundry without the bag, to the nearest 100g, before washing. The minimum is $40. If heavier, we send a payment link for the difference; if lighter, we arrange a refund, subject to the minimum.",
  "faqArea": "Where do I leave and collect my bag?",
  "areaPolicy": "Use the designated area in your confirmation. Other customers can access it; it is not a locked locker or staffed handover. Label every bag with your reference and collect only your own order. Contact us to arrange a handover if preferred.",
  "faqLate": "What if I’m running late?",
  "latePolicy": "Drop off before 10am on your booked day. If late, text before leaving your bag to arrange the next available service day. Wash-and-fold is closed Sundays; self-service hours are unchanged.",
  "testNotice": "Test only: dates and spaces are illustrative. No booking or payment will be made. Please do not drop off laundry yet. Submitting sends a test email to the laundry owner only.",
  "day": "Laundry day",
  "chooseDay": "Choose a day",
  "weight": "Estimated weight (kg)",
  "detergent": "Detergent",
  "standard": "Standard · Included",
  "organic": "Organic · +$3",
  "sensitive": "Sensitive · +$3",
  "name": "Name",
  "email": "Email",
  "phone": "Mobile number",
  "notes": "Anything we should know? (optional)",
  "placeholder": "For example, a stain you would like us to check",
  "care": "My items are machine-washable and tumble-dry-safe. I understand the weight adjustment and minimum charge.",
  "shared": "I understand other customers can access the bag area. I will label every bag with my booking reference.",
  "total": "Estimated total",
  "finalPrice": "AUD · Final price confirmed after weighing",
  "testButton": "Send test email alert",
  "noPayment": "Testing only. No payment will be taken.",
  "unavailable": "Unavailable",
  "spots": "{n} test spaces",
  "summary": "Test summary: {date}, {kg} kg, {detergent}, {price}. Drop before 10am; collect after 3pm once ready. No booking has been placed.",
  "footerHours": "Wash-and-fold: Monday–Saturday · Self-service: daily 6am–midnight",
  "language": "Language",
  "menu": "Menu",
  "home": "Home",
  "photoFront": "Laundry storefront",
  "photoInside": "Inside the laundry",
  "photoVending": "Laundry powder and snack vending machines",
  "chartHour": "Busyness by hour of day",
  "chartDay": "Busyness by day of week",
  "washTitle1": "Tap to pay",
  "washTitle2": "Choose your wash cycle",
  "washTitle3": "Add washing powder",
  "washTitle4": "Press the green button",
  "dryTitle2": "Choose your drying cycle",
  "dryTitle3": "Close the door to start",
  "foldNav": "Wash and fold",
  "testAlertQueued": "Test email queued for the laundry owner. Allow a few minutes. Reference: {ref}.",
  "testAlertSending": "Sending test alert…",
  "testAlertError": "The test email could not be queued. Please try again later."
};
const supported = ['en','zh-CN','zh-TW','ja','ko','hi','id','es','fr','pt-BR','de','ar'];
const cache={en:english}; let current='en',pack=english,request=0;
const t=(key,values={})=>(pack[key]||english[key]||key).replace(/\{(\w+)\}/g,(_,k)=>String(values[k]??''));
window.SiteI18n={t,get language(){return current;}};
const picker=document.getElementById('site-language');
function render(){
 document.documentElement.lang=current==='en'?'en-AU':current;
 document.documentElement.dir=current==='ar'?'rtl':'ltr';
 document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=el.hasAttribute("data-step-text")?t(el.dataset.i18n).replace(/^[0-9٠-٩۰-۹]+[.．、)\s]+/u,""):t(el.dataset.i18n);});
 for(const attr of ['placeholder','alt','aria-label'])document.querySelectorAll('[data-i18n-'+attr+']').forEach(el=>el.setAttribute(attr,t(el.getAttribute('data-i18n-'+attr))));
 picker.setAttribute('aria-label',t('language'));picker.value=current;
 document.title=(location.pathname.includes('wash-fold')?t('foldTitle'):t('selfTitle'))+' | Reservoir St Laundry';
 window.dispatchEvent(new Event('site-language-change'));
}
async function setLanguage(code){
 if(!supported.includes(code))code='en'; const version=++request;
 try{
  if(!cache[code]){const r=await fetch('/i18n/'+code+'.json?v=20261225-email-test');if(!r.ok)throw Error('Language unavailable');cache[code]=await r.json();}
  if(version!==request)return;
  current=code;pack=cache[code];render();
  try{localStorage.setItem('rssl-language',code);}catch{}
  document.getElementById('language-error')?.remove();
 }catch{
  picker.value=current;
  if(!document.getElementById('language-error')){const e=document.createElement('span');e.id='language-error';e.className='language-status';e.setAttribute('role','status');e.textContent='Language could not load. Please try again.';picker.parentNode.append(e);}
 }
}
picker.addEventListener('change',()=>setLanguage(picker.value));
const menu=document.getElementById('hamburger'),links=document.getElementById('navLinks');
menu.addEventListener('click',()=>{const open=links.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
links.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false');}));
let saved='en';try{saved=localStorage.getItem('rssl-language')||'en';}catch{}
render();setLanguage(saved);
})();
