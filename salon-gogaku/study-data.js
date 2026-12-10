import data from './phrases.js?v=15';

export const firstPhrases=[
  'reception-1','reception-2','reception-3','reception-5','reception-7','reception-8',
  'menu-1','menu-3','menu-10','interview-1','interview-3','before-1','before-5','before-6',
  'during-1','during-2','after-1','after-2','checkout-2','checkout-4',
];
const labels=['受付・予約','メニュー案内','問診・注意事項','着替え・施術前','施術中','施術後','お会計','日常会話'];
export const scenes=[...data.serviceCategories,data.dailyCategory].map((category,i)=>({
  id:'scene-'+i,label:labels[i],category,
}));
scenes.splice(5,0,{id:'posture',label:'姿勢の指示'});
const postureKeys=new Set(data.phrases.filter(p=>data.posturePhrases.includes(p.ja)).map(p=>p.key));

export const defaultListen={group:'first',japanese:true,normal:1,slow:.55,wait:2,repeats:1,random:false};
import {languages} from './languages.js?v=15-hi-qa';
const langSet=new Set(languages);
const safeId=id=>typeof id==='string'&&id.length>0&&id.length<=80;
const date=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
const record=(value,predicate)=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,current])=>predicate(key,current));
const inRange=(n,lo,hi)=>typeof n==='number'&&Number.isFinite(n)&&n>=lo&&n<=hi;
const groupIds=['first','all',...scenes.map(s=>s.id)];
export const newStudy=()=>({numbers:[],attempts:[],numbersReviewed:{},last:{},listen:{}});
const modes=['card','listen','numbers','number-quiz'];
const quizPos=q=>q&&['choose','input','read'].includes(q.mode)&&Array.isArray(q.ids)
  &&q.ids.length>=1&&q.ids.length<=8&&q.ids.every(safeId)
  &&Number.isInteger(q.index)&&inRange(q.index,0,q.ids.length-1)
  &&Number.isInteger(q.correct)&&inRange(q.correct,0,q.ids.length)
  &&(q.answer===null||typeof q.answer==='number'&&Number.isFinite(q.answer)||safeId(q.answer))&&typeof q.done==='boolean';
export function readStudy(value){
  const base=newStudy();
  if(value===undefined)return base;
  if(!value||typeof value!=='object'||!Array.isArray(value.numbers)||!Array.isArray(value.attempts)
    ||!value.numbers.every(x=>x&&langSet.has(x.lang)&&safeId(x.id)&&['learned','review'].includes(x.status)&&Number.isSafeInteger(x.count)&&x.count>0&&date(x.at))
    ||!value.attempts.every(x=>x&&langSet.has(x.lang)&&safeId(x.id)&&typeof x.correct==='boolean'&&date(x.at)&&['choose','input','read'].includes(x.mode))
    ||!record(value.numbersReviewed,(lang,counts)=>langSet.has(lang)&&Number.isSafeInteger(counts)&&counts>=0)
    ||!record(value.last,(lang,x)=>langSet.has(lang)&&x&&modes.includes(x.mode)&&safeId(x.group)&&safeId(x.id)&&date(x.at)&&['ja','foreign'].includes(x.direction)&&(x.quiz===undefined||x.mode==='number-quiz'&&quizPos(x.quiz)))
    ||!record(value.listen,(lang,x)=>langSet.has(lang)&&x&&groupIds.includes(x.group)&&typeof x.japanese==='boolean'
      &&inRange(x.normal,.5,1.5)&&inRange(x.slow,0,1)&&inRange(x.wait,0,10)
      &&Number.isInteger(x.repeats)&&inRange(x.repeats,1,5)&&typeof x.random==='boolean'))throw Error('学習データの形式を確認してください。');
  return {...base,...Object.fromEntries(Object.keys(base).map(key=>[key,value[key]]))};
}
const stateOf=(state,lang)=>new Map(state.progress.filter(p=>p.lang===lang).map(p=>[p.phraseKey,p.status]));
export function phraseDeck(phrases,state,lang,group){
  const active=phrases.filter(p=>p[lang]);
  if(group==='first'){
    const keys=new Map(active.map(p=>[p.key,p]));
    return firstPhrases.map(key=>keys.get(key)).filter(Boolean);
  }
  if(group==='all')return active;
  if(group==='mine')return active.filter(p=>Number.isSafeInteger(p.id));
  if(group==='review'||group==='mine-review'){
    const statuses=stateOf(state,lang),answers=new Map();
    [...state.quizAttempts].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt))
      .forEach(q=>{if(q.lang===lang)answers.set(q.phraseKey,q.correct);});
    const score=p=>answers.get(p.key)===false?0:statuses.get(p.key)==='review'?1:!statuses.has(p.key)?2:3;
    return active.filter(p=>score(p)<3&&(group==='review'||Number.isSafeInteger(p.id))).sort((a,b)=>score(a)-score(b));
  }
  if(group==='posture')return active.filter(p=>postureKeys.has(p.key));
  const scene=scenes.find(item=>item.id===group);
  return scene?active.filter(p=>p.category===scene.category):[];
}
export function setPhraseLearned(state,lang,id,status){
  state.progress=state.progress.filter(p=>p.lang!==lang||p.phraseKey!==id);
  if(status!=='none')state.progress.push({lang,phraseKey:id,status});
  state.learningHistory.push({lang,phraseKey:id,status,updatedAt:new Date().toISOString()});
}
export function setNumberLearned(state,lang,id,status){
  const before=state.study.numbers.find(p=>p.lang===lang&&p.id===id);
  state.study.numbers=state.study.numbers.filter(p=>p.lang!==lang||p.id!==id);
  state.study.numbers.push({lang,id,status,count:(before?.count??0)+1,at:new Date().toISOString()});
  state.study.numbersReviewed[lang]=(state.study.numbersReviewed[lang]??0)+1;
}
export function lastNumberMistakes(state,lang){
  const items=new Map();
  [...state.study.attempts].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))
    .forEach(q=>{if(q.lang===lang)items.set(q.id,q.correct);});
  return [...items].filter(([,correct])=>!correct).map(([id])=>id);
}
export function remember(state,lang,mode,group,id,direction='ja'){
  state.study.last[lang]={mode,group,id,direction,at:new Date().toISOString()};
}
