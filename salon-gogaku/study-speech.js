export const slowSpeechRate=normal=>Number((normal*.72).toFixed(3));

import {languageInfo} from './languages.js?v=15-hi-qa';
const locale={ja:'ja-JP',...Object.fromEntries(Object.entries(languageInfo).map(([id,item])=>[id,item.locale]))};

export function createStudySpeech({synthesis,Utterance,audio,hidden=()=>false}){
  let pending;
  let utterance;
  const supports=lang=>!!synthesis&&!!Utterance&&synthesis.getVoices().some(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
  function cancel(){
    const finish=pending;
    if(finish){
      finish('cancelled');
      synthesis.cancel();
    }
  }
  function speak(text,lang,rate,{allowAutomaticVoice=false}={}){
    cancel();
    if(!text||!synthesis||!Utterance||!locale[lang]||hidden())return Promise.resolve('unavailable');
    const available=synthesis.getVoices();
    const voices=available.filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
    if(!voices.length&&(!allowAutomaticVoice||available.length))return Promise.resolve('unavailable');
    const options=audio();
    return new Promise(resolve=>{
      const finish=result=>{
        if(pending!==finish)return;
        clearTimeout(timeout);
        pending=null;
        utterance=null;
        resolve(result);
      };
      pending=finish;
      const durationLimit=Math.max(8000,Math.min(120000,text.length*400/Math.min(1,rate)));
      const timeout=setTimeout(()=>{finish('unavailable');synthesis.cancel();},durationLimit);
      utterance=new Utterance(text);
      utterance.lang=locale[lang];
      utterance.voice=voices.find(v=>v.voiceURI===options.voices[lang])
        ??voices.find(v=>v.localService&&v.lang===locale[lang]&&v.default)
        ??voices.find(v=>v.localService&&v.lang===locale[lang])??voices.find(v=>v.localService)
        ??voices.find(v=>v.lang===locale[lang])??voices[0]??null;
      utterance.volume=options.volume;
      utterance.pitch=options.pitch;
      utterance.rate=rate;
      utterance.onend=()=>finish('end');
      utterance.onerror=e=>finish(['canceled','interrupted'].includes(e.error)?'cancelled':'unavailable');
      try{synthesis.speak(utterance);}
      catch{finish('unavailable');}
    });
  }
  return {supports,speak,cancel};
}

export function createListenPlayer({speech,change,hidden=()=>false,wait=setTimeout,clear=clearTimeout}){
  let token=0,timer,wake;
  let position=0,repetition=1,playlist=[],lang,options;
  let status='stopped';
  const notify=()=>change({status,position,repetition,total:playlist.length,phrase:playlist[position],lang});
  function interrupt(){
    token++;
    clear(timer);
    wake?.(false);
    wake=null;
    speech.cancel();
  }
  function stop(next='stopped'){
    interrupt();
    status=next;
    notify();
  }
  function load(entries,language,config,index=0){
    interrupt();playlist=entries;lang=language;options=config;
    position=Math.max(0,Math.min(index,entries.length-1));repetition=1;status='stopped';notify();
  }
  async function play(){
    if(status==='playing'||!playlist.length||hidden())return;
    if(status==='complete'){position=0;repetition=1;}
    if(!speech.supports(lang)||(options.japanese&&!speech.supports('ja'))){stop('error');return;}
    const run=++token;
    const delay=ms=>new Promise(resolve=>{wake=resolve;timer=wait(()=>{wake=null;resolve(true);},ms);});
    status='playing';notify();
    while(run===token&&!hidden()){
      const phrase=playlist[position];
      const parts=[...(options.japanese?[[phrase.ja,'ja',1],2000]:[]),[phrase[lang],lang,options.normal]];
      if(options.slow)parts.push([phrase[lang],lang,options.slow]);
      for(const part of parts){
        const result=typeof part==='number'?await delay(part):await speech.speak(...part);
        if(run!==token||hidden())return;
        if(result==='unavailable'){stop('error');return;}
      }
      if(position===playlist.length-1&&repetition===options.repeats){status='complete';notify();return;}
      if(options.wait){await delay(options.wait*1000);if(run!==token||hidden())return;}
      position++;
      if(position===playlist.length){position=0;repetition++;}
      notify();
    }
  }
  function move(by){
    const resume=status==='playing';
    interrupt();position=Math.max(0,Math.min(position+by,playlist.length-1));
    repetition=1;status='paused';notify();
    if(resume)void play();
  }
  return {load,play,pause:()=>stop('paused'),stop:()=>{position=0;repetition=1;stop();},leave:()=>stop('paused'),move};
}
