import { escapeHTML as esc, uid, today, afterDays, downloadFile } from './demo-shared.js';

// These independent browser demos reproduce the projects' public workflows.
// Data is fictional and held by the shell's isolated session store. No API calls.
const dateLabel = value => new Date(`${value}T12:00:00`).toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' });
const asset = (context, file) => `${context.assetsBase}demos/websites/${file}`;
const nav = (items, view) => items.map(([key,label]) => `<button type="button" data-view="${key}"${key===view?' aria-current="page"':''}>${label}</button>`).join('');
const options = (items, selected) => items.map(value=>`<option value="${esc(value)}"${value===selected?' selected':''}>${esc(value)}</option>`).join('');
const notice = message => message ? `<p class="site-notice" role="status">${esc(message)}</p>` : '';
const textValue = (form, key) => String(new FormData(form).get(key) ?? '').trim();
const setFocus = root => root.querySelector('[data-view-heading]')?.focus({preventScroll:true});
function validateForm(form) {
  for (const field of form.elements) {
    if (field.required && typeof field.value === 'string' && !field.value.trim()) {
      field.setCustomValidity('Please fill out this field.');
      field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
      field.reportValidity();
      return false;
    }
  }
  return form.reportValidity();
}

function tlc(root, context) {
  const services = [
    ['Swedish Relaxation Massage','60 minutes','Long, slow strokes for a quiet, unhurried treatment.'],
    ['Deep Tissue Massage','60 minutes','Focused massage for shoulders and backs that carry tension.'],
    ['Hot Stone Therapy','75 minutes','Warm basalt stones and a slow full-body treatment.'],
    ['Aromatherapy Massage','60 minutes','A gentle massage with a chosen essential-oil blend.'],
    ['Head, Neck & Shoulders','30 minutes','A shorter seated treatment.'],
    ['Reflexology','45 minutes','A quiet treatment focused on the feet.'],
  ];
  const storage = context.store(()=>({view:'home',selected:services[0][0],filter:'all',requests:[
    {id:'TLC-SAMPLE-101',name:'Jordan Sample',email:'jordan@example.com',service:'Deep Tissue Massage',date:afterDays(2),time:'11:00',notes:'Fictional example request.',status:'pending',staffNote:''},
    {id:'TLC-SAMPLE-102',name:'Morgan Sample',email:'morgan@example.com',service:'Swedish Relaxation Massage',date:afterDays(3),time:'14:00',notes:'Sample appointment for the demo.',status:'accepted',staffNote:''},
  ],receipt:null}));
  let state = storage.load();
  let message = '';
  const save = () => storage.save(state);
  function render(focus=false) {
    let content='';
    if(state.view==='home') content=`<section class="tlc-hero"><p class="site-eyebrow">Welcome to TLC</p><h2 tabindex="-1" data-view-heading>Relax<br>your body</h2><p>Unhurried massage and wellness therapy in a quiet room, given with care.</p><button type="button" data-view="book">Book a visit</button></section><div class="site-main site-grid"><section><h3>Care, given gently</h3><p>Explore a treatment, request a sample appointment, then see how the request appears for the practice.</p><button type="button" data-view="treatments">Explore treatments</button></section><section><h3>Try both sides</h3><p class="site-muted">This portfolio demo includes the customer request and a staff booking queue. Every record is fictional.</p><button type="button" data-view="staff">Open staff view</button></section></div>`;
    if(state.view==='treatments') content=`<div class="site-main"><p class="site-eyebrow">Treatments</p><h2 tabindex="-1" data-view-heading>Time for yourself.</h2><div class="site-grid">${services.map(([name,duration,description])=>`<article class="site-card"><h3>${name}</h3><p class="site-muted">${duration}</p><p>${description}</p><button type="button" class="site-primary" data-treatment="${name}">Book ${name}</button></article>`).join('')}</div></div>`;
    if(state.view==='book') content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>Book a visit.</h2><p>Choose a treatment and a preferred time. Use the sample details below to try the form.</p><form data-form="tlc-booking" class="site-stack"><div class="site-grid"><label>Your name<input name="name" required maxlength="120" value="Alex Sample" autocomplete="off"></label><label>Email<input type="email" name="email" required maxlength="200" value="alex@example.com" autocomplete="off"></label><label>Treatment<select aria-label="Treatment" name="service">${options(services.map(item=>item[0]),state.selected)}</select></label><label>Preferred date<input type="date" name="date" min="${today()}" value="${afterDays(1)}" required></label><label>Preferred time<select aria-label="Preferred time" name="time">${options(['09:00','10:00','11:00','12:00','14:00','15:00','16:00'],'10:00')}</select></label></div><label>Anything else? (optional)<textarea aria-label="Anything else? (optional)" name="notes" maxlength="1000" placeholder="Use a fictional note to try the request."></textarea></label><p class="site-muted">Demo availability. This creates a sample request in your demo staff queue only.</p><div><button class="site-primary" type="submit">Send request</button></div></form></div>`;
    if(state.view==='receipt') {
      const r=state.requests.find(entry=>entry.id===state.receipt);
      content=`<div class="site-main"><section class="site-success"><h2 tabindex="-1" data-view-heading>Demo request received.</h2><p role="status">Your sample ${esc(r?.service||'treatment')} request is now in the staff queue. No appointment or email has been created.</p>${r?`<dl class="site-booking-summary"><dt>Reference</dt><dd>${esc(r.id)}</dd><dt>Name</dt><dd>${esc(r.name)}</dd><dt>Requested</dt><dd>${dateLabel(r.date)} at ${esc(r.time)}</dd><dt>Status</dt><dd>${esc(r.status)}</dd></dl>`:''}<div class="site-actions"><button class="site-primary" type="button" data-view="staff">See request in staff view</button><button type="button" data-view="book">Try another request</button></div></section></div>`;
    }
    if(state.view==='staff') {
      const requests=state.requests.filter(r=>state.filter==='all'||r.status===state.filter);
      content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>Booking requests.</h2><p class="site-muted">Sample staff view. Accept, decline or complete a request and add a private demo note.</p>${notice(message)}<div class="site-tabs" aria-label="Filter booking requests">${['all','pending','accepted','declined','completed'].map(value=>`<button type="button" data-filter="${value}" aria-pressed="${state.filter===value}">${value==='all'?'All requests':value[0].toUpperCase()+value.slice(1)}</button>`).join('')}</div><div class="site-stack">${requests.length?requests.map(r=>`<article class="site-card" data-request-id="${esc(r.id)}"><div class="site-row"><h3>${esc(r.name)}</h3><span class="site-status">${esc(r.status)}</span></div><p>${esc(r.service)} · ${dateLabel(r.date)} · ${esc(r.time)}</p><p class="site-small">${esc(r.email)} · ${esc(r.id)}</p>${r.notes?`<p>${esc(r.notes)}</p>`:''}<form data-form="tlc-status" data-id="${esc(r.id)}" class="site-stack"><label>Request status<select aria-label="Request status" name="status">${options(['pending','accepted','declined','completed'],r.status)}</select></label><label>Staff note<textarea aria-label="Staff note" name="staffNote" maxlength="1000">${esc(r.staffNote)}</textarea></label><div><button type="submit">Save request</button></div></form></article>`).join(''):'<p class="site-empty">No sample requests with this status.</p>'}</div></div>`;
    }
    root.innerHTML=`<div class="website-demo tlc-demo"><nav class="site-nav" aria-label="TLC demo navigation"><span class="site-brand"><img src="${context.assetsBase}project-icons/tlc-massage-wellness.svg" alt="">TLC Massage Wellness</span>${nav([['home','Home'],['treatments','Treatments'],['book','Book a visit'],['staff','Staff view']],state.view)}</nav>${content}</div>`;
    if(focus)setFocus(root);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button'); if(!button)return;
    if(button.dataset.view){state.view=button.dataset.view;message='';save();render(true);}
    if(button.dataset.treatment){state.selected=button.dataset.treatment;state.view='book';save();render(true);}
    if(button.dataset.filter){state.filter=button.dataset.filter;message='';save();render();}
  });
  root.addEventListener('submit',event=>{
    const form=event.target;if(!form.dataset.form)return;event.preventDefault();
    if(!validateForm(form))return;
    if(form.dataset.form==='tlc-booking'){
      const date=textValue(form,'date'),service=textValue(form,'service');
      if(date<today()||!services.some(item=>item[0]===service))return;
      const request={id:uid('TLC').toUpperCase(),name:textValue(form,'name'),email:textValue(form,'email'),service,date,time:textValue(form,'time'),notes:textValue(form,'notes'),status:'pending',staffNote:''};
      state.requests.unshift(request);state.receipt=request.id;state.view='receipt';state.filter='all';save();render(true);
    }
    if(form.dataset.form==='tlc-status'){
      const request=state.requests.find(r=>r.id===form.dataset.id);if(!request)return;
      request.status=textValue(form,'status');request.staffNote=textValue(form,'staffNote');
      message=`Saved ${request.name}’s sample request as ${request.status}.`;save();render(true);
    }
  });
  render();
}

function briefbooth(root, context) {
  const services=[['Introductory consultation','30 minutes'],['Project planning','60 minutes'],['Follow-up session','30 minutes']];
  const times=['09:00','10:30','12:00','14:00','15:30','17:00'];
  const storage=context.store(()=>({view:'book',step:1,draft:{name:'Alex Sample',email:'alex@example.com',service:services[0][0],method:'Zoom',notes:'',date:afterDays(1),time:'10:30'},appointments:[],receipt:null,editing:null}));
  let state=storage.load();let message='';
  const save=()=>storage.save(state);
  function summary(a){return `<dl class="site-booking-summary"><dt>Service</dt><dd>${esc(a.service)}</dd><dt>When</dt><dd>${dateLabel(a.date)} at ${esc(a.time)} (your local time)</dd><dt>Connect</dt><dd>${esc(a.method)}</dd><dt>Name</dt><dd>${esc(a.name)}</dd><dt>Email</dt><dd>${esc(a.email)}</dd>${a.notes?`<dt>Notes</dt><dd>${esc(a.notes)}</dd>`:''}</dl>`;}
  function render(focus=false){
    const d=state.draft;let content='';
    if(state.view==='book'){
      const progress=`<ol class="site-progress" aria-label="Booking progress">${['About you','Consultation','Choose a time','Review'].map((label,i)=>`<li${state.step===i+1?' aria-current="step"':''}>${i+1}. ${label}</li>`).join('')}</ol>`;
      let step='';
      if(state.step===1) step=`<h2 tabindex="-1" data-view-heading>Let’s start with you.</h2><p>A few quick answers, then we’ll find a time. No account needed.</p><form data-form="brief-about" class="site-stack"><div class="site-grid"><label>Your name<input name="name" required maxlength="120" autocomplete="off" value="${esc(d.name)}"></label><label>Email address<input name="email" type="email" required maxlength="200" autocomplete="off" value="${esc(d.email)}"></label></div><p class="site-muted">Use these fictional details to try the demo. Nothing is sent to a consultant.</p><button class="site-primary" type="submit">Continue</button></form>`;
      if(state.step===2)step=`<h2 tabindex="-1" data-view-heading>What can Alex help with?</h2><form data-form="brief-service" class="site-stack"><label>Consultation<select aria-label="Consultation" name="service">${services.map(([name,duration])=>`<option value="${name}"${d.service===name?' selected':''}>${name} · ${duration}</option>`).join('')}</select></label><label>How would you like to connect?<select aria-label="How would you like to connect?" name="method">${options(['Zoom','Phone call','Google Meet'],d.method)}</select></label><label>What would you like to discuss? (optional)<textarea aria-label="What would you like to discuss? (optional)" name="notes" maxlength="1000">${esc(d.notes)}</textarea></label><div class="site-actions"><button type="button" data-step="1">Back</button><button class="site-primary" type="submit">Choose a time</button></div></form>`;
      if(state.step===3)step=`<h2 tabindex="-1" data-view-heading>Choose a time.</h2><p class="site-muted">Sample availability, shown in your local time.</p><form data-form="brief-time" class="site-stack"><label>Date<input type="date" name="date" min="${today()}" max="${afterDays(60)}" value="${esc(d.date)}" required></label><fieldset><legend>Available times</legend><div class="brief-times">${times.map(time=>`<button type="button" data-time="${time}" aria-pressed="${time===d.time}">${time}</button>`).join('')}</div></fieldset><input type="hidden" name="time" value="${esc(d.time)}"><div class="site-actions"><button type="button" data-step="2">Back</button><button class="site-primary" type="submit">Review booking</button></div></form>`;
      if(state.step===4)step=`<h2 tabindex="-1" data-view-heading>Review your booking.</h2>${summary(d)}<p class="site-muted">Confirming creates a sample appointment in this demo only. No meeting, message or payment is sent.</p><div class="site-actions"><button type="button" data-step="3">Change time</button><button type="button" class="site-primary" data-confirm-booking>Confirm demo booking</button></div>`;
      content=`<div class="brief-layout"><aside class="brief-profile"><div class="brief-avatar" aria-hidden="true">AM</div><h2>Alex Morgan</h2><p>Business &amp; growth consultant</p><p>A little clarity goes a long way. Let’s talk through your next move.</p><p class="site-muted">Example consultant</p></aside><section class="site-main">${progress}${step}</section></div>`;
    }
    if(state.view==='receipt'){
      const a=state.appointments.find(item=>item.id===state.receipt);
      content=`<div class="site-main"><section class="site-success"><h2 tabindex="-1" data-view-heading>Demo booking confirmed.</h2><p role="status">Your sample appointment is saved in this browser session. No real appointment or email was created.</p>${a?summary(a):''}<div class="site-actions"><button type="button" class="site-primary" data-view="appointments">Manage appointments</button>${a?`<button type="button" data-calendar="${esc(a.id)}">Download sample calendar event</button>`:''}<button type="button" data-new-booking>Book another</button></div></section></div>`;
    }
    if(state.view==='appointments')content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>Your sample appointments.</h2>${notice(message)}${state.appointments.length?`<div class="site-stack">${state.appointments.map(a=>`<article class="site-card" data-appointment="${esc(a.id)}"><div class="site-row"><h3>${esc(a.service)}</h3><span class="site-status">${a.status==='cancelled'?'Cancelled':'Confirmed'}</span></div>${summary(a)}<div class="site-actions">${a.status!=='cancelled'?`<button type="button" data-reschedule="${esc(a.id)}">Reschedule</button><button type="button" data-cancel="${esc(a.id)}">Cancel appointment</button><button type="button" data-calendar="${esc(a.id)}">Download sample calendar event</button>`:''}</div></article>`).join('')}</div>`:'<p class="site-empty">No sample appointments yet. Try making a booking.</p>'}<div class="site-actions"><button class="site-primary" type="button" data-new-booking>Book another</button></div></div>`;
    root.innerHTML=`<div class="website-demo briefbooth-demo"><nav class="site-nav" aria-label="BriefBooth demo navigation"><span class="site-brand"><img src="${context.assetsBase}project-icons/briefbooth.svg" alt="">BriefBooth</span>${nav([['book','Book a consultation'],['appointments','My appointments']],state.view)}</nav>${content}</div>`;if(focus)setFocus(root);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.view){if(button.dataset.view==='book'&&state.view!=='book'){state.step=1;state.editing=null;}state.view=button.dataset.view;message='';save();render(true);}
    if(button.dataset.step){
      const form=root.querySelector('form');if(form){for(const key of ['name','email','service','method','notes','date','time'])if(form.elements[key])state.draft[key]=textValue(form,key);}
      state.step=Number(button.dataset.step);save();render(true);
    }
    if(button.dataset.time){state.draft.date=root.querySelector('[name=date]').value;state.draft.time=button.dataset.time;save();render();root.querySelector(`[data-time="${button.dataset.time}"]`)?.focus();}
    if(button.hasAttribute('data-confirm-booking')){
      const id=state.editing||uid('BB').toUpperCase();
      const a={...state.draft,id,status:'confirmed'};
      state.appointments=state.editing?state.appointments.map(item=>item.id===id?a:item):[a,...state.appointments];
      state.receipt=id;state.editing=null;state.view='receipt';save();render(true);
    }
    if(button.hasAttribute('data-new-booking')){state.editing=null;state.step=1;state.view='book';state.draft.date=afterDays(1);save();render(true);}
    if(button.dataset.reschedule){const a=state.appointments.find(item=>item.id===button.dataset.reschedule);state.draft={...a};state.editing=a.id;state.step=3;state.view='book';save();render(true);}
    if(button.dataset.cancel){const a=state.appointments.find(item=>item.id===button.dataset.cancel);a.status='cancelled';message='Sample appointment cancelled. No message was sent.';save();render(true);}
    if(button.dataset.calendar){
      const a=state.appointments.find(item=>item.id===button.dataset.calendar);if(!a)return;
      const start=new Date(`${a.date}T${a.time}:00`),end=new Date(start.getTime()+(a.service==='Project planning'?60:30)*60000);
      const stamp=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
      const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//4u Digital//Portfolio Demo//EN','BEGIN:VEVENT',`UID:${a.id}@demo.example`,`DTSTAMP:${stamp(new Date())}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(end)}`,'SUMMARY:DEMO - BriefBooth sample appointment','DESCRIPTION:Portfolio demo only. This is not a real appointment.','END:VEVENT','END:VCALENDAR'].join('\r\n');
      downloadFile('briefbooth-demo.ics',content,'text/calendar');
    }
  });
  root.addEventListener('submit',event=>{
    const form=event.target;if(!form.dataset.form)return;event.preventDefault();if(!validateForm(form))return;
    if(form.dataset.form==='brief-about'){state.draft.name=textValue(form,'name');state.draft.email=textValue(form,'email');state.step=2;}
    if(form.dataset.form==='brief-service'){for(const key of ['service','method','notes'])state.draft[key]=textValue(form,key);state.step=3;}
    if(form.dataset.form==='brief-time'){state.draft.date=textValue(form,'date');state.draft.time=textValue(form,'time');state.step=4;}
    save();render(true);
  });
  render();
}

function pixelated(root,context){
  const records=[
    {id:'r1',title:'Midnight Window',artist:'The Sample Sessions',genre:'Jazz'},
    {id:'r2',title:'After the Last Train',artist:'Demo Orchestra',genre:'Soul'},
    {id:'r3',title:'Parallel Streets',artist:'Example Assembly',genre:'Electronic'},
    {id:'r4',title:'Side A / Side B',artist:'The Fictional Four',genre:'Rock'},
    {id:'r5',title:'Basement Radio',artist:'Demo Orchestra',genre:'Jazz'},
    {id:'r6',title:'Window Seat',artist:'Example Assembly',genre:'Soul'},
  ];
  const storage=context.store(()=>({view:'home',menu:'specialty-cocktails',genre:'All',search:'',saved:[],events:[
    {id:'evt1',title:'Sample vinyl listening night',date:afterDays(1),time:'19:00',description:'Explore a fictional listening-night listing and try the reservation flow.',type:'Listening session'},
    {id:'evt2',title:'Sample DJ night',date:afterDays(3),time:'20:00',description:'A sample evening event showing the venue calendar and ticket details.',type:'DJ set'},
    {id:'evt3',title:'Sample record swap',date:afterDays(8),time:'16:00',description:'A fictional afternoon listing for a community event.',type:'Record swap'},
  ],event:null,reservations:[],receipt:null,month:today().slice(0,7)}));
  let state=storage.load(),message='';
  const save=()=>storage.save(state);
  const image=name=>asset(context,`pixelated/${name}`);
  const eventCard=e=>`<article class="site-card"><p class="site-eyebrow">${dateLabel(e.date)} · ${esc(e.time)}</p><h3>${esc(e.title)}</h3><p>${esc(e.type)}</p><button type="button" data-event="${e.id}">View event</button></article>`;
  function render(focus=false){
    let content='';
    if(state.view==='home')content=`<img class="site-hero-image" src="${image('storefront-wide-night.webp')}" alt="Pixelated Records storefront at night"><section class="pixelated-title"><p class="site-eyebrow">Records. Bar. Event space.</p><h2 tabindex="-1" data-view-heading>Come on in.</h2><p>A photographic walkthrough of the original venue website.</p><button class="site-primary" type="button" data-view="inside">Enter Pixelated Records</button></section>`;
    if(state.view==='inside')content=`<img class="site-hero-image" src="${image('interior-solid.webp')}" alt="Interior of Pixelated Records, with record bins, the DJ booth and bar"><div class="site-main"><h2 tabindex="-1" data-view-heading>Find your corner.</h2><div class="site-grid-three"><section class="site-card"><h3>Browse the records</h3><p>Explore a sample collection and save a few picks.</p><button type="button" data-view="records">Go to the records</button></section><section class="site-card"><h3>Pull up a stool</h3><p>Read the original drinks menu by category.</p><button type="button" data-view="bar">Go to the bar</button></section><section class="site-card"><h3>See what’s on</h3><p>Try sample events, calendar dates and reservations.</p><button type="button" data-view="events">Go to the DJ booth</button></section></div></div>`;
    if(state.view==='bar'){
      const category=pixelatedMenu.find(item=>item.id===state.menu)||pixelatedMenu[0];
      content=`<img class="site-hero-image" src="${image('bar-room-wide.webp')}" alt="Original bar photograph with the wooden counter and plum wallpaper"><div class="site-main"><h2 tabindex="-1" data-view-heading>The bar menu.</h2><p class="site-muted">Original menu supplied for the website, dated October 26, 2026. Portfolio demonstration; current venue availability may differ.</p><div class="site-tabs" aria-label="Drinks categories">${pixelatedMenu.map(c=>`<button type="button" data-menu="${c.id}" aria-pressed="${state.menu===c.id}">${esc(c.title)}</button>`).join('')}</div><section class="site-card"><h3>${esc(category.title)}</h3>${category.description?`<p class="site-muted">${esc(category.description)}</p>`:''}<ul class="site-list">${category.items.map(item=>`<li><div class="site-row"><strong>${esc(item.name)}</strong><span>${esc(item.price)}</span></div>${item.description?`<p class="site-muted">${esc(item.description)}</p>`:''}</li>`).join('')}</ul></section></div>`;
    }
    if(state.view==='records'){
      const filtered=records.filter(r=>(state.genre==='All'||r.genre===state.genre)&&(r.title+' '+r.artist).toLowerCase().includes(state.search.toLowerCase()));
      content=`<img class="site-hero-image" src="${image('records-solid.webp')}" alt="Original photograph of the venue's record shop"><div class="site-main"><h2 tabindex="-1" data-view-heading>Dig through the records.</h2><p class="site-muted">Fictional records demonstrate browsing and saving. This is not the shop’s real inventory.</p>${notice(message)}<form data-form="record-search" class="site-inline-form"><label>Find a sample record<input name="search" type="search" maxlength="100" value="${esc(state.search)}" placeholder="Search title or artist"></label><button type="submit">Search records</button><button type="button" data-clear-records>Clear search</button></form><div class="site-tabs" aria-label="Record genres">${['All','Jazz','Soul','Electronic','Rock'].map(genre=>`<button type="button" data-genre="${genre}" aria-pressed="${state.genre===genre}">${genre}</button>`).join('')}</div><p class="site-muted">${state.saved.length} saved ${state.saved.length===1?'record':'records'}</p><div class="site-grid">${filtered.length?filtered.map(r=>`<article class="site-card"><p class="site-eyebrow">${r.genre}</p><h3>${r.title}</h3><p>${r.artist}</p><button type="button" data-save-record="${r.id}" aria-pressed="${state.saved.includes(r.id)}">${state.saved.includes(r.id)?'Remove saved record':'Save record'}</button></article>`).join(''):'<p class="site-empty">No matching sample records. Try another search or genre.</p>'}</div></div>`;
    }
    if(state.view==='events')content=`<img class="site-hero-image" src="${image('dj-booth-solid.webp')}" alt="Original DJ booth photograph"><div class="site-main"><h2 tabindex="-1" data-view-heading>What’s happening.</h2><p class="site-muted">Sample events for this interactive portfolio demo. These are not real venue announcements.</p><div class="site-grid">${state.events.map(eventCard).join('')}</div></div>`;
    if(state.view==='calendar'){
      const [year,month]=state.month.split('-').map(Number),first=new Date(year,month-1,1),days=new Date(year,month,0).getDate();
      const events=state.events.filter(e=>e.date.startsWith(state.month));
      let calendar=Array.from({length:first.getDay()},()=>'<span aria-hidden="true"></span>').join('');
      for(let day=1;day<=days;day++){
        const date=`${state.month}-${String(day).padStart(2,'0')}`,event=state.events.find(e=>e.date===date);
        calendar+=`<button type="button" data-calendar-date="${date}"${event?' class="site-calendar-event"':''} aria-label="${dateLabel(date)}${event?`, ${esc(event.title)}`:', no sample events'}">${day}${event?'<small>Event</small>':''}</button>`;
      }
      content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>The event calendar.</h2><div class="site-row"><button type="button" data-month="-1" aria-label="Previous month">Previous</button><h3>${first.toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h3><button type="button" data-month="1" aria-label="Next month">Next</button></div><p class="calendar-agenda-note site-muted">Choose an event below. Use Previous and Next to browse months.</p><div class="site-calendar" aria-label="Sample event dates">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=>`<span>${day}</span>`).join('')}${calendar}</div>${notice(message)}<div class="site-grid">${events.length?events.map(eventCard).join(''):'<p class="site-empty">No sample events this month.</p>'}</div><div class="site-actions"><button type="button" data-current-month>Back to this month</button></div></div>`;
    }
    if(state.view==='event'){
      const e=state.events.find(item=>item.id===state.event);
      content=`<div class="site-main"><p class="site-eyebrow">${dateLabel(e.date)} · ${esc(e.time)}</p><h2 tabindex="-1" data-view-heading>${esc(e.title)}</h2><p>${esc(e.description)}</p><p class="site-muted">Sample event only. No tickets are sold and no real space is reserved.</p><form class="site-card site-stack" data-form="pixel-rsvp"><h3>Reserve a sample ticket</h3><div class="site-grid"><label>Name<input name="name" required maxlength="120" value="Alex Sample" autocomplete="off"></label><label>Email<input name="email" type="email" required maxlength="200" value="alex@example.com" autocomplete="off"></label><label>Tickets<select aria-label="Tickets" name="quantity">${options(['1','2','3','4'],'1')}</select></label></div><button type="submit" class="site-primary">Reserve sample ticket</button></form><div class="site-actions"><button type="button" data-view="events">Back to events</button></div></div>`;
    }
    if(state.view==='receipt'){
      const r=state.reservations.find(item=>item.id===state.receipt),e=state.events.find(item=>item.id===r?.event);
      content=`<div class="site-main"><section class="site-success"><h2 tabindex="-1" data-view-heading>Sample ticket reserved.</h2><p role="status">This is a demo confirmation. No real ticket, reservation, payment or email was created.</p><p><strong>${esc(e?.title||'Sample event')}</strong></p><p>${esc(r?.name||'')} · ${r?.quantity||1} ${r?.quantity===1?'ticket':'tickets'}</p><p class="site-muted">Reference ${esc(r?.id||'')}</p><div class="site-actions"><button type="button" data-view="reservations">View my sample tickets</button><button type="button" data-view="events">Explore more events</button></div></section></div>`;
    }
    if(state.view==='reservations')content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>My sample tickets.</h2>${notice(message)}<div class="site-stack">${state.reservations.length?state.reservations.map(r=>`<article class="site-card"><h3>${esc(state.events.find(e=>e.id===r.event)?.title||'Sample event')}</h3><p>${esc(r.name)} · ${r.quantity} ${r.quantity===1?'ticket':'tickets'} · ${r.cancelled?'Cancelled':'Reserved'}</p>${!r.cancelled?`<button type="button" data-cancel-reservation="${r.id}">Cancel sample reservation</button>`:''}</article>`).join(''):'<p class="site-empty">No sample tickets yet.</p>'}</div><div class="site-actions"><button type="button" data-view="events">Find an event</button></div></div>`;
    root.innerHTML=`<div class="website-demo pixelated-demo"><nav class="site-nav" aria-label="Pixelated Records demo navigation"><span class="site-brand"><img src="${image('logo-light.png')}" alt="Pixelated Records"></span>${nav([['home','Home'],['inside','Inside'],['records','Records'],['bar','Bar'],['events','Events'],['calendar','Calendar'],['reservations','My tickets']],state.view)}</nav>${content}</div>`;if(focus)setFocus(root);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.view){state.view=button.dataset.view;message='';save();render(true);}
    if(button.dataset.menu){state.menu=button.dataset.menu;save();render();root.querySelector(`[data-menu="${state.menu}"]`)?.focus();}
    if(button.dataset.genre){state.genre=button.dataset.genre;message='';save();render();root.querySelector(`[data-genre="${state.genre}"]`)?.focus();}
    if(button.hasAttribute('data-clear-records')){state.search='';state.genre='All';message='';save();render(true);}
    if(button.dataset.saveRecord){const id=button.dataset.saveRecord;state.saved=state.saved.includes(id)?state.saved.filter(item=>item!==id):[...state.saved,id];message=state.saved.includes(id)?'Record added to your sample collection.':'Record removed from your sample collection.';save();render();root.querySelector(`[data-save-record="${id}"]`)?.focus();}
    if(button.dataset.event){state.event=button.dataset.event;state.view='event';save();render(true);}
    if(button.dataset.month){const [y,m]=state.month.split('-').map(Number),date=new Date(y,m-1+Number(button.dataset.month),1);state.month=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`;message='';save();render(true);}
    if(button.hasAttribute('data-current-month')){state.month=today().slice(0,7);message='';save();render(true);}
    if(button.dataset.calendarDate){const e=state.events.find(item=>item.date===button.dataset.calendarDate);if(e){state.event=e.id;state.view='event';}else message=`No sample events on ${dateLabel(button.dataset.calendarDate)}.`;save();render(true);}
    if(button.dataset.cancelReservation){state.reservations.find(item=>item.id===button.dataset.cancelReservation).cancelled=true;message='Sample reservation cancelled.';save();render(true);}
  });
  root.addEventListener('submit',event=>{
    const form=event.target;if(!form.dataset.form)return;event.preventDefault();if(!validateForm(form))return;
    if(form.dataset.form==='record-search'){state.search=textValue(form,'search');message='';save();render(true);}
    if(form.dataset.form==='pixel-rsvp'){
      const r={id:uid('PIX').toUpperCase(),event:state.event,name:textValue(form,'name'),email:textValue(form,'email'),quantity:Number(textValue(form,'quantity')),cancelled:false};
      state.reservations.unshift(r);state.receipt=r.id;state.view='receipt';save();render(true);
    }
  });
  render();
}

function pins(root,context){
  const storage=context.store(()=>({view:'home',submissions:[
    {id:'decision-1',text:'I confidently boarded the train going in the opposite direction.',name:'Anonymous',shown:false},
    {id:'decision-2',text:'I signed up for a pottery class because I thought it said poetry.',name:'Jamie Sample',shown:false},
  ],lineup:[{id:'act-1',name:'Riley Example',minutes:5},{id:'act-2',name:'Sam Example',minutes:5},{id:'act-3',name:'Jordan Example',minutes:8}],currentAct:0,screenDecision:null,timer:{running:false,remaining:300,end:null},reservations:[],receipt:null}));
  let state=storage.load(),message='';
  const save=()=>storage.save(state);
  const image=name=>asset(context,`pins/${name}`);
  const remaining=()=>state.timer.running?Math.max(0,Math.ceil((state.timer.end-Date.now())/1000)):state.timer.remaining;
  const clock=()=>{const value=remaining();return `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;};
  function render(focus=false){
    let content='';
    if(state.view==='home')content=`<section class="pins-hero"><div><p class="site-eyebrow">Original stand-up · New York City</p><h2 tabindex="-1" data-view-heading>Jokes that<br><span>leave a mark.</span></h2><p>Explore a sample show, try an audience submission, and run the producer’s screen.</p><div class="site-actions"><button type="button" class="site-primary" data-view="shows">Find a show</button><button type="button" data-view="audience">Try audience participation</button></div></div><img class="pins-art" src="${image('pins-and-needles-flames-on-dark.svg')}" alt="Original Pins and Needles flame artwork"></section>`;
    if(state.view==='shows')content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>Find a show.</h2><p class="site-muted">Fictional event for the portfolio demo; not a real performance announcement.</p><article class="site-card"><p class="site-eyebrow">${dateLabel(afterDays(7))} · Doors 8:30 pm · Show 9 pm</p><h3>Pins &amp; Needles: Sample Night</h3><p>An example of a show page, lineup and guest-list request.</p><ul>${state.lineup.map(act=>`<li>${esc(act.name)}</li>`).join('')}</ul><form data-form="pins-rsvp" class="site-stack"><div class="site-grid"><label>Your name<input name="name" maxlength="120" required value="Alex Sample" autocomplete="off"></label><label>Email<input name="email" type="email" maxlength="200" required value="alex@example.com" autocomplete="off"></label><label>Guests<select aria-label="Guests" name="guests">${options(['1','2','3','4'],'1')}</select></label></div><button type="submit" class="site-primary">Join sample guest list</button></form></article></div>`;
    if(state.view==='receipt')content=`<div class="site-main"><section class="site-success"><h2 tabindex="-1" data-view-heading>You’re on the demo guest list.</h2><p role="status">Sample confirmation only. No real show reservation, ticket or email was created.</p><p>Reference ${esc(state.receipt||'')}</p><div class="site-actions"><button type="button" class="site-primary" data-view="audience">Try the audience form</button><button type="button" data-view="producer">See producer view</button></div></section></div>`;
    if(state.view==='audience')content=`<div class="site-main"><div class="site-grid"><section><img class="pins-art" src="${image('bad-decisions-dice-on-dark.svg')}" alt="Original Bad Decisions dice artwork"><h2 tabindex="-1" data-view-heading>Tell us a bad decision.</h2><p>Try a fictional submission. Then switch to producer view to see it arrive.</p></section><form data-form="pins-decision" class="site-card site-stack"><label>Your bad decision<textarea aria-label="Your bad decision" name="decision" maxlength="800" required placeholder="Make up an example for the demo."></textarea></label><label>Your name (optional)<input name="name" maxlength="80" placeholder="A fictional name" autocomplete="off"></label><label class="site-check"><input type="checkbox" name="anonymous" checked>Keep my name private</label><p class="site-muted">This stays in your demo session. It is not sent to a real show.</p><button type="submit" class="site-primary">Submit decision</button></form></div>${notice(message)}</div>`;
    if(state.view==='submitted')content=`<div class="site-main"><section class="site-success"><h2 tabindex="-1" data-view-heading>Your sample decision is in.</h2><p role="status">Open producer view to choose whether it appears on the demo show screen.</p><div class="site-actions"><button type="button" class="site-primary" data-view="producer">Open producer view</button><button type="button" data-view="audience">Try another submission</button></div></section></div>`;
    if(state.view==='producer')content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>Run the sample show.</h2><p class="site-muted">Local practice controls. These do not connect to the real show.</p>${notice(message)}<div class="site-grid"><section class="site-stack"><h3>Audience submissions</h3>${state.submissions.map(s=>`<article class="site-card" data-decision-id="${esc(s.id)}"><p>${esc(s.text)}</p><p class="site-muted">${esc(s.name)}</p><button type="button" data-show-decision="${esc(s.id)}" ${state.screenDecision===s.id?'disabled':''}>${state.screenDecision===s.id?'On the demo screen':'Show on screen'}</button></article>`).join('')}<button type="button" data-hide-decision>Hide audience message</button></section><section class="site-stack"><h3>Lineup</h3><ol class="site-list">${state.lineup.map((act,i)=>`<li><strong>${esc(act.name)}</strong> · ${act.minutes} min<div class="site-actions"><button type="button" data-move-act="${act.id}" data-direction="-1"${i===0?' disabled':''} aria-label="Move ${esc(act.name)} earlier">Move up</button><button type="button" data-move-act="${act.id}" data-direction="1"${i===state.lineup.length-1?' disabled':''} aria-label="Move ${esc(act.name)} later">Move down</button></div></li>`).join('')}</ol><form data-form="pins-lineup" class="site-card site-stack"><h4>Add a performer</h4><label>Performer name<input name="name" required maxlength="80" placeholder="Example performer"></label><label>Set length in minutes<input name="minutes" type="number" required min="1" max="30" value="5"></label><button type="submit">Add performer</button></form><section class="site-card"><h4>Sample guest list</h4>${state.reservations.length?`<ul>${state.reservations.map(r=>`<li>${esc(r.name)} · ${r.guests} ${r.guests===1?'guest':'guests'}</li>`).join('')}</ul>`:'<p class="site-muted">Try a guest-list request from Shows.</p>'}</section><button type="button" class="site-primary" data-view="screen">Open show screen</button></section></div></div>`;
    if(state.view==='screen'){
      const act=state.lineup[state.currentAct],decision=state.submissions.find(s=>s.id===state.screenDecision);
      content=`<div class="site-main"><h2 tabindex="-1" data-view-heading>Sample show screen.</h2><div class="pins-screen"><p class="site-eyebrow">${act?'On stage':'Show complete'}</p><h3>${act?esc(act.name):'Thanks for watching.'}</h3>${act?`<output data-show-clock aria-label="Time remaining" style="font-size:3rem;font-variant-numeric:tabular-nums">${clock()}</output>`:''}${decision?`<blockquote><p>${esc(decision.text)}</p><footer>${esc(decision.name)}</footer></blockquote>`:'<p class="site-muted">Audience messages appear here when selected by the producer.</p>'}</div><div class="site-actions">${act?`<button type="button" class="site-primary" data-timer-toggle>${state.timer.running?'Pause timer':remaining()===act.minutes*60?'Start timer':'Resume timer'}</button><button type="button" data-timer-reset>Reset timer</button><button type="button" data-next-act>${state.currentAct===state.lineup.length-1?'End show':'Next performer'}</button>`:'<button type="button" data-restart-show>Restart sample show</button>'}<button type="button" data-view="producer">Back to producer view</button></div></div>`;
    }
    root.innerHTML=`<div class="website-demo pins-demo"><nav class="site-nav" aria-label="Pins and Needles demo navigation"><span class="site-brand">Pins &amp; Needles</span>${nav([['home','Home'],['shows','Shows'],['audience','Audience'],['producer','Producer'],['screen','Show screen']],state.view)}</nav>${content}</div>`;if(focus)setFocus(root);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.view){state.view=button.dataset.view;message='';save();render(true);}
    if(button.dataset.showDecision){state.screenDecision=button.dataset.showDecision;message='Selected audience message for the sample show screen.';save();render(true);}
    if(button.hasAttribute('data-hide-decision')){state.screenDecision=null;message='Audience message hidden from the sample screen.';save();render(true);}
    if(button.dataset.moveAct){const index=state.lineup.findIndex(act=>act.id===button.dataset.moveAct),next=index+Number(button.dataset.direction);if(next<0||next>=state.lineup.length)return;[state.lineup[index],state.lineup[next]]=[state.lineup[next],state.lineup[index]];state.timer={running:false,remaining:(state.lineup[state.currentAct]?.minutes||5)*60,end:null};message='Sample lineup updated.';save();render(true);}
    if(button.hasAttribute('data-timer-toggle')){if(state.timer.running)state.timer={running:false,remaining:remaining(),end:null};else state.timer={running:true,remaining:remaining(),end:Date.now()+remaining()*1000};save();render();}
    if(button.hasAttribute('data-timer-reset')){state.timer={running:false,remaining:(state.lineup[state.currentAct]?.minutes||5)*60,end:null};save();render();}
    if(button.hasAttribute('data-next-act')){state.currentAct++;state.timer={running:false,remaining:(state.lineup[state.currentAct]?.minutes||0)*60,end:null};save();render(true);}
    if(button.hasAttribute('data-restart-show')){state.currentAct=0;state.timer={running:false,remaining:state.lineup[0].minutes*60,end:null};save();render(true);}
  });
  root.addEventListener('submit',event=>{
    const form=event.target;if(!form.dataset.form)return;event.preventDefault();if(!validateForm(form))return;
    if(form.dataset.form==='pins-rsvp'){
      const r={id:uid('PINS').toUpperCase(),name:textValue(form,'name'),email:textValue(form,'email'),guests:Number(textValue(form,'guests'))};state.reservations.unshift(r);state.receipt=r.id;state.view='receipt';
    }
    if(form.dataset.form==='pins-decision'){
      const text=textValue(form,'decision');if(!text)return;
      state.submissions.unshift({id:uid(),text,name:form.elements.anonymous.checked?'Anonymous':textValue(form,'name')||'Anonymous',shown:false});state.view='submitted';
    }
    if(form.dataset.form==='pins-lineup'){state.lineup.push({id:uid(),name:textValue(form,'name'),minutes:Number(textValue(form,'minutes'))});message='Sample performer added to the lineup.';}
    save();render(true);
  });
  const interval=setInterval(()=>{const output=root.querySelector('[data-show-clock]');if(output)output.textContent=clock();if(state.timer.running&&remaining()===0){state.timer={running:false,remaining:0,end:null};save();if(state.view==='screen')render();}},250);
  render();
  return ()=>clearInterval(interval);
}

function film(root,context){
  const storage=context.store({view:'home',still:0,inquiry:null});let state=storage.load();
  const stills=[['home','Opening film still'],['cast','Cast film still'],['crew','Crew film still'],['awards','Awards film still'],['contact','Contact film still']];
  const laurels=[
    ['altff-winner.png','AltFF — Winner, Best Writer (Super Short, Spring 2026)'],['jersey-devil.png','The Jersey Devil Film Festival — Official Selection'],['lic-best-micro-short.png','Long Island Cinema Festival — Best Micro Short 2026'],['altff-director.png','AltFF — Best Director Nominee 2026'],['altff-selection.png','AltFF — Official Selection 2026'],['east-village.png','East Village New York Film Festival — Official Selection 2026'],['empire-state.png','Empire State Film Festival — Official Selection 2026'],['empire-state-micro-short-nominee.png','Empire State Film Festival — Best Micro Short Nominee 2026'],['giggle-shitz.png','Giggle Shitz Film Festival — Official Selection'],['lic-cinematographer.png','Long Island Cinema Festival — Best Cinematographer 2026'],['lic-micro-short-nominee.png','Long Island Cinema Festival — Best Micro Short Nominee 2026'],['lic-official-selection.png','Long Island Cinema Festival — Official Selection 2026'],['haha-fest.png','HaHa Fest — Official Selection 2026'],['les-lower-east-side.png','LES — Lower East Side Festival of the Arts — Official Selection 2026'],
  ];
  const image=file=>asset(context,`film/${file}`),save=()=>storage.save(state);
  const credits=rows=>`<div class="film-credit-grid">${rows.map(([role,name])=>`<div class="film-credit"><span>${role}</span><strong>${name}</strong></div>`).join('')}</div>`;
  function render(focus=false){
    let content='',backdrop=['home','cast','crew','awards','contact'].includes(state.view)?state.view:'home';
    if(state.view==='home')content=`<p class="site-eyebrow">A micro short</p><h2 class="film-title" tabindex="-1" data-view-heading>Oh Shit,<br>Did We Just Kill a Guy?</h2><p>Written and created by Taylor Drew · Directed by Oscar Monroy</p><div class="site-actions" style="justify-content:center"><button type="button" data-view="cast">Meet the cast</button><button type="button" data-view="gallery">Explore film stills</button></div><div class="film-laurels">${laurels.slice(0,4).map(([file,alt])=>`<img src="${image(`laurels/${file}`)}" alt="${esc(alt)}">`).join('')}</div>`;
    if(state.view==='cast')content=`<p class="site-eyebrow">The cast</p><h2 tabindex="-1" data-view-heading>Cast.</h2>${credits([['Starring','Taylor Drew'],['Starring','Adiel Kay'],['Featuring','Evan Kash']])}`;
    if(state.view==='crew')content=`<p class="site-eyebrow">Behind the film</p><h2 tabindex="-1" data-view-heading>Crew.</h2>${credits([['Written &amp; Created by','Taylor Drew'],['Directed by','Oscar Monroy'],['Director of Photography','Mike Cerisano'],['Costume Design','Taylor Drew'],['Asst. Camera &amp; Grip','Miguel Dusauzay'],['Music','Jared Bailey']])}`;
    if(state.view==='awards')content=`<p class="site-eyebrow">Selections &amp; awards</p><h2 tabindex="-1" data-view-heading>Festival laurels.</h2><div class="film-laurels">${laurels.map(([file,alt])=>`<img src="${image(`laurels/${file}`)}" alt="${esc(alt)}" loading="lazy">`).join('')}</div><p class="site-muted">Original film artwork and credits from the published project.</p>`;
    if(state.view==='gallery'){
      const [key,alt]=stills[state.still];
      content=`<h2 tabindex="-1" data-view-heading>Film stills.</h2><figure class="film-gallery"><img src="${image(`stills/still-${key}.webp`)}" alt="${alt}"><figcaption>${state.still+1} of ${stills.length} · ${alt}</figcaption></figure><div class="site-actions" style="justify-content:center"><button type="button" data-still="-1" aria-label="Previous film still">Previous</button><button type="button" data-still="1" aria-label="Next film still">Next</button></div>`;
    }
    if(state.view==='contact')content=`<h2 tabindex="-1" data-view-heading>Press &amp; screenings.</h2><p>Try a sample inquiry in this portfolio version.</p><form data-form="film-inquiry" class="film-contact site-stack"><label>Your name<input name="name" required maxlength="120" value="Alex Sample" autocomplete="off"></label><label>Email<input name="email" type="email" required maxlength="200" value="alex@example.com" autocomplete="off"></label><label>Inquiry type<select aria-label="Inquiry type" name="kind">${options(['Screening inquiry','Press inquiry','General question'],'Screening inquiry')}</select></label><label>Message<textarea aria-label="Message" name="message" required maxlength="1000" placeholder="Write a fictional inquiry for the demo."></textarea></label><p class="site-small">This demo does not contact the filmmakers.</p><button type="submit" class="site-primary">Send demo inquiry</button></form>`;
    if(state.view==='receipt')content=`<h2 tabindex="-1" data-view-heading>Sample inquiry received.</h2><div class="film-contact"><p role="status">Your ${esc(state.inquiry?.kind?.toLowerCase()||'inquiry')} was recorded in this demo only. No message was sent.</p><p>${esc(state.inquiry?.message||'')}</p><button type="button" data-view="home">Return to the film</button></div>`;
    root.innerHTML=`<div class="website-demo film-demo"><nav class="site-nav" aria-label="Film demo navigation">${nav([['home','Film'],['cast','Cast'],['crew','Crew'],['awards','Awards'],['gallery','Stills'],['contact','Contact']],state.view)}</nav><section class="film-stage"><img class="film-backdrop" src="${image(`stills/still-${backdrop}.webp`)}" alt="">${content}</section></div>`;if(focus)setFocus(root);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.view){state.view=button.dataset.view;save();render(true);}
    if(button.dataset.still){state.still=(state.still+Number(button.dataset.still)+stills.length)%stills.length;save();render();root.querySelector(`[data-still="${button.dataset.still}"]`)?.focus();}
  });
  root.addEventListener('submit',event=>{
    const form=event.target;if(form.dataset.form!=='film-inquiry')return;event.preventDefault();if(!validateForm(form))return;
    state.inquiry={name:textValue(form,'name'),email:textValue(form,'email'),kind:textValue(form,'kind'),message:textValue(form,'message')};state.view='receipt';save();render(true);
  });
  render();
}

export const websiteDemos = {
  tlcmassagewellness: tlc,
  'pixelatedrecordsnyc-old-layout': pixelated,
  PinsAndNeedlesComedyWebsite: pins,
  'micro-short-website': film,
  'BriefBooth.com': briefbooth,
};

// Copied from the original source menu, not a claim about current venue prices.
const pixelatedMenu = [{"id":"specialty-cocktails","title":"Specialty cocktails","description":"","visible":true,"items":[{"id":"specialty-cocktails-1","name":"Gucci Lemonade","price":"$13","description":"Gin · Vermouth · Lemon · Simple Syrup · Bitters · Sparkling Water","available":true,"image":""},{"id":"specialty-cocktails-2","name":"Whiskey Winehouse","price":"$13","description":"Whiskey · Red Wine · Lemon · Simple Syrup · Cardamom","available":true,"image":""},{"id":"specialty-cocktails-3","name":"Cherry Funk","price":"$13","description":"Rum · Elderflower · Cherry Blossom · Coconut · Lemon · Pineapple · Ginger Beer","available":true,"image":""}]},{"id":"classic-cocktails","title":"Classic cocktails","description":"Ask about premium spirit pricing.","visible":true,"items":[{"id":"classic-cocktails-1","name":"Margarita","price":"$12","description":"Flavored +$1","available":true,"image":""},{"id":"classic-cocktails-2","name":"Gimlet","price":"$12","description":"","available":true,"image":""},{"id":"classic-cocktails-3","name":"Mojito","price":"$12","description":"","available":true,"image":""},{"id":"classic-cocktails-4","name":"Paloma","price":"$13","description":"","available":true,"image":""},{"id":"classic-cocktails-5","name":"Tom Collins","price":"$13","description":"","available":true,"image":""},{"id":"classic-cocktails-6","name":"Negroni","price":"$13","description":"","available":true,"image":""},{"id":"classic-cocktails-7","name":"Moscow Mule","price":"$13","description":"","available":true,"image":""},{"id":"classic-cocktails-8","name":"Old Fashioned","price":"$13","description":"","available":true,"image":""},{"id":"classic-cocktails-9","name":"Manhattan","price":"$13","description":"","available":true,"image":""},{"id":"classic-cocktails-10","name":"Sidecar","price":"$15","description":"","available":true,"image":""}]},{"id":"sparkling-cocktails","title":"Sparkling cocktails","description":"","visible":true,"items":[{"id":"sparkling-cocktails-1","name":"Mimosa","price":"$11","description":"Prosecco · Orange Juice","available":true,"image":""},{"id":"sparkling-cocktails-2","name":"Rossini","price":"$11","description":"Prosecco · Strawberry","available":true,"image":""},{"id":"sparkling-cocktails-3","name":"Aperol Spritz","price":"$13","description":"Prosecco · Aperol · Soda","available":true,"image":""},{"id":"sparkling-cocktails-4","name":"French 75","price":"$15","description":"Prosecco · Gin · Lemon · Simple Syrup","available":true,"image":""}]},{"id":"beer-cider-seltzer","title":"Beer, cider & seltzer","description":"","visible":true,"items":[{"id":"beer-cider-seltzer-1","name":"White Claw · Black Cherry","price":"$4","description":"Seltzer","available":true,"image":""},{"id":"beer-cider-seltzer-2","name":"Modelo · Especial","price":"$5","description":"Lager","available":true,"image":""},{"id":"beer-cider-seltzer-3","name":"Chelada","price":"$7","description":"Modelo · Lime · Salt","available":true,"image":""},{"id":"beer-cider-seltzer-4","name":"Hudson North · Big Apple Cider","price":"$6","description":"","available":true,"image":""},{"id":"beer-cider-seltzer-5","name":"KCBC · Superhero Sidekicks","price":"$7","description":"Hazy IPA","available":true,"image":""},{"id":"beer-cider-seltzer-6","name":"Back Home · Sumac Gose","price":"$8","description":"Tart Cherry","available":true,"image":""},{"id":"beer-cider-seltzer-7","name":"Allagash · White","price":"$8","description":"Belgian-style Wheat","available":true,"image":""}]},{"id":"wine","title":"Wine by the glass","description":"","visible":true,"items":[{"id":"wine-1","name":"Vigna Madre Kriya","price":"$8","description":"Red · Montepulciano · Italy","available":true,"image":""},{"id":"wine-2","name":"Bernardus","price":"$9","description":"Red · Pinot Noir · Santa Lucia Highlands · 2023","available":true,"image":""},{"id":"wine-3","name":"Gérard Bertrand · Naturae","price":"$10","description":"Red · Cabernet Sauvignon · France · 2024","available":true,"image":""},{"id":"wine-4","name":"Oyster Bay","price":"$9","description":"White · Sauvignon Blanc · New Zealand","available":true,"image":""},{"id":"wine-5","name":"Cave de Lugny Mâcon-Villages","price":"$9","description":"White · Chardonnay · France · 2023","available":true,"image":""},{"id":"wine-6","name":"Viña Echeverría · No Es Pituko","price":"$11","description":"Orange · Chile","available":true,"image":""},{"id":"wine-7","name":"Josh Scott · Bla Bla Bla","price":"$8","description":"Rosé · New Zealand · 2022","available":true,"image":""},{"id":"wine-8","name":"Maschio DOC Treviso Brut","price":"$10","description":"Sparkling · Prosecco · Italy","available":true,"image":""}]},{"id":"highballs","title":"Highballs","description":"","visible":true,"items":[{"id":"highballs-1","name":"Well spirit + mixer","price":"$11","description":"Spirit: Gin · Rum · Tequila · Vodka · Whiskey\nMixer: Club Soda · Tonic · Lemon/Sour · Ginger Ale · Cranberry · Cola · Sugar-Free Cola · Red Bull · Red Bull Sugar-Free","available":true,"image":""}]},{"id":"shots","title":"Shots, neat & rocks","description":"Ask about premium spirit pricing.","visible":true,"items":[{"id":"shots-1","name":"Well shot","price":"$7","description":"1.5 oz","available":true,"image":""},{"id":"shots-2","name":"Well neat or rocks","price":"$9","description":"2 oz","available":true,"image":""}]},{"id":"zero-proof","title":"Zero proof","description":"","visible":true,"items":[{"id":"zero-proof-1","name":"Athletic · Free Wave","price":"$6","description":"Hazy IPA","available":true,"image":""},{"id":"zero-proof-2","name":"Athletic · Fruited Fields","price":"$6","description":"Radler","available":true,"image":""},{"id":"zero-proof-3","name":"Mocktails","price":"$8","description":"","available":true,"image":""}]},{"id":"sodas-juices","title":"Sodas & juices","description":"","visible":true,"items":[{"id":"sodas-juices-1","name":"Drink Palestina","price":"$3","description":"Cola · Sugar-Free Cola · Orange · Lemon-Lime","available":true,"image":""},{"id":"sodas-juices-2","name":"Red Bull","price":"$4","description":"Original · Sugar-Free","available":true,"image":""},{"id":"sodas-juices-3","name":"Ginger Beer","price":"$3","description":"","available":true,"image":""},{"id":"sodas-juices-4","name":"Juices","price":"$3","description":"Pineapple · Orange · Cranberry · Lemonade · Strawberry Lemonade","available":true,"image":""}]},{"id":"coffee","title":"Coffee","description":"Hot · 12 oz / Iced · 16 oz\nOat or almond milk +$1. Syrups +$0.50: Vanilla · Hazelnut · Honey. Sugar-free: French Vanilla · Hazelnut.","visible":true,"items":[{"id":"coffee-1","name":"Espresso","price":"$4","description":"Double +$2","available":true,"image":""},{"id":"coffee-2","name":"Americano","price":"$4","description":"","available":true,"image":""},{"id":"coffee-3","name":"Macchiato","price":"$4","description":"","available":true,"image":""},{"id":"coffee-4","name":"Cortado","price":"$4","description":"","available":true,"image":""},{"id":"coffee-5","name":"Flat White","price":"$5","description":"Hot or iced","available":true,"image":""},{"id":"coffee-6","name":"Cappuccino","price":"$5","description":"Hot or iced","available":true,"image":""},{"id":"coffee-7","name":"Latte","price":"$5","description":"Hot or iced","available":true,"image":""},{"id":"coffee-8","name":"Cold Brew","price":"$5","description":"","available":true,"image":""},{"id":"coffee-9","name":"Pour Over","price":"$6","description":"","available":true,"image":""},{"id":"coffee-10","name":"Specialty Coffee","price":"$8","description":"","available":true,"image":""}]}];
