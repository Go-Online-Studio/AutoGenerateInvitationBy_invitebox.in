'use strict';
// Render the original theme files entirely in the visitor's browser.
function fillInvitation(doc, info) {
  const one = selector => doc.querySelector(selector);
  const all = selector => [...doc.querySelectorAll(selector)];
  const locale = 'en-GB';
  const day = value => new Date(value + 'T12:00:00Z');
  const part = (value, options) => day(value).toLocaleDateString(locale, {...options, timeZone:'UTC'});
  const clock = value => {
    const [h,m] = value.split(':');
    return (+h % 12 || 12) + ':' + m + (+h < 12 ? ' AM' : ' PM');
  };
  // The date and venue elements in some themes also contain illustrated icons.
  function label(node, value) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE || child.nodeName === 'BR') child.remove();
    }
    node.append(doc.createTextNode(value));
  }
  const wedding = info.events.Wedding;
  const first = info.first.trim(), second = info.second.trim();
  const pair = first + ' & ' + second;
  const names = {Sourabh:first,Tejaswini:second,SOURABH:first.toUpperCase(),TEJASWINI:second.toUpperCase(),'S & T':first[0].toUpperCase()+' & '+second[0].toUpperCase()};
  const substitute = text => text.replace(/Sourabh|Tejaswini|SOURABH|TEJASWINI|S & T/g, key => names[key]);
  const walker = doc.createTreeWalker(doc.documentElement, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node=walker.currentNode;
    if (!['SCRIPT','STYLE'].includes(node.parentNode.nodeName)) node.nodeValue=substitute(node.nodeValue);
  }
  for (const n of all('[aria-label],[alt],input[value]')) {
    for (const a of ['aria-label','alt','value']) if(n.hasAttribute(a)) n.setAttribute(a,substitute(n.getAttribute(a)));
  }
  all('.guess-circle').slice(0,2).forEach((n,i)=>n.textContent=[first,second][i][0].toUpperCase());
  doc.documentElement.dataset.couple=pair;
  doc.documentElement.dataset.whatsapp=info.whatsapp;
  one('#intro-overlay').dataset.opening=info.opening;
  all('.family-parents,.family-grand').forEach((n,i)=>{if(info.family[i])n.textContent=info.family[i];else n.remove();});
  const when=[wedding.date.slice(8),part(wedding.date,{month:'long'}),wedding.date.slice(0,4)].join(' · ');
  all('.env-date,.env-tagline,.gift-wrapper-date').forEach(n=>n.textContent=when);
  one('.reveal-date').textContent=when.toUpperCase();
  one('.reveal-day').textContent=part(wedding.date,{weekday:'long'})+' · '+'Muhurat '+clock(wedding.time);
  for(const card of all('.event-card')) {
    const event=info.events[card.querySelector('.event-name').textContent.trim()];
    if(!event){card.remove();continue;}
    label(card.querySelector('.event-date'),part(event.date,{day:'2-digit',month:'short',year:'numeric'}).toUpperCase()+' · '+clock(event.time));
    label(card.querySelector('.event-venue'),[event.venue,event.address].filter(Boolean).join(', '));
  }
  for(const input of all('input[name="events"]')) {
    const event=info.events[input.value], row=input.closest('label');
    if(event)row.querySelector('span').textContent=input.value+' ('+part(event.date,{day:'2-digit',month:'short'})+')';
    else row.remove();
  }
  one('.venue-title').textContent=wedding.venue;
  label(one('.venue-address'),info.address);
  const query=encodeURIComponent(wedding.venue+', '+info.address);
  one('iframe[src*="maps"]').src='https://www.google.com/maps?q='+query+'&output=embed';
  one('.venue-map-btn').href='https://www.google.com/maps/search/?api=1&query='+query;
  if(info.message.trim()){
    const original=/Two hearts, two families, and a lifetime of cherished memories begin with your blessings and presence\.|We are getting married! Mark your calendar and be a part of our wedding celebrations\./;
    for(const n of all('p'))for(const child of n.childNodes)if(child.nodeType===3 && original.test(child.nodeValue))child.nodeValue=child.nodeValue.replace(original,()=>info.message.trim());
  }
  const modes={original:'xMidYMid slice',whole:'xMidYMid meet',top:'xMidYMin slice',bottom:'xMidYMax slice'};
  all('.arch-photo-svg image').forEach((n,i)=>n.setAttribute('preserveAspectRatio',modes[info.fits[i]]));
}

async function renderInvitation(info, uploads, themesURL) {
  const base=new URL(info.theme+'/',themesURL);
  async function get(path) {
    const response=await fetch(new URL(path,base));
    if(!response.ok)throw Error('Could not load '+path+'. Try again.');
    return response;
  }
  const doc=new DOMParser().parseFromString(await (await get('index.html')).text(),'text/html');
  // Embed the original styles and scripts in their original order.
  doc.querySelector('link[as="style"]')?.remove();
  // Image preloads point at temporary theme paths and are unnecessary once
  // the image data is embedded directly in the exported file.
  doc.querySelectorAll('link[rel="preload"][as="image"]').forEach(n=>n.remove());
  const style=doc.createElement('style');
  style.textContent=await (await get('style.css')).text();
  doc.querySelector('link[href="style.css"]').replaceWith(style);
  await Promise.all([...doc.querySelectorAll('script[src]')].map(async n=>{
    const code=await (await get(n.getAttribute('src'))).text();
    n.removeAttribute('src'); n.textContent=code;
  }));
  const prefix='__invite_'+crypto.getRandomValues(new Uint32Array(4)).join('_')+'_';
  const source=doc.documentElement.outerHTML;
  const pattern=/(["'])((?:\.\.\/\.\.\/common\/|media\/)[\w. /-]+\.(?:svg|jpe?g|png|webp|mp3))\1/gi;
  const paths=[...new Set([...source.matchAll(pattern)].map(m=>m[2]))];
  const ids=new Map(paths.map((p,i)=>[p,prefix+i+'__']));
  const embedded=await Promise.all(paths.map(async path=>{
    const match=path.match(/coupleImages(8|2|7|9)\.webp$/);
    const blob=match?uploads[['8','2','7','9'].indexOf(match[1])]:await (await get(path)).blob();
    return new Promise((resolve,reject)=>{
      const reader=new FileReader(); reader.onerror=()=>reject(Error('Could not read invitation media.'));
      reader.onload=()=>resolve(reader.result); reader.readAsDataURL(blob);
    });
  }));
  const marked=source.replace(pattern,(_,quote,path)=>quote+ids.get(path)+quote);
  const result=new DOMParser().parseFromString(marked,'text/html');
  fillInvitation(result,info);
  // Replace every placeholder with its embedded data URL now. This avoids
  // blob:null media references, which some file viewers and mobile webviews block.
  const output='<!doctype html>'+result.documentElement.outerHTML.replace(new RegExp(prefix+'([0-9]+)__','g'),(_,i)=>embedded[+i]);
  if(/__invite_[\w-]+_\d+__|blob:null\/|(?:src|href)=["'](?:media\/|\.\.\/\.\.\/common\/)/i.test(output))throw Error('An invitation image is still linked to a temporary or missing file. Please retry.');
  return new Blob([output],{type:'text/html;charset=utf-8'});
}
