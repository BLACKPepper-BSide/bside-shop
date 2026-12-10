import data from './phrases.js?v=15';
import {newStudy,readStudy} from './study-data.js?v=15-hi-qa';

import {defaultLanguages,languageSettings,languages} from './languages.js?v=15-hi-qa';
export {languages};
export const categories=[...data.serviceCategories,data.dailyCategory];
export const priceKinds={regular:'通常料金',holiday:'土日祝料金',member:'アプリ・会員価格',special:'特別料金'};
export const limits=[15,30,45,60,75,90,105,120,135,150];
const tr=(ja,en,zh,ko)=>({ja,en,zh,ko});
const menuTemplates = [
  ['full',tr('全身もみほぐし','Full-body massage','全身按摩','전신 마사지'),tr('オイルを使わず、全身をもみほぐします。','We massage your whole body without using oil.','不使用按摩油，帮助您放松全身。','오일 없이 온몸을 편안하게 풀어 드려요.'),tr('全身','Whole body','全身','온몸'),false,[15,30,45,60,75,90,105,120,135,150]],
  ['foot',tr('足つぼ','Foot massage','足底按摩','발 마사지'),tr('オイルを使い、ふくらはぎから足裏までほぐします。','We use massage oil to gently work from your calves to the soles of your feet.','使用按摩油，从小腿按摩到脚底。','마사지 오일을 사용해 종아리부터 발바닥까지 부드럽게 풀어 드려요.'),tr('ふくらはぎ〜足裏','Calves to soles','小腿至脚底','종아리부터 발바닥까지'),true,[15,30,45,60]],
  ['hand',tr('ハンド','Hand and forearm massage','手部按摩','손 마사지'),tr('オイルを使い、手のひらから肘までほぐします。','We use massage oil to gently work from your palms to your elbows.','使用按摩油，从手掌按摩到手肘。','마사지 오일을 사용해 손바닥부터 팔꿈치까지 부드럽게 풀어 드려요.'),tr('手のひら〜肘','Palms to elbows','手掌至手肘','손바닥부터 팔꿈치까지'),true,[15,30]],
  ['head',tr('ヘッド','Head and neck massage','头颈按摩','두피·목 마사지'),tr('オイルを使わず、首と頭をほぐします。','We gently massage your head and neck without using oil.','不使用按摩油，帮助您放松头部和颈部。','오일 없이 목과 머리를 부드럽게 풀어 드려요.'),tr('首・頭','Neck and head','颈部和头部','목과 머리'),false,[15,30]],
];

export const newState=()=>({
  app:'bside-salon-phrases',version:1,language:'en',languageSettings:languageSettings(),favorites:[],pocket:[],progress:[],learningHistory:[],
  customPhrases:[],phraseOverrides:[],hiddenPhrases:[],quizAttempts:[],nextPhraseId:1,fontSize:18,
  menus:menuTemplates.map(([id,name,description,scope,oil,durations])=>({
    id,name,description,scope,oil,durations,minimum:15,combine:true,visible:true,prices:{},
  })),
  recommended:{full:60},storeMin:15,allowMix:true,showPrices:false,
  audio:{rate:.85,volume:1,pitch:1,voices:{}},study:newStudy(),
});
export function listPhrases(state) {
  const overrides=new Map(state.phraseOverrides.map(p=>[p.key,p]));
  const hidden=new Set(state.hiddenPhrases);
  return [
    ...data.phrases.filter(p=>!hidden.has(p.key)).map(p=>overrides.has(p.key)?{...p,...overrides.get(p.key)}:p),
    ...state.customPhrases.map(p=>({...p,key:`u${p.id}`})),
  ];
}
export const reading=(p,l)=>p[l+'Reading']??(l==='zh'?p.zhPinyin:'')??'';
export const shuffle=items=>{
  const result=[...items];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
};
export function makeQuiz(phrases,state,lang,mode,pool) {
  const all=phrases.filter(p=>p[lang]);
  if(all.length<4)return [];
  let candidates=shuffle(all);
  if(pool==='learnedOnly'){
    const learned=new Set(state.progress.filter(p=>p.lang===lang&&p.status==='learned').map(p=>p.phraseKey));
    candidates=candidates.filter(p=>learned.has(p.key));
  }
  if(pool==='wrongFirst'){
    const last=new Map();
    for(const attempt of state.quizAttempts.filter(p=>p.lang===lang).sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt)))last.set(attempt.phraseKey,!attempt.correct);
    candidates.sort((a,b)=>Number(last.get(b.key)??false)-Number(last.get(a.key)??false));
  }
  const field=mode==='toForeign'?lang:'ja';
  return candidates.slice(0,10).flatMap(phrase=>{
    const options=new Map([[phrase[field],phrase]]);
    for(const other of shuffle(all)){
      if(!options.has(other[field]))options.set(other[field],other);
      if(options.size===4)break;
    }
    return options.size===4?[{phrase,options:shuffle(options.values())}]:[];
  });
}
export const validDuration=n=>Number.isInteger(n)&&n>=15&&n<=1440&&n%15===0;
export const durationsFor=(menu,limit=Infinity)=>menu.durations.filter(n=>n>=menu.minimum&&n<=limit);
export function singleMenuTimes(menu,minimum,limit){
  return menu.visible?durationsFor(menu,limit).filter(n=>n>=minimum).sort((a,b)=>a-b):[];
}

function canCompleteMix(menus,chosen,total,minimum,limit){
  // Track sums with zero, one, or at least two distinct services.
  let reachable=[new Set(),new Set(),new Set()];
  reachable[chosen?1:0].add(total);
  for(const {menu,times} of menus){
    if(menu===chosen)continue;
    const next=reachable.map(sums=>new Set(sums));
    for(const [count,sums] of reachable.entries()){
      for(const sum of sums){
        for(const duration of times){
          const combined=sum+duration;
          if(combined>limit)continue;
          if(count>=1&&combined>=minimum)return true;
          next[Math.min(2,count+1)].add(combined);
        }
      }
    }
    reachable=next;
  }
  return false;
}

export function mixMenuOptions(state,limit){
  if(!state.allowMix||limit<state.storeMin)return [];
  const menus=state.menus.filter(menu=>menu.visible&&menu.combine)
    .map(menu=>({menu,times:durationsFor(menu,limit).sort((a,b)=>a-b)}))
    .filter(({times})=>times.length);
  if(menus.length<2||!canCompleteMix(menus,null,0,state.storeMin,limit))return [];
  return menus.map(({menu,times})=>({
    menu,times:times.filter(n=>canCompleteMix(menus,menu,n,state.storeMin,limit)),
  })).filter(({times})=>times.length);
}

export function courseStatus(state,course,limit=Infinity) {
  const items=Object.entries(course).map(([id,duration])=>({menu:state.menus.find(m=>m.id===id&&m.visible),duration}));
  const total=items.reduce((sum,item)=>sum+item.duration,0);
  const within=total<=limit&&items.every(({menu,duration})=>menu&&durationsFor(menu).includes(duration))
    &&(items.length<=1||(state.allowMix&&items.every(({menu})=>menu.combine)));
  return {items,total,within,ready:within&&items.length>0&&total>=state.storeMin};
}
const holidays={
  2026:'1/1 1/12 2/11 2/23 3/20 4/29 5/3 5/4 5/5 5/6 7/20 8/11 9/21 9/22 9/23 10/12 11/3 11/23',
  2027:'1/1 1/11 2/11 2/23 3/21 3/22 4/29 5/3 5/4 5/5 7/19 8/11 9/20 9/23 10/11 11/3 11/23',
};
export function autoPrice(date=new Date()) {
  const parts=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date);
  const get=type=>Number(parts.find(part=>part.type===type).value);
  const year=get('year'),month=get('month'),day=get('day');
  const dow=new Date(Date.UTC(year,month-1,day)).getUTCDay();
  return dow===0||dow===6||holidays[year]?.split(' ').includes(`${month}/${day}`)?'holiday':'regular';
}
export function menuPrice(menu,duration,kind) {
  const price=menu.prices[kind]?.[duration];
  return Number.isInteger(price)&&price>=0?price:null;
}
export function coursePrice(items,kind) {
  const values=items.map(({menu,duration})=>menuPrice(menu,duration,kind));
  return values.length&&values.every(n=>n!==null)?values.reduce((a,b)=>a+b,0):null;
}
const normalized=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g,k=>String.fromCharCode(k.charCodeAt(0)-96)).replace(/[\s。、！？?!・]/g,'');
const synonyms=[
  ['仰向け','あおむけ','ひっくり返る','ひっくりかえる','裏返る','天井'],
  ['うつ伏せ','うつぶせ','伏せる','下を向く'],
  ['横向き','横になる','横を向く'],
  ['強い','強く','弱い','弱く','圧','力加減','力の強さ','強さ'],
  ['トイレ','お手洗い','おてあらい','化粧室','便所'],
  ['痛い','痛み','いたい','痛かったら'],
  ['着替え','着替える','服','更衣室'],
  ['お会計','支払い','精算','クレジット','現金'],
  ['待つ','待って','待ち時間','お待ち'],
  ['疲れる','疲れ','お疲れ','つらい','しんどい'],
  ['もみほぐし','揉みほぐし','マッサージ'],
  ['体調','持病','健康状態','けが','怪我'],
].map(group=>group.map(normalized));
export function searchPhrases(phrases,input){
  const query=normalized(input);
  if(!query)return [];
  const related=synonyms.filter(group=>group.some(word=>query.includes(word)||word===query)).flat();
  return phrases.map(phrase=>{
    const ja=normalized(phrase.ja);
    return {phrase,score:ja.includes(query)?2:related.some(term=>ja.includes(term))?1:0};
  }).filter(result=>result.score).sort((a,b)=>b.score-a.score).map(result=>result.phrase);
}
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const bounded=(x,max=400)=>typeof x==='string'&&x.length<=max;
const yearDate=x=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const isRecord=(x,fn)=>object(x)&&Object.entries(x).every(([key,value])=>fn(key,value));
const localPhrase=p=>object(p)&&bounded(p.ja,200)&&p.ja.trim()&&bounded(p.category,40)
  &&languages.every(l=>(p[l]===undefined||bounded(p[l]))&&(p[l+'Reading']===undefined||bounded(p[l+'Reading'])));
const statuses=['learned','review'];
const modes=['toJa','toForeign','listen'];
const validKey=key=>bounded(key,80)&&!!key;
const baseKeys=new Set(data.phrases.map(p=>p.key));
const idOK=id=>bounded(id,80)&&/^[a-zA-Z0-9-]+$/.test(id);
const translated=o=>object(o)&&['ja',...defaultLanguages].every(l=>bounded(o[l],800))&&(o.hi===undefined||bounded(o.hi,800));
const validMenu=m=>object(m)&&idOK(m.id)&&translated(m.name)&&['ja',...defaultLanguages].every(l=>m.name[l].trim())&&translated(m.description)
  &&translated(m.scope)&&Array.isArray(m.durations)&&m.durations.length>0
  &&m.durations.every(validDuration)&&new Set(m.durations).size===m.durations.length
  &&validDuration(m.minimum)&&m.durations.some(d=>d>=m.minimum)
  &&[m.oil,m.combine,m.visible].every(v=>typeof v==='boolean')
  &&isRecord(m.prices,(kind,rows)=>Object.hasOwn(priceKinds,kind)&&isRecord(rows,(d,price)=>m.durations.includes(Number(d))&&Number.isSafeInteger(price)&&price>=0&&price<=10000000));
const ranged=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;

export function importBackup(raw){
  const fail=()=>{throw new Error('対応するバックアップJSONを選んでください。');};
  if(!object(raw)||raw.version!==1||!['bside-salon-phrases','jie-ke-hurezuji'].includes(raw.app))return fail();
  if(!Array.isArray(raw.favorites)||!raw.favorites.every(validKey)||!Array.isArray(raw.progress)
    ||!raw.progress.every(p=>object(p)&&validKey(p.phraseKey)&&languages.includes(p.lang)&&statuses.includes(p.status))
    ||!Array.isArray(raw.customPhrases)||!raw.customPhrases.every(localPhrase)||!Array.isArray(raw.quizAttempts)
    ||!raw.quizAttempts.every(q=>object(q)&&validKey(q.phraseKey)&&languages.includes(q.lang)&&modes.includes(q.mode)&&typeof q.correct==='boolean'&&yearDate(q.createdAt)))return fail();
  const state=newState();
  if(raw.app===state.app){
    if(raw.pocket!==undefined&&(!Array.isArray(raw.pocket)||!raw.pocket.every(validKey)))return fail();
    const a=raw.audio;
    if(!languages.includes(raw.language)||!Array.isArray(raw.menus)||!raw.menus.every(validMenu)||new Set(raw.menus.map(m=>m.id)).size!==raw.menus.length
      ||!validDuration(raw.storeMin)||[raw.allowMix,raw.showPrices].some(v=>typeof v!=='boolean')
      ||!isRecord(raw.recommended,(id,d)=>raw.menus.some(m=>m.id===id&&durationsFor(m).includes(d)))
      ||!object(a)||!ranged(a.rate,.5,1.5)||!ranged(a.pitch,.5,1.5)||!ranged(a.volume,0,1)
      ||!isRecord(a.voices,(l,v)=>languages.includes(l)&&bounded(v,1000))
      ||!Array.isArray(raw.phraseOverrides)||!raw.phraseOverrides.every(p=>localPhrase(p)&&baseKeys.has(p.key))
      ||!Array.isArray(raw.hiddenPhrases)||!raw.hiddenPhrases.every(key=>baseKeys.has(key))
      ||!Array.isArray(raw.learningHistory)||!raw.learningHistory.every(p=>object(p)&&validKey(p.phraseKey)
        &&languages.includes(p.lang)&&[...statuses,'none'].includes(p.status)&&yearDate(p.updatedAt))
      ||!raw.customPhrases.every(p=>Number.isSafeInteger(p.id)&&p.id>0)
      ||new Set(raw.customPhrases.map(p=>p.id)).size!==raw.customPhrases.length
      ||!Number.isSafeInteger(raw.nextPhraseId)||raw.nextPhraseId<1)return fail();
    for(const key of Object.keys(state))if(!['study','pocket','fontSize','languageSettings'].includes(key))state[key]=raw[key];
    const available=new Set(listPhrases(state).map(p=>p.key));
    state.pocket=[...new Set(raw.pocket??[])].filter(key=>available.has(key));
    state.study=readStudy(raw.study);
    state.languageSettings=languageSettings(raw.languageSettings);
    if(!state.languageSettings.visible.includes(state.language))state.language=state.languageSettings.visible[0];
    state.fontSize=[18,20,24].includes(raw.fontSize)?raw.fontSize:18;
  }else{
    state.favorites=[...new Set(raw.favorites)];
    state.progress=raw.progress;
    state.quizAttempts=raw.quizAttempts;
    state.customPhrases=raw.customPhrases.map((p,i)=>({...p,id:i+1}));
  }
  state.nextPhraseId=state.customPhrases.reduce((next,p)=>Math.max(next,p.id+1),state.nextPhraseId);
  return state;
}
