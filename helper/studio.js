'use strict';
// Each screen retains its answers when the couple goes Back or edits the review.
const $ = s => document.querySelector(s);
const assets = new URL('../invitebox-wedding/themes/',document.currentScript.src).href;
const events = ['Mehndi','Haldi','Sangeet','Reception'];
const slots = ['Cover portrait','Gallery photo 1','Gallery photo 2','Gallery photo 3'];
const sizes = ['736 × 1104','736 × 1105','735 × 889','835 × 1061'];
const textures = {crimson:'CrimsonSilkTexture.jpg',emerald:'Emerald_Green_BG.webp',indigo:'BG_Indigo.webp',burgundy:'maroon_silk_folds.webp',terracotta:'DeepTerracottaStuccoTexture.webp'};
const state = {message:'',theme:'',opening:'',first:'',second:'',family:['','','',''],address:'',whatsapp:'',events:{Wedding:{}},fits:Array(4).fill('original')};
const selected = new Set(), photos = Array(4).fill(null), drafts = {};
let catalog, position=0, version=0, editing=false, busy=false, resultURL='';
const form=$('#form'), fields=$('#fields'), next=$('#next'), error=$('#error');
function el(tag,text,props={}){
  const node=document.createElement(tag);
  if(text!==null) node.textContent=text;
  Object.assign(node,props);
  return node;
}
function steps(){
  return ['theme','opening','first','second','family','Wedding','address','ceremonies',...events.filter(n=>selected.has(n)),...slots,'message','whatsapp','review'];
}
const title = {message:'Add a personal invitation message',theme:'Choose your design',opening:'How should your invitation open?',first:'What is the first partner’s name?',second:'What is the second partner’s name?',family:'Add your family dedication',Wedding:'When and where is the wedding?',address:'What is the wedding venue’s full address?',ceremonies:'Which other celebrations will you host?',whatsapp:'Where should WhatsApp replies go?',review:'Review your invitation'};
const hint = {message:'Optional. Leave this blank to keep the design’s original invitation wording.',theme:'Preview any of the five original designs before continuing.',opening:'You can try the animation in the sample invitation.',family:'Optional. Enter each line as you want guests to read it.',Wedding:'Use the local date and time at the venue.',address:'Include the city and postal code. Guests will see this address and a Google Maps link.',ceremonies:'The wedding is already included. Select any additional events.',whatsapp:'Include the country code. For example, +91 98765 43210.'};
function field(label,type,value,save,required=true){
  const id='entry'+fields.querySelectorAll('.entry').length;
  fields.append(el('label',label,{className:'field',htmlFor:id}));
  const n=el(type==='textarea'?'textarea':'input',null,{id,className:'entry',required,value:value||''});
  if(type!=='textarea') n.type=type;
  n.oninput=()=>{save(n.value); check(n);};
  n.onblur=()=>check(n);
  fields.append(n);return n;
}
function phoneDigits(s){return s.trim().replace(/^\+/,'').replace(/[\s()-]/g,'');}
function check(n){
  n.setCustomValidity('');
  if(n.required && !n.value.trim()) n.setCustomValidity('Please enter '+n.labels[0].textContent.toLowerCase()+'.');
  if(n.type==='tel' && !/^[1-9][0-9]{6,14}$/.test(phoneDigits(n.value))) n.setCustomValidity('Use a country code and 7–15 digits, for example +91 98765 43210.');
  if(n.type==='date' && n.value && !/^\d{4}-\d{2}-\d{2}$/.test(n.value)) n.setCustomValidity('Choose a date with a four-digit year.');
  n.setAttribute('aria-invalid',String(!n.validity.valid));
  const bad=fields.querySelector('.entry[aria-invalid="true"]');
  error.textContent=bad ? bad.validationMessage : '';
  return n.validity.valid;
}
function choice(group,key,label,texture){
  const wrap=el('label',null,{className:'choice'});
  if(texture){const sw=el('span',null,{className:'swatch'});sw.style.backgroundImage='url("'+assets+key+'/media/'+texture+'")';wrap.append(sw);}
  const input=el('input',null,{type:'radio',name:group,value:key,checked:state[group]===key});
  input.onchange=()=>{state[group]=key;error.textContent='';previewLink();};
  wrap.append(input,el('span',label));return wrap;
}
function previewLink(){
  const a=$('#sample');if(!a) return;
  a.hidden=!state.theme;
  if(state.theme) a.href=assets+state.theme+'/index.html?opening='+(state.opening||'door');
}
function eventFields(name){
  const data=name==='Wedding'?state.events.Wedding:(drafts[name]||={});
  field('Date','date',data.date,v=>data.date=v);
  field('Local start time','time',data.time,v=>data.time=v).step=60;
  field('Venue','text',data.venue,v=>data.venue=v);
  if(name!=='Wedding')field('Event address (optional)','text',data.address,v=>data.address=v,false);
}
// The framing preview uses the selected design's actual SVG mask and decorations.
async function framePreview(i,stamp){
  const photo=photos[i];if(!photo)return;
  const base=new URL(assets+state.theme+'/',location.href).href;
  const response=await fetch(base+'index.html');
  if(!response.ok)throw Error('The theme preview could not load.');
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  if(stamp!==version||photos[i]!==photo)return;
  const wraps=doc.querySelectorAll('.arch-photo-wrap');
  const frame=wraps[i].cloneNode(true);
  const img=frame.querySelector('image');
  img.setAttribute('href',photo.url);
  img.setAttribute('preserveAspectRatio',{original:'xMidYMid slice',whole:'xMidYMid meet',top:'xMidYMin slice',bottom:'xMidYMax slice'}[state.fits[i]]);
  const iframe=$('.photo-frame');
  iframe.srcdoc='<base href="'+base+'"><link rel="stylesheet" href="style.css"><style>html,body{display:grid!important;place-items:center;width:100%;height:100%;margin:0;background:#eee7dd;overflow:hidden}.arch-photo-wrap{width:170px!important;max-width:100%!important;height:auto!important;margin:0!important;position:relative!important;transform:none!important}</style>'+doc.querySelector('svg:has(#arch-inner-clip)').outerHTML+frame.outerHTML;
}
function upload(i){
  const stamp=version;
  fields.append(el('p','Original photo: '+sizes[i]+' pixels. Frame proportions: '+catalog[state.theme].frame+'. JPG, JPEG, PNG, GIF, WebP or AVIF, up to 12 MiB.',{className:'meta'}));
  const picker=el('input',null,{type:'file',id:'photo',accept:'.webp,.avif,.jpg,.jpeg,.png,.gif,image/gif,image/webp,image/avif,image/jpeg,image/png'});
  fields.append(el('label','Choose '+slots[i].toLowerCase(),{className:'field',htmlFor:'photo'}),picker);
  const caption=el('p',photos[i]?.label||'Choose a photo to see it in the frame.',{className:'meta'});fields.append(caption);
  const iframe=el('iframe',null,{className:'photo-frame',title:'Photo in the original frame',hidden:!photos[i]});fields.append(iframe);
  fields.append(el('label','Photo framing',{className:'field',htmlFor:'fit'}));
  const fit=el('select',null,{id:'fit'});for(const [v,t] of Object.entries({original:'Original centre crop',whole:'Fit entire rectangle',top:'Keep the top in view',bottom:'Keep the bottom in view'}))fit.add(new Option(t,v));
  fit.value=state.fits[i];fields.append(fit);
  function update(){framePreview(i,stamp).catch(e=>{if(stamp===version)error.textContent=e.message;});}
  fit.onchange=()=>{state.fits[i]=fit.value;update();};
  let attempt=0;
  picker.onchange=async()=>{
    const current=++attempt,file=picker.files[0];
    if(photos[i]) URL.revokeObjectURL(photos[i].url);
    photos[i]=null;iframe.hidden=true;caption.textContent='';error.textContent='';
    if(!file)return;
    let url;
    try{
      if(file.size>12*1024*1024)throw Error('Choose a photo of 12 MiB or smaller.');
      const b=new Uint8Array(await file.slice(0,64).arrayBuffer()),sig=String.fromCharCode(...b);
      if(!(/^GIF8[79]a/.test(sig)||sig.startsWith('\xff\xd8\xff')||sig.startsWith('\x89PNG\r\n\x1a\n')||(sig.startsWith('RIFF')&&sig.slice(8,12)==='WEBP')||(sig.slice(4,8)==='ftyp'&&/avif|avis/.test(sig.slice(8)))))throw Error('Choose a JPG, PNG, GIF, WebP or AVIF image.');
      url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();
      if(stamp!==version||current!==attempt){URL.revokeObjectURL(url);return;}
      const label=file.name+' · '+img.naturalWidth+' × '+img.naturalHeight+' px';
      photos[i]={file,url,label};caption.textContent=label;iframe.hidden=false;error.textContent='';update();
    }catch(e){if(url)URL.revokeObjectURL(url);if(stamp===version&&current===attempt)error.textContent=e.name==='EncodingError'?'This browser could not read the photo. Try another image.':e.message;}
  };
  if(photos[i])update();
}
function review(){
  const schedule=Object.fromEntries([...Object.entries(drafts).filter(([n])=>selected.has(n)),['Wedding',state.events.Wedding]].map(([n,e])=>[n,[e.date,e.time,e.venue,e.address].filter(Boolean).join(' · ')]));
  const rows={message:state.message||'Original wording',theme:catalog[state.theme].name,opening:state.opening,first:state.first,second:state.second,family:state.family.filter(Boolean).join(' / ')||'Omitted',...schedule,address:state.address,ceremonies:[...selected].join(', ')||'Wedding only',...Object.fromEntries(slots.map((s,i)=>[s,photos[i].label])),whatsapp:'+'+phoneDigits(state.whatsapp)};
  for(const [key,value] of Object.entries(rows)){
    const row=el('div',null,{className:'review'}), edit=el('button','Edit',{type:'button'});
    edit.setAttribute('aria-label','Edit '+key);edit.onclick=()=>{editing=true;position=steps().indexOf(key);draw();};
    row.append(el('strong',({first:'First name',second:'Second name',whatsapp:'WhatsApp'}[key]||key[0].toUpperCase()+key.slice(1))),el('span',value),edit);fields.append(row);
  }
}
function draw(){
  version++;fields.replaceChildren();error.textContent='';
  const list=steps(),key=list[position],photo=slots.indexOf(key);
  $('#stage').textContent='Step '+(position+1)+' of '+list.length;
  $('#progress').max=list.length;$('#progress').value=position+1;
  $('#title').textContent=title[key]|| (photo>=0?key:'Schedule your '+key);
  $('#hint').textContent=hint[key]||(photo>=0?'Photo '+(photo+1)+' of 4. Check faces inside the arch before continuing.':'');
  $('#back').disabled=!position;next.textContent=key==='review'?'Create invitation':'Continue →';
  if(['theme','opening'].includes(key)){
    const grid=el('div',null,{className:'choices'});fields.append(grid);
    const options=key==='theme'?Object.entries(catalog).map(([k,v])=>[k,v.name,textures[k]]):[['door','Opening doors'],['envelope','Sealed envelope'],['ribbon','Untie the ribbon']];
    for(const [k,t,sw] of options)grid.append(choice(key,k,t,sw));
    fields.append(el('a','Open sample invitation ↗',{id:'sample',target:'_blank',rel:'noopener',className:'preview'}));previewLink();
  }else if(key==='message'){field('Custom message','textarea',state.message,v=>state.message=v,false);
  }else if(key==='family'){
    ['First partner’s parents','First partner’s grandparents','Second partner’s parents','Second partner’s grandparents'].forEach((t,i)=>field(t,'text',state.family[i],v=>state.family[i]=v,false));
  }else if(key==='ceremonies'){
    for(const name of events){
      const box=el('input',null,{type:'checkbox',checked:selected.has(name)});box.onchange=()=>box.checked?selected.add(name):selected.delete(name);
      const l=el('label',null,{className:'option'});l.append(box,' '+name);fields.append(l);
    }
  }else if(key==='Wedding'||events.includes(key))eventFields(key);
  else if(photo>=0)upload(photo);
  else if(key==='review')review();
  else field({first:'First partner’s name',second:'Second partner’s name',address:'Full address',whatsapp:'WhatsApp number'}[key],key==='address'?'textarea':key==='whatsapp'?'tel':'text',state[key],v=>state[key]=v);
  $('#title').focus({preventScroll:true});
}
$('#back').onclick=()=>{if(position>0){if(next.hidden){next.hidden=false;}else{editing=false;position--;}draw();}};
form.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const key=steps()[position];
  for(const n of fields.querySelectorAll('.entry'))if(!check(n)){n.focus();return;}
  if(['theme','opening'].includes(key)&&!state[key]){error.textContent='Select an option to continue.';return;}
  if(slots.includes(key)&&!photos[slots.indexOf(key)]){error.textContent='Choose a readable photo before continuing.';return;}
  if(key!=='review'){
    if(editing){
      const incomplete=events.find(n=>selected.has(n)&&(!drafts[n]?.date || !drafts[n]?.time || !drafts[n]?.venue?.trim()));
      position=steps().indexOf(incomplete || 'review');
      if(!incomplete)editing=false;
    }else position++;
    draw();return;
  }
  busy=true;next.disabled=true;$('#back').disabled=true;
  try{
    const payload={...state,whatsapp:phoneDigits(state.whatsapp),events:{Wedding:state.events.Wedding,...Object.fromEntries([...selected].map(n=>[n,drafts[n]]))}};
    const invitation=await renderInvitation(payload,photos.map(p=>p.file),assets);
    if(resultURL)URL.revokeObjectURL(resultURL);
    resultURL=URL.createObjectURL(invitation);
    const preview=el('a','Open your invitation',{href:resultURL,target:'_blank',rel:'noopener',className:'download'});
    const save=el('a','Save HTML',{href:resultURL,download:'index.html'});
    $('#title').textContent='Your invitation is ready';
    $('#hint').textContent='Open the preview and check all four photos. Save the HTML when it looks right.';
    const publish=el('aside',null,{className:'publish-hint'});
    const publishTitle=el('strong','Want a live link to share?');
    const publishText=el('p','Put the downloaded index.html file in a new folder, upload that folder to Netlify Drop, then share the website link it gives you.');
    const publishLink=el('a','Open Netlify Drop ↗',{href:'https://app.netlify.com/drop',target:'_blank',rel:'noopener noreferrer'});
    publish.append(publishTitle,publishText,publishLink);
    fields.replaceChildren(preview,' ',save,publish);next.hidden=true;
  }catch(e){error.textContent=e.message;}
  finally{busy=false;next.disabled=false;$('#back').disabled=false;}
};
$('#back').addEventListener('click',()=>{next.hidden=false;});
fetch(assets+'catalog.json').then(r=>{if(!r.ok)throw Error();return r.json();}).then(c=>{catalog=c;draw();}).catch(()=>{error.textContent='Could not load the designs. Check that the site includes the themes folder, then reload.';});
