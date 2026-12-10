import data from './phrases.js?v=15';

export const languageInfo={
  en:{label:'英語',native:'English',locale:'en-US',load:()=>import('./phrases-en.js')},
  zh:{label:'中国語（簡体字）',native:'简体中文',picker:'中国語',locale:'zh-CN',load:()=>import('./phrases-zh.js')},
  ko:{label:'韓国語',native:'한국어',locale:'ko-KR',load:()=>import('./phrases-ko.js')},
  hi:{label:'ヒンディー語',native:'हिन्दी',locale:'hi-IN',load:()=>import('./phrases-hi.js?v=15-hi-qa')},
};
export const languages=Object.keys(languageInfo);
export const languageLabels=Object.fromEntries(languages.map(id=>[id,languageInfo[id].label]));
export const defaultLanguages=['en','zh','ko'];

export function languageSettings(value){
  const order=[...new Set((Array.isArray(value?.order)?value.order:[]).filter(id=>languages.includes(id)))];
  for(const id of languages)if(!order.includes(id))order.push(id);
  const visible=new Set((Array.isArray(value?.visible)?value.visible:defaultLanguages).filter(id=>languages.includes(id)));
  return {order,visible:visible.size?order.filter(id=>visible.has(id)):[...defaultLanguages]};
}

export const numberLocales=new Map();
const loading=new Map();
export function loadLanguage(id){
  if(!Object.hasOwn(languageInfo,id))return Promise.reject(new Error('Unsupported language'));
  if(!loading.has(id)){
    loading.set(id,languageInfo[id].load().then(({default:pack,...helpers})=>{
      if(helpers.hindiLesson)numberLocales.set(id,helpers);
      for(const phrase of data.phrases)Object.assign(phrase,pack.phrases[phrase.key]);
      for(const name of ['bodyParts','pressureAnswers','painAnswers']){
        data[name].forEach((entry,index)=>Object.assign(entry,pack[name][index]));
      }
    }).catch(err=>{loading.delete(id);throw err;}));
  }
  return loading.get(id);
}
