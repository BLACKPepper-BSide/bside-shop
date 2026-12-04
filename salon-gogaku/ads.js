const publisher='ca-pub-5019025090448812';
const slot='2049774688';
const releasePath='/bside-shop/salon-gogaku/';
let scriptReady;

function loadScript(){
  if(scriptReady)return scriptReady;
  scriptReady=new Promise(resolve=>{
    const script=document.createElement('script');
    script.async=true;
    script.crossOrigin='anonymous';
    script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+publisher;
    script.addEventListener('load',()=>resolve(true),{once:true});
    script.addEventListener('error',()=>resolve(false),{once:true});
    document.head.append(script);
  });
  return scriptReady;
}

async function mountManualAd(container){
  if(location.origin!=='https://blackpepper-bside.github.io'||!location.pathname.startsWith(releasePath))return;
  if(!await loadScript()||!container.isConnected)return;
  const unit=document.createElement('ins');
  unit.className='adsbygoogle';
  unit.style.display='block';
  unit.dataset.adClient=publisher;
  unit.dataset.adSlot=slot;
  unit.dataset.adFormat='horizontal';
  unit.dataset.fullWidthResponsive='true';
  container.append(unit);
  try{(window.adsbygoogle??=[]).push({});}
  catch{unit.remove();}
}

export function renderAdPage(root,markup,page,placement,slotMarkup,languagePicker){
  if(!placement){
    root.innerHTML=markup;
    return;
  }
  const template=document.createElement('template');
  template.innerHTML=markup;
  const content=template.content;
  if(placement==='top')content.querySelector('.subhead').insertAdjacentHTML('afterend',slotMarkup+languagePicker);
  else content.append(document.createRange().createContextualFragment(slotMarkup));
  if(page==='settings'){
    const version=document.createElement('footer');
    version.className='settings-version';
    version.textContent='Ver.1.2.1';
    content.append(version);
  }
  const next=content.querySelector('.ad');
  const current=root.querySelector(':scope > .ad');
  if(current?.dataset.adView===page){
    // Keep the existing slot when language, filters, or the current quiz question changes.
    while(root.firstChild!==current)root.firstChild.remove();
    while(root.lastChild!==current)root.lastChild.remove();
    while(content.firstChild!==next)root.insertBefore(content.firstChild,current);
    next.remove();
    root.append(content);
    return;
  }
  next.dataset.adView=page;
  root.replaceChildren(content);
  void mountManualAd(next);
}
