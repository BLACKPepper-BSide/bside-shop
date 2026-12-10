import { button,esc,field,select,checkbox,empty } from './ui.js';
import { limits,priceKinds,autoPrice,courseStatus,coursePrice,menuPrice,singleMenuTimes,mixMenuOptions } from './model.js?v=15-hi-qa';
import {numberLocales} from './languages.js?v=15-hi-qa';

const poly=(ja,en,zh,ko,hi)=>({ja,en,zh,ko,hi});
const hindiMenu={
  full:{name:['全身もみほぐし','पूरे शरीर की मालिश'],description:['オイルを使わず、全身をもみほぐします。','बिना तेल के पूरे शरीर की मालिश करते हैं।'],scope:['全身','पूरा शरीर']},
  foot:{name:['足つぼ','पैरों की मालिश'],description:['オイルを使い、ふくらはぎから足裏までほぐします。','तेल लगाकर पिंडलियों से तलवों तक हल्की मालिश करते हैं।'],scope:['ふくらはぎ〜足裏','पिंडलियों से तलवों तक']},
  hand:{name:['ハンド','हाथों की मालिश'],description:['オイルを使い、手のひらから肘までほぐします。','तेल लगाकर हथेलियों से कोहनियों तक हल्की मालिश करते हैं।'],scope:['手のひら〜肘','हथेलियों से कोहनियों तक']},
  head:{name:['ヘッド','सिर और गर्दन की मालिश'],description:['オイルを使わず、首と頭をほぐします。','बिना तेल के सिर और गर्दन की हल्की मालिश करते हैं।'],scope:['首・頭','गर्दन और सिर']},
};
export function menuTranslation(menu,field,lang){
  const values=menu[field];
  if(lang!=='hi')return values[lang];
  if(values.hi!==undefined)return values.hi;
  const fallback=hindiMenu[menu.id]?.[field];
  return fallback&&fallback[0]===values.ja?fallback[1]:'';
}
const hindiNumber=n=>numberLocales.get('hi')?.hiNumber(n).text??String(n);
const guestName=(menu,lang)=>menuTranslation(menu,'name',lang)||(lang==='hi'?'हिंदी नाम उपलब्ध नहीं है':menu.name.ja);
function hindiClock(value){
  const fromLesson=numberLocales.get('hi')?.hindiClock(value).text;
  if(fromLesson)return fromLesson;
  const [hour,minute]=value.split(':').map(Number);
  return minute?`${hour} बजकर ${minute} मिनट`:`${hour} बजे`;
}

export const minute=(n,l)=>({ja:`${n}分`,en:`${n} min`,zh:`${n}分钟`,ko:`${n}분`,hi:`${n} मिनट`}[l]);
const capText=n=>n===Infinity
  ?poly('現在、すべてのコースをご案内できます。どのメニューにされますか？','All our courses are available right now. Which would you like?','目前所有项目都可以安排。请问您想选哪项？','지금은 모든 코스를 이용하실 수 있어요. 어떤 코스로 하시겠어요?','अभी हमारी सभी सेवाएँ उपलब्ध हैं। आपकी पसंद की सेवा कौन-सी है?')
  :poly(`現在、${n}分以下のコースをご案内できます。どのメニューにされますか？`,`We can offer courses of up to ${n} minutes right now. Which would you like?`,`目前可以安排${n}分钟以内的项目。请问您想选哪项？`,`지금은 ${n}분 이내의 코스를 이용하실 수 있어요. 어떤 코스로 하시겠어요?`,`अभी ${n} मिनट तक की सेवाएँ उपलब्ध हैं। आपकी पसंद की सेवा कौन-सी है?`);
const statusTexts={
  now:poly('今すぐご案内できます。','We can see you right away.','现在就可以为您安排。','지금 바로 안내해 드릴 수 있어요.','हम अभी आपकी सेवा शुरू कर सकते हैं।'),
  full:poly('本日は予約でいっぱいです。','We’re fully booked today.','今天的预约已经排满了。','오늘은 예약이 다 찼어요.','आज कोई भी समय खाली नहीं है।'),
  one:poly('お一人ずつのご案内になります。','We can see one person at a time.','我们一次只能为一位客人提供服务。','한 분씩 안내해 드릴게요.','मालिश एक बार में एक ही व्यक्ति के लिए हो सकेगी।'),
};
export function parseArrivalTime(value){
  const input=value.normalize('NFKC').trim();
  const parts=/^(\d{1,2})(\d{2})$/.exec(input)??/^(\d{2}):(\d{2})$/.exec(input);
  if(!parts)return '';
  const [,hour,minute]=parts;
  return Number(hour)<24&&Number(minute)<60?`${hour.padStart(2,'0')}:${minute}`:'';
}
export function statusText(kind,value){
  if(statusTexts[kind])return statusTexts[kind];
  if(kind==='wait')return {...poly(`${value}分ほどお待ちください。`,`Could you please wait about ${value} ${Number(value)===1?'minute':'minutes'}?`,`请您稍等大约${value}分钟。`,`${value}분 정도 기다려 주시겠어요?`,`कृपया लगभग ${value} मिनट इंतज़ार कीजिए।`),hiSpeech:`कृपया लगभग ${hindiNumber(Number(value))} मिनट इंतज़ार कीजिए।`};
  const [hh,mm]=value.split(':').map(Number);
  const english=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',hour:'numeric',minute:'2-digit'}).format(new Date(Date.UTC(2026,0,1,hh,mm)));
  const hiSpeech=`हम ${hindiClock(value)} से आपकी मालिश शुरू कर सकते हैं।`;
  return {...poly(`${hh}時${mm}分からご案内できます。`,`We can see you at ${english}.`,`我们可以在${hh}点${mm===0?'整':mm<10?'零'+mm+'分':mm+'分'}为您安排。`,`${hh}시 ${mm}분부터 안내해 드릴 수 있어요.`,`${hiSpeech} (${value})`),hiSpeech};
}
export function activeCap(settings){
  if(settings.cap==='all')return Infinity;
  return settings.cap==='other'?settings.other:Number(settings.cap);
}
const amount=n=>`¥${n.toLocaleString('ja-JP')}`;
const priceKind=session=>session.priceKind==='auto'?autoPrice():session.priceKind;
const showPrices=(state,session)=>session.showPrices??state.showPrices;
const priceTag=(price,lang)=>price===null?'':`<span class="guest-price">${lang==='hi'?`${amount(price)} जापानी येन`:amount(price)}</span>`;

export function makeReception(state,session){
  const cap=activeCap(session);
  const auto=autoPrice();
  const show=showPrices(state,session);
  const availability=`<section class="panel stack reception-cap">
    <h3>ご案内できる最大施術時間</h3>
    <div class="cap-grid" role="group" aria-label="ご案内できる最大施術時間">
      ${[['all','全コース案内可能'],...limits.map(n=>[String(n),`${n}分以下`]),['other','その他の時間']]
        .map(([value,label])=>button(label,'reception-cap',{value,pressed:session.cap===value})).join('')}
    </div>
    ${session.cap==='other'?field('案内可能な上限（分）','other',session.other||'','number','min="1" max="1440" step="1" inputmode="numeric" data-cap-custom'):''}
    ${button('お客様にメニューを見せる','guest-open',{symbol:'screen',className:'primary guest-open',disabled:session.cap==='other'&&!cap})}
  </section>`;
  const arrival=`<section class="panel stack"><h3>ご案内のタイミング</h3>
    <div class="actions">
    ${Object.entries(statusTexts).map(([key,label])=>button(label.ja,'arrival',{value:key})).join('')}
    </div>
    <form data-form="arrival" class="inline-form">${field('お待ち時間（分）','wait',session.wait,'number','min="1" max="1440" required inputmode="numeric"')}<button>待ち時間を表示</button></form>
    <form data-form="arrival" class="inline-form">
      ${field('案内できる時刻','time',session.time,'text','inputmode="numeric" autocomplete="off" placeholder="例：1330" aria-describedby="arrival-time-error"')}
      <button>開始時刻を表示</button>
      <p id="arrival-time-error" class="arrival-time-error" role="alert" hidden></p>
    </form>
  </section>`;
  const settings=`<details class="panel reception-options">
    <summary>料金表示・メニュー設定</summary>
    <div class="stack">
      ${checkbox('料金を表示する','session-price',show)}
      ${show?select('料金区分','priceKind',[['auto',`自動（${priceKinds[auto]}）`],...Object.entries(priceKinds)],session.priceKind,'data-reception'):''}
      ${button('お店のメニュー設定','go',{value:'menus'})}
    </div>
  </details>`;
  return availability+settings+arrival;
}

const guestStrings={
  hi:{menu:'सेवा चुनिए',time:'मालिश की अवधि चुनिए',review:'आपकी चुनी हुई सेवाएँ',mix:'सेवाएँ मिलाकर चुनिए',back:'वापस',exit:'रिसेप्शन पर वापस जाएँ',play:'सुनें',again:'फिर से चुनें',recommended:'हमारी सिफ़ारिश',clear:'सब हटाएँ',confirm:'चुनी हुई सेवाएँ देखें',total:'कुल समय',oil:'तेल के साथ',noOil:'बिना तेल',scope:'मालिश का क्षेत्र',empty:'इतने समय में कोई सेवा उपलब्ध नहीं है।',note:'यह केवल पुष्टि के लिए है। इससे बुकिंग या भुगतान नहीं होगा।',needTwo:'कृपया कम-से-कम दो सेवाएँ चुनिए।',minimum:n=>`कुल समय कम-से-कम ${n} मिनट होना चाहिए।`,limit:n=>`अधिकतम ${n} मिनट`,decrease:'समय घटाएँ',increase:'समय बढ़ाएँ'},

  en:{menu:'Choose a service',time:'Choose a duration',review:'Your selection',mix:'Combine services',back:'Back',exit:'Back to reception',play:'Read aloud',again:'Choose again',recommended:'Recommended',clear:'Clear all',confirm:'Review selection',total:'Total',oil:'Uses oil',noOil:'No oil',scope:'Treatment area',empty:'No courses are available within this time.',note:'For confirmation only. No booking or payment is made.',needTwo:'Choose at least two services.',minimum:n=>`Minimum total: ${n} minutes.`,limit:n=>`Up to ${n} min`,decrease:'Decrease duration',increase:'Increase duration'},
  zh:{menu:'选择服务项目',time:'选择服务时长',review:'确认您选择的项目',mix:'自由组合项目',back:'返回',exit:'返回接待页面',play:'朗读',again:'重新选择',recommended:'推荐项目',clear:'清空',confirm:'确认所选项目',total:'合计',oil:'使用按摩油',noOil:'不使用按摩油',scope:'服务部位',empty:'目前没有符合这个时长的项目。',note:'仅用于核对所选项目，不会预约或付款。',needTwo:'请选择至少两个项目。',minimum:n=>`总时长至少为${n}分钟。`,limit:n=>`最多${n}分钟`,decrease:'缩短时长',increase:'延长时长'},
  ko:{menu:'메뉴를 선택해 주세요',time:'시간을 선택해 주세요',review:'선택하신 코스',mix:'메뉴 조합하기',back:'뒤로',exit:'접수 화면으로 돌아가기',play:'읽어 주기',again:'다시 선택하기',recommended:'추천 코스',clear:'모두 지우기',confirm:'선택 내용 확인',total:'합계',oil:'오일 사용',noOil:'오일 미사용',scope:'관리 부위',empty:'현재 이 시간에 이용 가능한 코스가 없어요.',note:'선택한 내용을 확인하는 화면이에요. 예약이나 결제는 진행되지 않아요.',needTwo:'두 가지 이상의 메뉴를 선택해 주세요.',minimum:n=>`최소 총 소요 시간은 ${n}분이에요.`,limit:n=>`최대 ${n}분`,decrease:'시간 줄이기',increase:'시간 늘리기'},
};
const menuTimes=(state,menu,cap)=>singleMenuTimes(menu,state.storeMin,cap);

export function makeGuestScreen(state,session,guest,lang){
  const labels=guestStrings[lang];
  const cap=activeCap(session);
  const kind=priceKind(session);
  const show=showPrices(state,session);
  const status=courseStatus(state,session.course,cap);
  const mixes=guest.step==='menu'||guest.step==='mix'?mixMenuOptions(state,cap):[];
  const read=(text,primary=false)=>button(labels.play,'speak',{value:text,symbol:'sound',className:primary?'primary':''});
  let content;
  if(guest.step==='time'){
    const menu=state.menus.find(item=>item.id===guest.menuId);
    const times=menu?menuTimes(state,menu,cap):[];
    content=times.length?`<section class="panel stack">
      <h3 class="guest-name">${esc(guestName(menu,lang))}</h3><small lang="ja">${esc(menu.name.ja)}</small>
      <div class="guest-times">${times.map(duration=>{
        const price=show?menuPrice(menu,duration,kind):null;
        return button(`${minute(duration,lang)}${price===null?'':' · '+amount(price)+(lang==='hi'?' जापानी येन':'')}`,'guest-single',{value:duration});
      }).join('')}</div>
    </section>`:empty(labels.empty);
  }else if(guest.step==='review'){
    const message=courseMessage(state,session,lang);
    content=message?`<section class="panel stack guest-review">
      ${status.items.map(({menu,duration})=>`<div class="guest-selection">
        <h3 class="guest-name">${esc(guestName(menu,lang))}</h3>
        <strong class="guest-duration">${esc(lang==='en'?`${duration} minutes`:minute(duration,lang))}</strong>
        <small lang="ja">${esc(menu.name.ja)} ${duration}分</small>
      </div>`).join('')}
      ${status.items.length>1?`<strong>${labels.total} ${esc(minute(status.total,lang))}</strong>`:''}
      ${priceTag(show?coursePrice(status.items,kind):null,lang)}
      <small>${labels.note}</small>
      <div class="guest-buttons">${read(message[lang],true)}
        ${button(labels.again,'guest-again')}${button(labels.exit,'guest-exit',{className:'quiet'})}</div>
    </section>`:empty(labels.empty);
  }else if(guest.step==='mix'){
    const ready=status.ready&&status.items.length>1;
    const message=ready?courseMessage(state,session,lang):null;
    content=`<section class="panel stack">
      ${mixes.map(({menu,times})=>{
        const current=session.course[menu.id]??0;
        const next=times.find(n=>n>current);
        const prev=times.filter(n=>n<current).at(-1)??0;
        const name=guestName(menu,lang);
        const price=current&&show?menuPrice(menu,current,kind):null;
        return `<article class="course ${current?'chosen':''}"><div class="section-head">
          <div><strong>${esc(name)}</strong><br><small lang="ja">${esc(menu.name.ja)}</small></div>
          <div class="stepper">
            ${button('−','guest-adjust',{value:`${menu.id}:${prev}`,disabled:!current,title:`${labels.decrease} · ${name}`})}
            <output>${current?minute(current,lang):'—'}</output>
            ${button('＋','guest-adjust',{value:`${menu.id}:${next??0}`,disabled:!next||status.total-current+next>cap,title:`${labels.increase} · ${name}`})}
          </div></div>${priceTag(price,lang)}</article>`;
      }).join('')}
      <div class="summary" aria-live="polite">
        <div class="section-head"><strong>${labels.total} <output>${minute(status.total,lang)}</output></strong>
          ${Number.isFinite(cap)?`<small>${labels.limit(cap)}</small>`:''}</div>
        ${status.items.map(({menu,duration})=>`<div><strong>${esc(guestName(menu,lang))} · ${minute(duration,lang)}</strong><br>
          <small lang="ja">${esc(menu.name.ja)} ${duration}分</small></div>`).join('')}
        ${priceTag(ready&&show?coursePrice(status.items,kind):null,lang)}
        ${!ready?`<small>${labels.needTwo} ${labels.minimum(state.storeMin)}</small>`:''}
      </div>
      <div class="guest-buttons">
        ${message?read(message[lang]):''}
        ${button(labels.confirm,'guest-review-mix',{className:'primary',disabled:!ready})}
        ${button(labels.clear,'guest-clear',{className:'quiet',disabled:!status.total})}
      </div>
    </section>`;
  }else{
    const available=state.menus.filter(menu=>menuTimes(state,menu,cap).length);
    const recommended=courseStatus(state,state.recommended,cap);
    const condition=capText(cap);
    content=`<section class="panel stack guest-intro">
      <p class="translation">${esc(condition[lang])}</p>
      <small lang="ja">${esc(condition.ja)}</small>
      ${read(lang==='hi'&&Number.isFinite(cap)?condition.hi.replace(String(cap),hindiNumber(cap)):condition[lang])}
    </section>
    ${recommended.ready?`<section class="panel stack guest-recommended"><h3>${labels.recommended}</h3>
      ${button(recommended.items.map(({menu,duration})=>`${guestName(menu,lang)} · ${minute(duration,lang)}`).join(' + '),'guest-recommend',{className:'primary'})}
    </section>`:''}
    ${available.map(menu=>`<article class="panel stack guest-menu-item">
      <h3 class="guest-name">${button(guestName(menu,lang),'guest-select-menu',{value:menu.id,className:'guest-menu-button'})}</h3>
      <small lang="ja">${esc(menu.name.ja)}</small>
      <div class="guest-meta"><span>${menu.oil?labels.oil:labels.noOil}</span>
        ${menuTranslation(menu,'scope',lang)?`<span>${labels.scope} · ${esc(menuTranslation(menu,'scope',lang))}</span>`:''}</div>
      ${menuTranslation(menu,'description',lang)?`<p>${esc(menuTranslation(menu,'description',lang))}</p>`:''}
    </article>`).join('')}
    ${!available.length&&!recommended.ready&&!mixes.length?empty(labels.empty):''}
    ${mixes.length?button(labels.mix,'guest-mix',{className:'guest-mix-button'}):''}`;
  }
  const back=guest.step==='menu'?'guest-exit':'guest-back';
  return `<div class="guest-screen" lang="${lang}">
    <div class="subhead">${button(labels.back,back,{className:'back'})}<h2>${labels[guest.step]}</h2></div>
    ${content}
  </div>`;
}
export function courseMessage(state,session,lang){
  const status=courseStatus(state,session.course,activeCap(session));
  if(!status.ready)return null;
  const {items,total}=status;
  const lines=items.map(({menu,duration},index)=>Object.fromEntries(['ja',lang].map(l=>{
    const name=l==='hi'&&!menuTranslation(menu,'name',l)?`सेवा ${hindiNumber(index+1)}`:guestName(menu,l);
    const time=l==='hi'?`${hindiNumber(duration)} मिनट`:l==='en'?`${duration} minutes`:minute(duration,l);
    return [l,`${name} · ${time}`];
  })));
  lines.push(poly(`合計 ${total}分`,`Total: ${total} minutes`,`共${total}分钟`,`총 ${total}분`,`कुल समय: ${hindiNumber(total)} मिनट`));
  const price=showPrices(state,session)?coursePrice(items,priceKind(session)):null;
  if(price!==null)lines.push(poly(`料金 ${amount(price)}`,`Price: ${price} yen`,`价格：${price}日元`,`요금: ${price}엔`,`शुल्क: ${hindiNumber(price)} जापानी येन`));
  return {ja:lines.map(line=>line.ja).join('\n'),[lang]:lines.map(line=>line[lang]).join('\n')};
}
