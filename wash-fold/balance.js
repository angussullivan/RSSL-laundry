(async()=>{
 const token=location.hash.slice(1),message=document.getElementById('message'),button=document.getElementById('pay'),cfg=window.WASH_FOLD_CONFIG;
 history.replaceState(null,'',location.pathname);
 async function request(action){const r=await fetch(cfg.apiUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token})});const d=await r.json();if(!r.ok)throw Error(d.error||'Payment is unavailable. Please contact us.');return d;}
 try{
  if(!cfg.enabled||!cfg.apiUrl||!token)throw Error('This payment link is not available. Please contact us.');
  const data=await request('balance_info');
  message.textContent=data.paid?'This balance has already been paid. Thank you.':`Balance due: ${new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(data.amount_cents/100)}${data.mode==='sandbox'?' — TEST ONLY':''}`;
  button.disabled=data.paid;
  button.onclick=async()=>{button.disabled=true;try{const result=await request('balance_checkout');const url=new URL(result.payment_url);if(!['https://sandbox.connectedpayments.commbank.com.au','https://connectedpayments.commbank.com.au'].includes(url.origin))throw Error('Invalid checkout. Please contact us.');location.assign(url.href);}catch(e){message.textContent=e.message;button.disabled=false;}};
 }catch(e){message.textContent=e.message;}
})();
