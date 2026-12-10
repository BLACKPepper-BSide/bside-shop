import data from './phrases.js?v=15';
import {renderAdPage} from './ads.js?v=15-hi-qa';
import {bodyGraphic} from './body.js?v=14-green';
import {activeCap,makeGuestScreen,makeReception,parseArrivalTime,statusText,menuTranslation} from './reception.js?v=15-hi-qa';
import {ad,button,checkbox,empty,esc,field,icon,select,subhead,textarea} from './ui.js';
import {categories,courseStatus,limits,mixMenuOptions,singleMenuTimes,durationsFor,importBackup,languages,listPhrases,makeQuiz,newState,priceKinds,reading,searchPhrases,validDuration} from './model.js?v=15-hi-qa';

import {createStudy,studyPages} from './study.js?v=15-hi-qa';
import {createStudySpeech,slowSpeechRate} from './study-speech.js?v=15-hi-qa';
import {gestureLink,gestureScreen,pocketEditor,pocketOptions,pocketPicker,pocketSection} from './contact-tools.js?v=15';

import {draftValues,externalTranslation,isMyPhrase,myPhraseEditor,noResults,searchBox,searchScreen,searchSources} from './phrase-library.js?v=15-hi-qa';

const $=id=>document.getElementById(id);
const main=$('main');
const dialog=$('customer');
const STORAGE='bside-salon-phrases-v1';
import {defaultLanguages,languageInfo,languageLabels,languageSettings,loadLanguage} from './languages.js?v=15-hi-qa';
const categoryLabels=['受付・予約','メニュー案内','問診・注意事項','着替え・施術前','施術中','施術後','お会計','日常会話'];
const tools=[
  ['pressure','力加減'],['pain','痛みの確認'],['body','お疲れの部位'],['posture','姿勢の指示'],
];
const tabs=[['home','接客','home'],['search','検索','search'],['pocket','ポケット','pocket'],['learn','学習','book'],['settings','設定','gear']];
const workPages=new Set(['settings','menus','menu-edit','backup','phrase-settings','phrase-edit']);
const adPlacement={...Object.fromEntries(studyPages.map(id=>[id,'top'])),quiz:'top',backup:'top',settings:'bottom','menu-edit':'bottom'};
const speakSamples={en:'Welcome. Please make yourself comfortable.',zh:'欢迎光临，请您放松。',ko:'어서 오세요. 편하게 계세요.',hi:'नमस्ते, आपका स्वागत है। कृपया आराम से रहिए।'};
let state=newState();
let startupError='';
try {
  const stored=localStorage.getItem(STORAGE);
  if(stored)state=importBackup(JSON.parse(stored));
}catch{startupError='端末内のデータを読み込めません。設定からバックアップを復元できます。';}
const categoryChoices=categories.map((value,index)=>[value,categoryLabels[index]]);
const NAV_GROUPS=[['受付・予約',[0]],['メニュー案内',[1]],['施術前の確認',[2,3]],['施術中の声かけ',[4]],['お会計・お見送り',[6,5]],['日常会話',[7]]];
const SESSION_KEY=STORAGE+'-in-progress';
let session={};
try{
  const saved=JSON.parse(localStorage.getItem(SESSION_KEY)??'{}');
  if(saved&&typeof saved==='object'&&!Array.isArray(saved))session=saved;
}catch{}
const searchState={
  query:typeof session.search?.query==='string'?session.search.query.slice(0,200):'',
  source:searchSources.some(([id])=>id===session.search?.source)?session.search.source:'all',
  category:categories.includes(session.search?.category)?session.search.category:'',
};
const drafts=session.drafts&&typeof session.drafts==='object'?session.drafts:{};
function saveSession(){
  try{localStorage.setItem(SESSION_KEY,JSON.stringify({search:{...searchState,language:currentLang()},drafts}));}
  catch{toast('入力途中の内容を端末に保存できませんでした。');}
}
let page='home',category=0,answer='',myCategory='',phraseReturn='phrase-settings';
let bodyView='both',bodyExpanded=false;
let quiz=null,quizMode='toJa',quizPool='all',editId='',installPrompt=null,customerContent=null;
const bodySelection=new Set();
const reception={cap:'all',other:0,time:'',wait:'',course:{},priceKind:'auto',showPrices:null};
let guest=null,pocketQuery='',gestureFrom='home';
let toastTimer,languageRequest=0,visitorLanguage='',visitorSearch='';
const contactPages=new Set(['home','category','guest','language-assist','pressure','pain','body','posture','search','pocket','pocket-add','favorites','gestures']);
let bodyKeyboardFocus=false;
const synth=window.speechSynthesis;
const currentLang=()=>contactPages.has(page)&&visitorLanguage?visitorLanguage:state.language;
const phrases=()=>listPhrases(state);
const phraseByKey=key=>phrases().find(p=>p.key===key);
const isFavorite=key=>state.favorites.includes(key);
const inPocket=key=>state.pocket.includes(key);
const pocketRows=()=>state.pocket.map(phraseByKey).filter(Boolean);
const availablePocketPhrases=()=>pocketQuery.trim()?searchPhrases(phrases(),pocketQuery):phrases();
const studyAudio=createStudySpeech({synthesis:synth,Utterance:window.SpeechSynthesisUtterance,
  audio:()=>state.audio,hidden:()=>document.hidden});
const study=createStudy({state:()=>state,lang:currentLang,phrases,commit,go,draw,toast,speech:studyAudio,page:()=>page,root:main});
function toast(message){
  $('toast').textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{$('toast').textContent='';},5500);
}
function commit(edit){
  const next=structuredClone(state);
  edit(next);
  try{
    localStorage.setItem(STORAGE,JSON.stringify(next));
    state=next;
    startupError='';
    return true;
  }catch{
    toast('端末に保存できませんでした。ブラウザの保存設定や空き容量をご確認ください。');
    return false;
  }
}
function voiceOptions(lang){
  return (synth?.getVoices()??[]).filter(v=>v.lang.toLowerCase().split(/[-_]/)[0]===lang);
}
async function speak(text,rate=state.audio.rate,lang=currentLang()){
  if(!text)return;
  if(!synth||typeof SpeechSynthesisUtterance==='undefined'){toast('このブラウザは読み上げに対応していません。');return;}
  if(!voiceOptions(lang).length&&(lang==='hi'||synth.getVoices().length)){
    toast(`${languageLabels[lang]}の音声を端末に追加してください。`);
    return;
  }
  const result=await studyAudio.speak(text,lang,rate,{allowAutomaticVoice:true});
  if(result==='unavailable'&&!document.hidden)toast('音声を再生できません。端末の読み上げ音声と音量をご確認ください。');
}
function showCustomer(content,{expanded=false,phrase=null}={}){
  customerContent={content,phrase};
  dialog.dataset.presentation=expanded?'open':'';
  drawCustomer();
  if(!dialog.open)dialog.showModal();
}
function drawCustomer(){
  dialog.scrollTop=0;
  const {content,phrase}=customerContent;
  const lang=currentLang(),text=content[lang];
  const spoken=lang==='hi'?content.hiSpeech??text:text;
  const labels={en:['Read aloud','Close'],zh:['朗读','关闭'],ko:['읽어 주기','닫기'],hi:['सुनें','बंद करें']}[lang];
  const expanded=dialog.dataset.presentation==='open';
  dialog.innerHTML=`<div class="line-wrap"><span>${languageLabels[lang]}</span>${button(expanded?labels[1]:'閉じる','close-dialog',{className:'quiet'})}</div>
    <div class="customer-text"><h2 id="customer-title" lang="${lang}">${text?esc(text):'この言語の翻訳は未登録です'}</h2>
    ${!expanded&&phrase&&isMyPhrase(phrase)?'<small class="source-note">マイフレーズ · 利用者が登録した翻訳</small>':''}
    ${!expanded&&phrase&&reading(phrase,lang)?`<small>${esc(reading(phrase,lang))}</small>`:''}
    <p>${esc(content.ja)}</p></div>
    <div class="actions">${button(expanded?labels[0]:'読み上げ','speak',{value:spoken,symbol:'sound',className:'primary',disabled:!text})}
    ${button(expanded?{en:'Slow',zh:'慢速朗读',ko:'천천히 읽기',hi:'धीमी गति से सुनें'}[lang]:'ゆっくり','speak-slow',{value:spoken,disabled:!text})}
    ${expanded?'':button('全画面で表示','expand-dialog',{symbol:'screen',disabled:!text})}
    ${expanded?'':button('翻訳文をコピー','copy-translation',{disabled:!text})}
    ${!expanded&&phrase?button(isFavorite(phrase.key)?'お気に入り済み':'お気に入り','favorite',{value:phrase.key,symbol:'star',pressed:isFavorite(phrase.key)}):''}
    ${!expanded&&phrase&&phraseByKey(phrase.key)?button(inPocket(phrase.key)?'ポケットから解除':'ポケットに追加','pocket-toggle',{
      value:phrase.key,symbol:'plus',pressed:inPocket(phrase.key)}):''}</div>`;
}
function languagePicker(){
  const visible=state.languageSettings.order.filter(id=>state.languageSettings.visible.includes(id)||id===currentLang());
  return `<div class="langs" data-count="${visible.length}" role="group" aria-label="利用言語">${visible.map(l=>button(languageInfo[l].picker??languageLabels[l],'language',{value:l,pressed:l===currentLang(),disabled:page==='quiz'&&quiz&&!quiz.done})).join('')}</div>`;
}
function languageAssist(){
  return `${subhead('表示する言語を選んでください')}
    <section class="panel stack language-assist" aria-label="Choose your language">
      <p lang="en">Choose your language</p>
      <div class="language-assist-list">
        ${languages.map(id=>`<button type="button" data-action="visitor-language" data-value="${id}">
          <strong lang="${id}">${esc(languageInfo[id].native)}</strong><small lang="ja">${esc(languageLabels[id])}</small>
        </button>`).join('')}
        <a class="action-link" href="${esc(externalTranslation(visitorSearch))}" target="_blank" rel="noopener noreferrer">
          <strong lang="en">Other languages</strong><small lang="ja">その他の言語 · Google翻訳</small>
        </a>
      </div>
    </section>`;
}
function home(){
  return `<div class="home-language-assist">
    ${button('お客様の言語が分からないとき','visitor-choose')}
    ${visitorLanguage?`<div class="visitor-language-indicator"><span>接客中の言語　${esc(languageLabels[visitorLanguage])}（今回のみ）</span>
      ${button('普段の言語に戻す','visitor-reset',{className:'quiet'})}</div>`:''}
    </div><form class="home-search" data-form="home-search">${searchBox('')}<button class="primary">検索</button></form>
    <div id="home-search-results" aria-live="polite"></div>
    <section class="home-section" aria-labelledby="quick-title">
      <h2 id="quick-title">よく使う機能</h2>
      <div class="tools">${tools.map(([id,label])=>button(label,'go',{value:id,symbol:id})).join('')}</div>
      <div class="home-contact-extra">${gestureLink()}</div>
    </section>
    ${pocketSection(pocketRows(),currentLang())}
    <section class="home-section" aria-labelledby="flow-title">
      <h2 id="flow-title">接客の流れ</h2>
      <div class="flow">${NAV_GROUPS.map(([label,indices])=>indices.length===1
        ?button(label,'category',{value:indices[0]})
        :`<div class="flow-group"><h3>${label}</h3><div class="category-grid">${indices.map(i=>button(categoryLabels[i],'category',{value:i})).join('')}</div></div>`).join('')}</div>
    </section>`;
}
function phraseRow(p,showForeign=false,action='phrase'){
  const lang=currentLang();
  return `<button type="button" class="phrase-row" data-action="${action}" data-value="${esc(p.key)}"><span>${esc(p.ja)}
    ${isMyPhrase(p)?'<small class="source-note">マイフレーズ</small>':''}
    ${showForeign?`<small lang="${p[lang]?lang:'ja'}">${esc(p[lang]||'この言語は未登録')}</small>`:''}</span></button>`;
}
function renderSearch(){
  const results=$('results');
  if(!results)return;
  const {query,source,category}=searchState;
  const pool=phrases().filter(p=>(!category||p.category===category)
    &&(source==='all'||isMyPhrase(p)===(source==='custom')));
  if(!query.trim()&&!category&&source==='all'){
    results.innerHTML=empty('日本語を入力するか、カテゴリーを選んでください。');
    return;
  }
  const matches=query.trim()?searchPhrases(pool,query):pool;
  results.innerHTML=`<section class="panel stack"><h3>検索結果 ${matches.length}件</h3>
    ${matches.length?`<div class="list">${matches.map(p=>phraseRow(p,true)).join('')}</div>`:noResults(query,currentLang())}</section>`;
}
function phraseList(list){
  return `<div class="panel list wide">${list.length?list.map(p=>phraseRow(p)).join(''):empty('フレーズはまだありません。')}</div>`;
}
function answerScreen(kind){
  const lang=currentLang(),q=phraseByKey(kind==='pressure'?'during-1':'interview-3')??data.phrases.find(p=>p.key===(kind==='pressure'?'during-1':'interview-3'));
  const options=kind==='pressure'?data.pressureAnswers:data.painAnswers;
  return `${subhead(kind==='pressure'?'力加減':'痛みの確認')}${kind==='pressure'?`<div class="context-gesture">${gestureLink()}</div>`:''}<section class="panel stack">
    <p class="translation" lang="${lang}">${esc(q[lang])}</p><small>${esc(q.ja)}</small>
    <div class="actions">${button('質問を読み上げ','speak',{value:q[lang],symbol:'sound'})}</div>
    <div class="answers contact-answers">${options.map((p,i)=>`<button type="button" data-action="answer" data-value="${i}" aria-pressed="${answer===String(i)}"><span class="answer-foreign" lang="${lang}">${esc(p[lang])}</span><small>${esc(kind==='pressure'?['弱い（もっと強く）','ちょうどいい','強い（もっと弱く）'][i]:p.ja)}</small><span class="answer-check" aria-hidden="true">✓</span></button>`).join('')}</div>
    ${answer!==''?`<p role="status">${kind==='pressure'?['力を強くしてもよいか確認してください。','今の力加減を続けます。','力を弱めてください。'][Number(answer)]:esc(options[Number(answer)].ja)}</p>${button('もう一度確認する','answer-reset')}`:''}
  </section>`;
}
const figureLabels={
  hi:['सामने','पीछे','दायाँ · बायाँ','बायाँ · दायाँ','बायाँ तलवा','दायाँ तलवा','जहाँ थकान या खिंचाव महसूस हो, कृपया वहाँ टैप करें।','चयन हटाएँ'],
  en:['Front','Back','R · L','L · R','Left sole','Right sole','Tap the areas that feel tired or tense.','Clear'],
  zh:['正面','背面','右 · 左','左 · 右','左脚底','右脚底','请点选感到疲劳或紧绷的部位。','清除'],
  ko:['앞면','뒷면','오른쪽 · 왼쪽','왼쪽 · 오른쪽','왼쪽 발바닥','오른쪽 발바닥','뻐근하거나 피로한 부위를 눌러 주세요.','선택 해제'],
};
function partLabel(key,lang){
  const [part,side]=key.split('-');
  const p=data.bodyParts.find(x=>x.id===part);
  const prefixes={en:['Left ','Right '],zh:['左侧','右侧'],ko:['왼쪽 ','오른쪽 '],ja:['左の','右の'],hi:['बाईं ओर: ','दाईं ओर: ']};
  const name=lang==='en'&&side?p.enOne:p[lang];
  if(lang==='en'&&side){
    const sideName=side==='L'?'left':'right';
    if(part==='sole')return side==='L'?'Left sole':'Right sole';
    if(part==='blades')return `Around the ${sideName} shoulder blade`;
    if(part==='buttocks')return side==='L'?'Left buttock':'Right buttock';
  }
  return side?prefixes[lang][side==='L'?0:1]+(lang==='en'?name.toLowerCase():name):name;
}
function bodyScreen(){
  const lang=currentLang(),labels=figureLabels[lang],selected=[...bodySelection];
  const q=phraseByKey('interview-1')??data.phrases.find(p=>p.key==='interview-1');
  const partText=selected.map(key=>partLabel(key,lang)).join(' / ');
  const parts=data.bodyParts.filter(p=>p.id!=='whole').flatMap(p=>p.sided?[`${p.id}-L`,`${p.id}-R`]:[p.id]);
  return `${subhead('お疲れの部位')}<section class="panel stack body-panel">
    <div class="body-question"><strong lang="${lang}">${esc(labels[6])}</strong></div>
    <div class="body-toolbar" role="group" aria-label="人体図の操作">
      ${button('全身','body-whole',{pressed:bodySelection.has('whole')})}
      ${button('解除','body-clear',{disabled:!selected.length})}
      ${button('質問を読む','speak',{value:q[lang],symbol:'sound'})}
      <select id="body-view" aria-label="人体図の表示">
        ${[['both','両面'],['front','前面'],['back','背面']].map(([view,label])=>
          `<option value="${view}" ${bodyView===view?'selected':''}>${label}</option>`).join('')}
      </select>
      ${button(bodyExpanded?'縮小':'全画面','body-expand',{pressed:bodyExpanded,title:bodyExpanded?'全画面表示を閉じる':'人体図を全画面で表示'})}
    </div>
    ${bodyGraphic(labels,bodySelection,key=>esc(partLabel(key,lang)),bodyView)}
    <div id="body-result" role="status">${selected.length?`<strong lang="${lang}">${esc(partText)}</strong><small>${esc(selected.map(key=>partLabel(key,'ja')).join('・'))}</small>`:'<small>図をタップして部位を選択</small>'}</div>
    ${selected.length?button('部位を読む','speak',{value:partText,symbol:'sound',className:'body-read-selection'}):''}
    <details class="body-parts"><summary>部位名から選ぶ</summary><div class="category-grid">
      ${parts.map(key=>button(partLabel(key,'ja'),'body-part',{value:key,pressed:bodySelection.has(key)})).join('')}
    </div></details>
  </section>`;
}
function postureScreen(){
  const rows=data.posturePhrases.map(ja=>{
    const phrase=data.phrases.find(item=>item.ja===ja);
    return phraseByKey(phrase.key)??phrase;
  });
  const labels=['うつ伏せ','仰向け','横向き','座った姿勢'];
  return subhead('姿勢の指示')+`<div class="posture-grid">${rows.slice(0,4).map((phrase,index)=>
    button(labels[index],'posture-detail',{value:phrase.key,className:'posture-card'})
  ).join('')}</div>
    <section class="panel stack"><h3>その他の姿勢</h3><div class="list">${rows.slice(4).map(p=>phraseRow(p,true,'posture-detail')).join('')}</div></section>`;
}
const quizModes=[['toJa','外国語から意味を選ぶ'],['toForeign','日本語から外国語を選ぶ'],['listen','音声から意味を選ぶ']];
const quizPools=[['all','すべて'],['wrongFirst','間違えた問題を優先'],['learnedOnly','覚えたフレーズのみ']];
function dateText(value){
  return new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value));
}
function quizScreen(){
  const lang=currentLang(),attempts=state.quizAttempts.filter(q=>q.lang===lang),correct=attempts.filter(q=>q.correct).length;
  const history=`<section class="panel stack"><h3>クイズ履歴</h3>
    ${attempts.length?`<p>正解率 ${Math.round(correct/attempts.length*100)}%（${correct} / ${attempts.length}問）</p><ul class="history">
    ${quizModes.map(([id,title])=>`<li>${title} · ${attempts.filter(a=>a.mode===id).length}件</li>`).join('')}</ul>
    <details><summary>最近の回答</summary><ul class="history">${attempts.slice(-10).reverse().map(a=>`<li>${a.correct?'正解':'不正解'} · ${esc(phraseByKey(a.phraseKey)?.ja??a.phraseKey)} <small>${dateText(a.createdAt)}</small></li>`).join('')}</ul></details>
    <details><summary>最近間違えた5問</summary><ul class="history">${attempts.filter(a=>!a.correct).slice(-5).reverse().map(a=>`<li>${esc(phraseByKey(a.phraseKey)?.ja??a.phraseKey)} <small>${dateText(a.createdAt)}</small></li>`).join('')||'<li>ありません</li>'}</ul></details>`:empty('クイズ履歴はまだありません。')}</section>`;
  let content;
  if(!quiz){
    content=`<section class="panel stack">
      ${select('出題方式','quizMode',quizModes,quizMode)}
      ${select('出題範囲','quizPool',quizPools,quizPool)}
      ${button('クイズを始める','quiz-start',{className:'primary'})}
    </section>${history}`;
  }else if(quiz.done){
    content=`<section class="panel stack"><h3>結果　${quiz.correct} / ${quiz.questions.length}問正解</h3>${button('出題設定へ戻る','quiz-reset')}</section>${history}`;
  }else{
    const {phrase,options}=quiz.questions[quiz.index];
    const field=quiz.mode==='toForeign'?lang:'ja';
    const question=quiz.mode==='listen'?button('問題の音声を聞く','speak',{value:phrase[lang],symbol:'sound'})
      :`<p class="translation">${esc(quiz.mode==='toJa'?phrase[lang]:phrase.ja)}</p>`;
    content=`<section class="panel stack">
      <h3>${quiz.index+1} / ${quiz.questions.length}問</h3>${question}
      <div class="answers">${options.map(p=>button(p[field],'quiz-answer',{value:p.key,pressed:quiz.selected===p.key,disabled:!!quiz.selected})).join('')}</div>
      ${quiz.selected?`<p role="status">${quiz.selected===phrase.key?'正解':'正解は「'+esc(phrase[field])+'」です。'}</p>${button(quiz.index+1===quiz.questions.length?'結果を見る':'次の問題','quiz-next',{className:'primary'})}`:''}
      <div>${button('途中で終了','quiz-quit',{className:'quiet'})}</div>
    </section>`;
  }
  return subhead('クイズ')+content;
}
function languageManager(){
  const {order,visible}=state.languageSettings;
  return `<section class="panel stack" aria-labelledby="language-settings">
    <h3 id="language-settings">言語の表示と順番</h3>
    <p>接客と学習で使う言語を選べます。表示する言語は1つ以上必要です。</p>
    <ol class="language-order">${order.map((id,index)=>`<li>
      <label class="check"><input type="checkbox" name="visible-language" value="${id}" ${visible.includes(id)?'checked':''}> ${languageLabels[id]}</label>
      <div class="actions">
        ${button('上へ','language-up',{value:id,title:languageLabels[id]+'を上へ',disabled:index===0})}
        ${button('下へ','language-down',{value:id,title:languageLabels[id]+'を下へ',disabled:index===order.length-1})}
      </div></li>`).join('')}</ol>
  </section>`;
}
function settingsScreen(){
  const lang=currentLang();
  return `${subhead('設定')}<section class="panel stack">
    <h3>文字サイズ</h3><div class="actions" role="group" aria-label="文字サイズ">
    ${[[18,'標準'],[20,'大きめ'],[24,'特大']].map(([size,label])=>button(label+' '+size,'font-size',{value:size,pressed:state.fontSize===size})).join('')}</div>
    </section>${languageManager()}<section class="panel stack">
    <h3>お店とデータ</h3><div class="actions">
      ${button('お店のメニュー','go',{value:'menus'})}${button('マイフレーズ管理','go',{value:'phrase-settings'})}
      ${button('バックアップ・復元','go',{value:'backup'})}
    </div>
  </section><section class="panel stack"><h3>音声</h3>
    ${select('音声の種類（'+languageLabels[lang]+'）','voice',[['','端末から自動選択'],...voiceOptions(lang).map(v=>[v.voiceURI,v.name])],state.audio.voices[lang]??'','id="voice"')}
    ${!synth?'<small>このブラウザは読み上げに対応していません。</small>':!voiceOptions(lang).length?'<small id="voice-note">音声の一覧が表示されない場合は、端末の読み上げ設定もご確認ください。</small>':''}
    ${[['rate','接客時の速度',.5,1.5],['pitch','声の高さ',.5,1.5],['volume','音量',0,1]].map(([key,title,min,max])=>`<label class="field"><span>${title} <output for="audio-${key}">${state.audio[key]}</output></span><input id="audio-${key}" type="range" min="${min}" max="${max}" step=".05" name="${key}" value="${state.audio[key]}" data-audio></label>`).join('')}
    ${button('試聴する','speak',{value:speakSamples[lang],symbol:'sound'})}
  </section><section class="panel stack"><h3>ホーム画面から開く</h3>
    ${installPrompt?button('ホーム画面に追加する','install'):''}
    <p>GalaxyのChromeでこのページを開き、右上のメニューから「ホーム画面に追加」を選んでください。WindowsのChrome・Edgeでも、ブラウザのメニューからアプリのインストールを選べます。</p>
    <small>端末内保存 · <a href="./privacy.html">プライバシーポリシー</a></small>
    ${startupError?`<p role="alert">${esc(startupError)}</p>`:''}
  </section><section class="panel stack"><h3>アプリ情報</h3><p>制作元 B面</p></section>`;
}
function menuSettings(){
  const visible=state.menus.filter(m=>m.visible);
  return `${subhead('お店のメニュー','settings')}<section class="panel stack">
  <div class="section-head"><h3>メニュー一覧</h3>${button('メニューを追加','menu-add',{className:'primary'})}</div>
  ${state.menus.length?state.menus.map((m,i)=>`<article class="course"><strong>${esc(m.name.ja)}</strong>
    <small>${m.visible?'受付に表示':'受付で非表示'} · 最低${m.minimum}分 · ${m.combine?'組み合わせ可':'単独のみ'}</small>
    <div class="actions">${button('編集','menu-edit',{value:m.id})}${button(m.visible?'非表示にする':'表示する','menu-toggle',{value:m.id})}
    ${button('↑','menu-up',{value:m.id,disabled:i===0,title:`${m.name.ja}を上へ`})}
    ${button('↓','menu-down',{value:m.id,disabled:i===state.menus.length-1,title:`${m.name.ja}を下へ`})}
    ${button('削除','menu-delete',{value:m.id,className:'quiet'})}</div></article>`).join(''):empty('お店のメニューはまだありません。')}
  </section><section class="panel stack"><h3>お店全体の受付ルール</h3>
    <form class="stack" data-form="store">
      ${field('コース全体の最低施術時間（分）','storeMin',state.storeMin,'number','min="15" max="1440" step="15" required')}
      ${checkbox('コースの組み合わせを許可する','allowMix',state.allowMix)}${checkbox('受付画面で料金を初期表示する','showPrices',state.showPrices)}
      <button class="primary">受付ルールを保存</button>
    </form>
    <small>料金区分の自動判定は土日と2026〜2027年の国内祝日に対応。会員・特別料金は受付画面で選択できます。</small>
  </section><section class="panel stack"><h3>ワンタップで案内するおすすめ</h3>
    ${visible.length?`<form class="stack" data-form="recommend">
    ${visible.map(m=>select(esc(m.name.ja),m.id,[[0,'含めない'],...durationsFor(m).map(n=>[n,`${n}分`])],state.recommended[m.id]??0)).join('')}
    <button class="primary">おすすめを保存</button></form>`:empty('表示中のメニューを登録すると設定できます。')}
  </section>`;
}
function renderMenuEditor(){
  const m=state.menus.find(x=>x.id===editId);
  return `${subhead(m?'メニュー編集':'メニュー登録','menus')}<form data-form="menu" class="panel stack">
    ${['ja',...languages].map(l=>{
      const label=l==='ja'?'日本語':languageLabels[l];
      return `<fieldset class="stack"><legend>${label}</legend>${field('メニュー名','name-'+l,m?menuTranslation(m,'name',l):'','text','maxlength="100"'+(l==='hi'?'':' required'))}
      ${textarea('説明文','description-'+l,m?menuTranslation(m,'description',l):'','maxlength="800"')}
      ${field('施術範囲','scope-'+l,m?menuTranslation(m,'scope',l):'','text','maxlength="140"')}</fieldset>`;
    }).join('')}
    ${checkbox('オイルを使用する','oil',m?.oil??false)}
    ${checkbox('ほかのメニューと組み合わせられる','combine',m?.combine??true)}
    ${checkbox('受付に表示する','visible',m?.visible??true)}
    ${field('選べる施術時間（分・カンマ区切り）','durations',m?.durations.join(', ')??'15, 30, 45, 60','text','required')}
    ${field('このメニューの最低施術時間（分）','minimum',m?.minimum??15,'number','min="15" max="1440" step="15" required')}
    <details><summary>料金を登録する（任意）</summary><div class="stack">
      <small>例「30=3000, 60=5500」。分＝円の形式で入力してください。空欄は料金未登録になります。</small>
      ${Object.entries(priceKinds).map(([key,label])=>field(label,'price-'+key,Object.entries(m?.prices[key]??{}).map(([d,p])=>`${d}=${p}`).join(', '))).join('')}
    </div></details>
    <button class="primary">メニューを保存</button>
  </form>`;
}
function phraseSettings(){
  const mine=phrases().filter(isMyPhrase).filter(p=>!myCategory||p.category===myCategory);
  const choices=[...new Set(phrases().filter(isMyPhrase).map(p=>p.category))];
  return `${subhead('マイフレーズ管理','settings')}<section class="panel stack">
    ${button('新規登録','phrase-add',{className:'primary',symbol:'plus'})}
    ${select('カテゴリー','my-category',[['','すべて'],...choices.map(c=>[c,categoryChoices.find(([id])=>id===c)?.[1]??c])],myCategory)}
    <div class="list">${mine.map(p=>`<div class="my-phrase-row">${phraseRow(p,true)}
      ${button('編集','phrase-edit',{value:p.key,title:p.ja+'を編集'})}</div>`).join('')||empty('マイフレーズはありません。')}</div>
    </section>`;
}
function phraseEditor(){
  const phrase=phraseByKey(editId);
  const values=Object.fromEntries(languages.flatMap(l=>[[l,phrase?.[l]??''],['reading-'+l,phrase?reading(phrase,l):'']]));
  Object.assign(values,{ja:phrase?.ja??'',category:phrase?.category??categories[0]},drafts[editId||'new']);
  const choices=categoryChoices.some(([id])=>id===values.category)?categoryChoices:[...categoryChoices,[values.category,values.category]];
  return myPhraseEditor(phrase,values,choices,languageLabels,phraseReturn);
}
function backupScreen(){
  return `${subhead('バックアップ・復元','settings')}<section class="panel stack">
  <h3>JSONバックアップ</h3><p>フレーズポケット・お気に入り・マイフレーズ・学習とクイズの記録・メニュー・音声・文字サイズをまとめて保存します。</p>
  ${button('JSONをダウンロード','export',{className:'primary'})}</section>
  <section class="panel stack"><h3>バックアップを復元</h3>
  <p>選んだファイルの内容で、この版の保存データを置き換えます。本人限定版と正式版の間で移すには、元の版でJSONをダウンロードし、移行先で復元してください。</p>
  <label class="field"><span>JSONファイルを選ぶ</span><input id="restore-file" type="file" accept=".json,application/json"></label>
  </section>`;
}
function categoryScreen(){
  const heading=subhead(categoryLabels[category]);
  const receptionPage=category===0||category===1;
  const matching=phrases().filter(p=>p.category===categories[category]);
  const gesture=category===3?`<div class="context-gesture">${gestureLink()}</div>`:'';
  return heading+gesture+(receptionPage?makeReception(state,reception)+'<section class="panel"><h3>接客フレーズ</h3></section>':'')+phraseList(matching);
}
function draw(preserve=true){
  const active=document.activeElement;
  const scrollY=window.scrollY;
  const lang=currentLang();
  const optionsOpen=preserve&&main.querySelector('.reception-options')?.open;
  const partsOpen=preserve&&main.querySelector('.body-parts')?.open;
  document.documentElement.style.setProperty('--text-size',state.fontSize+'px');
  const pageMap={
    home,'language-assist':languageAssist,category:categoryScreen,guest:()=>makeGuestScreen(state,reception,guest,lang),pressure:()=>answerScreen('pressure'),pain:()=>answerScreen('pain'),body:bodyScreen,
    posture:postureScreen,search:()=>searchScreen(searchState.query,searchState.source,searchState.category,categoryChoices),
    pocket:()=>pocketEditor(pocketRows(),lang),'pocket-add':()=>pocketPicker(pocketQuery,availablePocketPhrases(),state.pocket),
    gestures:()=>gestureScreen(lang),...study.views,quiz:quizScreen,favorites:()=>subhead('お気に入り')+phraseList(state.favorites.map(phraseByKey).filter(Boolean)),
    settings:settingsScreen,menus:menuSettings,'menu-edit':renderMenuEditor,backup:backupScreen,'phrase-settings':phraseSettings,'phrase-edit':phraseEditor,
  };
  document.body.classList.toggle('body-route',page==='body');
  document.body.classList.toggle('body-expanded',page==='body'&&bodyExpanded);
  document.body.classList.toggle('guest-route',page==='guest'||page==='language-assist');
  document.body.classList.toggle('gesture-route',page==='gestures');
  $('header').innerHTML=`<div class="brand"><img src="./salon-gogaku-green-192.png" width="44" height="44" alt=""><div><h1>サロン語学</h1>${page==='home'?'<p class="brand-tagline">接客にも、毎日の学習にも。</p>':''}</div></div>
    `;
  const isStudy=study.hasStudyPage(page);
  const languages=['guest','language-assist','menu-edit','phrase-edit'].includes(page)?'':languagePicker();
  const markup=(isStudy?'':languages)+pageMap[page]();
  renderAdPage(main,markup,page,adPlacement[page],ad(),isStudy?languages:'');
  main.classList.toggle('study-main',isStudy);
  if(optionsOpen&&main.querySelector('.reception-options'))main.querySelector('.reception-options').open=true;
  if(partsOpen&&main.querySelector('.body-parts'))main.querySelector('.body-parts').open=true;
  const activeTab=isStudy||page==='quiz'?'learn':workPages.has(page)?'settings':
    ['pocket-add','favorites'].includes(page)?'pocket':tabs.some(([id])=>id===page)?page:'home';
  $('nav').innerHTML=tabs.map(([id,label,symbol])=>button(label,'go',{value:id,symbol,pressed:activeTab===id})).join('');
  if(page==='search')renderSearch();
  if(preserve){
    if(active?.dataset.action){
      const candidates=[...document.querySelectorAll('[data-action]')].filter(e=>e.dataset.action===active.dataset.action);
      (candidates.find(e=>e.dataset.value===active.dataset.value&&!e.disabled)??candidates.find(e=>active.getAttribute('aria-label')&&e.getAttribute('aria-label')===active.getAttribute('aria-label')&&!e.disabled))?.focus({preventScroll:true});
    }
    if(bodyKeyboardFocus&&active?.dataset.zone){
      [...main.querySelectorAll('[data-zone]')].find(e=>e.dataset.zone===active.dataset.zone&&e.closest('.body-front')?.textContent===active.closest('.body-front')?.textContent)?.focus({preventScroll:true});
    }
    window.scrollTo(0,scrollY);
  }
  if(page==='settings')syncVoices(lang);
}
function go(next,push=true){
  if(next!==page){
    ++languageRequest;if(study.hasStudyPage(page))study.stop();answer='';studyAudio.cancel();}
  if(next==='body'&&next!==page){bodySelection.clear();bodyView='both';bodyExpanded=false;}
  if(next==='quiz'&&quiz&&quiz.lang!==currentLang())quiz=null;
  if(next==='pocket-add'&&next!==page)pocketQuery='';
  page=next;
  draw(false);
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
  if(push){
    const name=next==='category'?'section-'+category:next;
    const hash=name==='home'?'':name;
    if(location.hash.slice(1)!==hash)history.pushState({page:next,category,editId,gestureFrom,phraseReturn},'',
      hash?'#'+hash:location.pathname+location.search);
  }
}
function openRoute(){
  const route=location.hash.slice(1);
  if(route==='guest'){
    category=history.state?.category===1?1:0;
    if(guest)go('guest',false);
    else{
      history.replaceState({page:'category',category},'','#section-'+category);
      go('category',false);
    }
  }else if(/^section-[0-7]$/.test(route)){
    category=Number(route.at(-1));
    go('category',false);
  }else{
    const safeRoutes=['home','search','pressure','pain','body','posture','language-assist','quiz','favorites','pocket','pocket-add','gestures',...studyPages,...workPages];
    editId=history.state?.editId??'';
    phraseReturn=history.state?.phraseReturn==='search'?'search':'phrase-settings';
    if(route==='gestures')gestureFrom=history.state?.gestureFrom??'home';
    go(safeRoutes.includes(route)?route:'home',false);
  }
}
function syncVoices(lang=currentLang()){
  const selectBox=$('voice');
  if(selectBox){
    const voices=voiceOptions(lang);
    selectBox.replaceChildren(new Option('端末から自動選択',''),...voices.map(v=>new Option(v.name,v.voiceURI)));
    selectBox.value=state.audio.voices[lang]??'';
    if(selectBox.selectedIndex<0)selectBox.selectedIndex=0;
    if(voices.length)$('voice-note')?.remove();
  }
}
function renderIfChanged(ok){if(ok)draw();}
function changeZone(key){
  if(key==='whole'){
    const previously=bodySelection.has('whole');
    bodySelection.clear();
    if(!previously)bodySelection.add('whole');
  }else{
    bodySelection.delete('whole');
    if(bodySelection.has(key))bodySelection.delete(key);
    else bodySelection.add(key);
  }
  draw();
}
function resetCourseIfInvalid(){
  if(!courseStatus(state,reception.course,activeCap(reception)).within)reception.course={};
}
function showGuestStep(step){
  studyAudio.cancel();
  guest.step=step;
  go('guest',false);
}
function reviewGuestCourse(course,from){
  reception.course=course;
  guest.reviewFrom=from;
  showGuestStep('review');
}
function toggleFavorite(key){
  if(!commit(s=>{s.favorites=isFavorite(key)?s.favorites.filter(k=>k!==key):[...s.favorites,key];}))return;
  if(dialog.open)drawCustomer();
  draw();
}
function setPocket(key,added){
  if((added&&!phraseByKey(key))||added===inPocket(key))return;
  if(commit(s=>{s.pocket=added?[...s.pocket,key]:s.pocket.filter(item=>item!==key);})){
    if(dialog.open)drawCustomer();
    draw();
    toast(added?'ポケットに追加しました。':'ポケットから解除しました。');
  }
}
function movePocket(key,offset){
  const index=state.pocket.indexOf(key),target=index+offset;
  if(index<0||target<0||target>=state.pocket.length)return;
  renderIfChanged(commit(s=>{[s.pocket[index],s.pocket[target]]=[s.pocket[target],s.pocket[index]];}));
}
function downloadBackup(){
  const backup=new Blob([JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(backup);
  const link=document.createElement('a');
  link.href=url;
  link.download='bside-salon-phrases-backup.json';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function updateLanguages(settings,language,focusSelector){
  const request=++languageRequest;
  try{await loadLanguage(language);}
  catch{
    if(request===languageRequest){
      draw();
      toast('言語データを読み込めませんでした。接続を確認して、もう一度お試しください。');
    }
    return;
  }
  if(request!==languageRequest)return;
  const changed=language!==currentLang();
  if(changed){if(study.hasStudyPage(page))study.stop();studyAudio.cancel();}
  if(!commit(s=>{s.language=language;s.languageSettings=settings;})){draw();return;}
  if(changed){
    if(study.hasStudyPage(page))study.languageChanged(page);
    if(quiz?.done)quiz=null;
    if(page==='search')saveSession();
  }
  draw();
  const target=focusSelector&&main.querySelector(focusSelector);
  if(target&&!target.disabled)target.focus({preventScroll:true});
}
async function useVisitorLanguage(value){
  if(!Object.hasOwn(languageInfo,value))return;
  const request=++languageRequest;
  try{await loadLanguage(value);}
  catch{
    if(request===languageRequest)toast('言語データを読み込めませんでした。接続を確認して、もう一度お試しください。');
    return;
  }
  if(request!==languageRequest)return;
  visitorLanguage=value;
  studyAudio.cancel();
  if(page==='language-assist')go('home');
  else draw();
}
function moveLanguage(id,offset){
  const settings=state.languageSettings;
  const order=[...settings.order],index=order.indexOf(id),next=index+offset;
  if(index<0||next<0||next>=order.length)return;
  [order[index],order[next]]=[order[next],order[index]];
  const direction=offset<0?'up':'down';
  void updateLanguages(languageSettings({...settings,order}),currentLang(),`[data-action="language-${direction}"][data-value="${id}"]`);
}
function toggleLanguage(input){
  const id=input.value;
  const settings=state.languageSettings;
  const visible=input.checked?[...settings.visible,id]:settings.visible.filter(l=>l!==id);
  if(!visible.length){input.checked=true;toast('表示する言語を1つ以上選んでください。');return;}
  const next=languageSettings({...settings,visible});
  void updateLanguages(next,next.visible.includes(currentLang())?currentLang():next.visible[0],`input[name="visible-language"][value="${id}"]`);
}
const actions={
  go,
  category(value){category=Number(value);go('category');},
  language(value){
    if(!state.languageSettings.visible.includes(value))return;
    if(visitorLanguage&&contactPages.has(page)){void useVisitorLanguage(value);return;}
    void updateLanguages(state.languageSettings,value);
  },
  'visitor-choose'(){
    visitorSearch=$('search')?.value.trim()??'';
    go('language-assist');
  },
  'visitor-language':value=>void useVisitorLanguage(value),
  'visitor-reset'(){
    ++languageRequest;
    visitorLanguage='';
    studyAudio.cancel();
    draw();
  },
  'language-up':value=>moveLanguage(value,-1),
  'language-down':value=>moveLanguage(value,1),
  phrase(key){const p=phraseByKey(key);if(p)showCustomer(p,{phrase:p});},
  'posture-detail'(key){
    const phrase=phraseByKey(key)??data.phrases.find(p=>p.key===key);
    if(phrase)showCustomer(phrase,{phrase});
  },
  'speak-slow'(text){void speak(text,slowSpeechRate(state.audio.rate));},
  async 'copy-translation'(){
    const text=customerContent?.content[currentLang()];
    if(!text)return;
    try{
      if(!navigator.clipboard)throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(text);
      const control=dialog.querySelector('[data-action="copy-translation"]');
      if(control)control.textContent='コピーしました';
    }catch{
      const title=$('customer-title');
      const control=dialog.querySelector('[data-action="copy-translation"]');
      if(!title||!control)return;
      const range=document.createRange();
      range.selectNodeContents(title);
      const selection=window.getSelection();
      selection.removeAllRanges();selection.addRange(range);
      if(document.execCommand?.('copy')){
        selection.removeAllRanges();
        control.textContent='コピーしました';
      }else control.textContent='選択した翻訳文をコピー';
    }
  },
  'font-size'(value){
    const size=Number(value);
    if([18,20,24].includes(size))renderIfChanged(commit(s=>{s.fontSize=size;}));
  },
  speak,
  'close-dialog'(){dialog.close();studyAudio.cancel();},
  'expand-dialog'(){dialog.dataset.presentation='open';drawCustomer();},
  favorite:toggleFavorite,
  'pocket-toggle':key=>setPocket(key,!inPocket(key)),
  'pocket-add':key=>setPocket(key,true),
  'pocket-remove':key=>setPocket(key,false),
  'pocket-up':key=>movePocket(key,-1),
  'pocket-down':key=>movePocket(key,1),
  'pocket-play'(key){
    const phrase=phraseByKey(key);
    if(phrase){
      showCustomer(phrase,{expanded:!!phrase[currentLang()],phrase});
      speak(phrase[currentLang()]);
    }
  },
  'gesture-open'(){
    gestureFrom=page;
    go('gestures');
  },
  'gesture-back'(){
    if(history.state?.page==='gestures'&&history.state.gestureFrom===gestureFrom){history.back();return;}
    if(gestureFrom==='category'){category=3;go('category');}
    else go(gestureFrom==='pressure'?'pressure':'home');
  },
  answer(value){answer=answer===value?'':value;draw();},
  'answer-reset'(){answer='';draw();},
  'body-part':changeZone,
  'body-expand'(){bodyExpanded=!bodyExpanded;draw(false);if(bodyExpanded)window.scrollTo(0,0);},
  'body-whole'(){changeZone('whole');},
  'body-clear'(){bodySelection.clear();draw();},
  'quiz-start'(){
    if(quizMode==='listen'&&(!synth||(!voiceOptions(currentLang()).length&&(currentLang()==='hi'||synth.getVoices().length)))){
      toast('この言語の音声を端末で使えるようにしてください。');return;
    }
    const questions=makeQuiz(phrases(),state,currentLang(),quizMode,quizPool);
    if(!questions.length){toast('この条件で4択クイズを作れるフレーズがありません。');return;}
    quiz={questions,mode:quizMode,lang:currentLang(),index:0,correct:0,selected:'',done:false};
    draw();
  },
  'quiz-answer'(key){
    if(!quiz||quiz.selected||quiz.done)return;
    const {phrase,options}=quiz.questions[quiz.index];
    if(!options.some(p=>p.key===key))return;
    const correct=key===phrase.key;
    if(!commit(s=>s.quizAttempts.push({phraseKey:phrase.key,lang:quiz.lang,mode:quiz.mode,correct,createdAt:new Date().toISOString()})))return;
    quiz.selected=key;
    quiz.correct+=Number(correct);
    draw();
  },
  'quiz-next'(){
    if(!quiz?.selected)return;
    if(quiz.index===quiz.questions.length-1)quiz.done=true;
    else{quiz.index+=1;quiz.selected='';}
    draw();
  },
  'quiz-quit'(){if(confirm('今回のクイズを終了しますか？回答済みの記録は保存されます。')){quiz=null;draw();}},
  'quiz-reset'(){quiz=null;draw();},
  arrival(value){
    const message=statusText(value,'');
    showCustomer(message,{expanded:true});
  },
  'reception-cap'(value){
    if(!['all','other'].includes(value)&&!limits.includes(Number(value)))return;
    reception.cap=value;
    resetCourseIfInvalid();
    draw();
    if(value==='other')main.querySelector('[data-cap-custom]').focus({preventScroll:true});
  },
  'guest-open'(){
    if(!activeCap(reception))return;
    guest={step:'menu',menuId:'',reviewFrom:'menu'};
    reception.course={};
    go('guest');
  },
  'guest-exit'(){
    guest=null;
    reception.course={};
    if(history.state?.page==='guest')history.back();
    else go('category');
  },
  'guest-back'(){
    if(guest.step==='review')showGuestStep(guest.reviewFrom);
    else actions['guest-again']();
  },
  'guest-again'(){
    reception.course={};
    guest.menuId='';
    showGuestStep('menu');
  },
  'guest-select-menu'(id){
    const menu=state.menus.find(item=>item.id===id);
    if(!menu||!singleMenuTimes(menu,state.storeMin,activeCap(reception)).length)return;
    guest.menuId=id;
    showGuestStep('time');
  },
  'guest-single'(value){
    const duration=Number(value);
    const course={[guest.menuId]:duration};
    if(courseStatus(state,course,activeCap(reception)).ready)reviewGuestCourse(course,'time');
  },
  'guest-recommend'(){
    if(courseStatus(state,state.recommended,activeCap(reception)).ready)reviewGuestCourse({...state.recommended},'menu');
  },
  'guest-mix'(){
    if(!mixMenuOptions(state,activeCap(reception)).length)return;
    reception.course={};
    showGuestStep('mix');
  },
  'guest-adjust'(value){
    const [id,num]=value.split(':');
    const duration=Number(num);
    const cap=activeCap(reception);
    const option=mixMenuOptions(state,cap).find(({menu})=>menu.id===id);
    if(!option||(duration&&!option.times.includes(duration)))return;
    const next={...reception.course};
    if(duration)next[id]=duration;
    else delete next[id];
    if(courseStatus(state,next,cap).within){reception.course=next;draw();}
  },
  'guest-clear'(){reception.course={};draw();},
  'guest-review-mix'(){
    const status=courseStatus(state,reception.course,activeCap(reception));
    if(status.ready&&status.items.length>1)reviewGuestCourse(reception.course,'mix');
  },
  'menu-add'(){editId='';go('menu-edit');},
  'menu-edit'(id){editId=id;go('menu-edit');},
  'menu-toggle'(id){
    if(commit(s=>{const m=s.menus.find(x=>x.id===id);m.visible=!m.visible;})){resetCourseIfInvalid();draw();}
  },
  'menu-up'(id){moveMenu(id,-1);},
  'menu-down'(id){moveMenu(id,1);},
  'menu-delete'(id){
    const name=state.menus.find(m=>m.id===id)?.name.ja;
    if(name&&confirm(`「${name}」を削除しますか？`)&&commit(s=>{
      s.menus=s.menus.filter(m=>m.id!==id);
      delete s.recommended[id];
    })){resetCourseIfInvalid();draw();}
  },
  'phrase-add'(){editId='';phraseReturn='phrase-settings';go('phrase-edit');},
  'phrase-add-search'(){
    editId='';phraseReturn='search';
    drafts.new={...drafts.new,ja:searchState.query.trim(),category:searchState.category||drafts.new?.category||categories[0]};
    saveSession();go('phrase-edit');
  },
  'phrase-edit'(id){if(!isMyPhrase(phraseByKey(id)??{}))return;editId=id;phraseReturn='phrase-settings';go('phrase-edit');},
  'phrase-delete'(key){
    const p=phraseByKey(key);
    if(!p||!isMyPhrase(p)||!confirm(`「${p.ja}」をマイフレーズから削除しますか？`))return;
    if(commit(s=>{
      s.customPhrases=s.customPhrases.filter(p=>`u${p.id}`!==key);
      s.favorites=s.favorites.filter(k=>k!==key);
      s.pocket=s.pocket.filter(k=>k!==key);
      s.progress=s.progress.filter(p=>p.phraseKey!==key);
    })){delete drafts[key];saveSession();quiz=null;go('phrase-settings');}
  },
  'phrase-unhide'(key){renderIfChanged(commit(s=>{s.hiddenPhrases=s.hiddenPhrases.filter(k=>k!==key);}));},
  export:downloadBackup,
  async install(){
    if(!installPrompt)return;
    await installPrompt.prompt();
    installPrompt=null;
    draw();
  },
};
function moveMenu(id,offset){
  const i=state.menus.findIndex(m=>m.id===id);
  const next=i+offset;
  if(i<0||next<0||next>=state.menus.length)return;
  renderIfChanged(commit(s=>{[s.menus[i],s.menus[next]]=[s.menus[next],s.menus[i]];}));
}
function checked(data,key){return data.has(key);}
const digits=str=>String(str??'').normalize('NFKC').trim();
function saveMenu(form){
  const f=new FormData(form);
  const getTranslated=key=>Object.fromEntries(['ja',...languages].map(l=>[l,String(f.get(`${key}-${l}`)??'').trim()]));
  const name=getTranslated('name'),description=getTranslated('description'),scope=getTranslated('scope');
  if(['ja',...defaultLanguages].some(lang=>!name[lang])){toast('日本語・英語・中国語・韓国語のメニュー名を入力してください。');return;}
  const durations=[...new Set(digits(f.get('durations')).split(/[,、\s]+/).map(Number))].sort((a,b)=>a-b);
  const minimum=Number(f.get('minimum'));
  if(!durations.every(validDuration)||!validDuration(minimum)||!durations.some(n=>n>=minimum)){
    toast('最低施術時間以上のコースを含め、15分刻みで登録してください。');return;
  }
  const prices={};
  for(const kind of Object.keys(priceKinds)){
    const value=digits(f.get('price-'+kind));
    if(!value)continue;
    const entries=value.split(/[,、\n]+/).map(s=>s.trim().match(/^(\d+)\s*=\s*(\d+)$/));
    if(entries.some(e=>!e||!durations.includes(Number(e[1]))||Number(e[2])>10000000)
      ||new Set(entries.map(e=>Number(e[1]))).size!==entries.length){
      toast(`${priceKinds[kind]}は登録済みの時間を使い、例「30=3000」の形式で入力してください。`);
      return;
    }
    prices[kind]=Object.fromEntries(entries.map(([,d,p])=>[Number(d),Number(p)]));
  }
  const id=editId||crypto.randomUUID();
  const menu={id,name,description,scope,durations,minimum,prices,oil:checked(f,'oil'),visible:checked(f,'visible'),combine:checked(f,'combine')};
  if(commit(s=>{
    const idx=s.menus.findIndex(m=>m.id===id);
    if(idx<0)s.menus.push(menu);
    else s.menus[idx]=menu;
    if(s.recommended[id]&&!durationsFor(menu).includes(s.recommended[id]))delete s.recommended[id];
  })){resetCourseIfInvalid();go('menus');toast('メニューを保存しました。');}
}
function savePhrase(form){
  const values=draftValues(form),current=phraseByKey(editId);
  if(current&&!isMyPhrase(current))return;
  const phrase={ja:values.ja.trim(),category:values.category};
  if(!phrase.ja){toast('日本語のフレーズを入力してください。');return;}
  for(const language of languages){
    phrase[language]=(values[language]??'').trim();
    phrase[language+'Reading']=phrase[language]?(values['reading-'+language]??'').trim():'';
  }
  if(!languages.some(language=>phrase[language])){
    toast('外国語の翻訳を1つ以上入力してください。');
    return;
  }
  if(commit(s=>{
    if(!current)s.customPhrases.push({...phrase,id:s.nextPhraseId++});
    else s.customPhrases=s.customPhrases.map(p=>p.id===current.id?{...phrase,id:p.id}:p);
  })){
    delete drafts[editId||'new'];saveSession();
    quiz=null;go(phraseReturn);toast('マイフレーズを保存しました。');
  }
}
function saveStore(form){
  const f=new FormData(form),minimum=Number(f.get('storeMin'));
  if(!validDuration(minimum))return;
  if(commit(s=>{
    s.storeMin=minimum;
    s.allowMix=checked(f,'allowMix');
    s.showPrices=checked(f,'showPrices');
  })){reception.showPrices=null;resetCourseIfInvalid();draw();toast('受付ルールを保存しました。');}
}
function saveRecommendation(form){
  const course=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,Number(v)]).filter(([,v])=>v));
  if(Object.keys(course).length&&!courseStatus(state,course).ready){
    toast('最低施術時間と組み合わせ条件を満たすコースを選んでください。');return;
  }
  if(commit(s=>{s.recommended=course;})){draw();toast('おすすめコースを保存しました。');}
}
async function restore(fileInput){
  const file=fileInput.files[0];
  fileInput.value='';
  if(!file)return;
  let restored;
  try {restored=importBackup(JSON.parse(await file.text()));}
  catch{toast('復元できませんでした。対応するバックアップJSONを選んでください。');return;}
  if(!confirm(`ポケット ${restored.pocket.length}件、お気に入り ${restored.favorites.length}件、追加フレーズ ${restored.customPhrases.length}件、メニュー ${restored.menus.length}件。この内容で端末のデータを置き換えますか？`))return;
  try{await loadLanguage(restored.language);}
  catch{toast('言語データを読み込めません。再接続して復元をお試しください。');return;}
  ++languageRequest;
  if(commit(s=>Object.assign(s,restored))){
    visitorLanguage='';
    Object.keys(drafts).forEach(key=>delete drafts[key]);saveSession();
    quiz=null;reception.course={};reception.showPrices=null;reception.priceKind='auto';
    draw();toast('バックアップを復元しました。');
  }
}
document.addEventListener('pointerdown',e=>{
  bodyKeyboardFocus=false;
  document.body.classList.remove('body-keyboard-focus');
  // The click still selects the SVG zone. Prevent pointer focus and its native highlight.
  if(e.isPrimary&&e.button===0&&e.target.closest('[data-zone]'))e.preventDefault();
});
document.addEventListener('click',e=>{
  if(e.target.closest('[data-external-search]'))saveSession();
  const zone=e.target.closest('[data-zone]');
  if(zone){changeZone(zone.dataset.zone);return;}
  const target=e.target.closest('button[data-action]');
  if(target&&!target.disabled)(actions[target.dataset.action]??study.actions[target.dataset.action])?.(target.dataset.value);
});
document.addEventListener('keydown',e=>{
  if(page==='body'&&['Tab',' ','Enter'].includes(e.key)){
    bodyKeyboardFocus=true;
    document.body.classList.add('body-keyboard-focus');
  }
  if(e.target.dataset?.zone&&[' ','Enter'].includes(e.key)){
    e.preventDefault();changeZone(e.target.dataset.zone);
  }
});
document.addEventListener('submit',e=>{
  const form=e.target,type=form.dataset.form;
  if(!type)return;
  e.preventDefault();
  if(study.submit(form))return;
  if(type==='home-search'){
    searchState.query=form.elements.search.value.trim();
    searchState.source='all';
    searchState.category='';
    saveSession();go('search');return;
  }
  if(type==='arrival'){
    const f=new FormData(form);
    const kind=f.has('wait')?'wait':'time';
    let value=String(f.get(kind));
    if(kind==='time'){
      const input=form.elements.namedItem('time');
      const error=form.querySelector('#arrival-time-error');
      value=parseArrivalTime(value);
      error.hidden=!!value;
      error.textContent=value?'':'時刻を確認してください。0:00〜23:59を3桁か4桁で入力できます（例：900、1330）。';
      if(!value){
        input.setAttribute('aria-invalid','true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      input.value=value;
    }
    reception[kind]=value;
    showCustomer(statusText(kind,value),{expanded:true});
  }else{
    ({menu:saveMenu,phrase:savePhrase,store:saveStore,recommend:saveRecommendation})[type]?.(form);
  }
});
document.addEventListener('input',e=>{
  if(e.target.matches('[data-cap-custom]')){
    reception.other=e.target.validity.valid?Number(e.target.value):0;
    main.querySelector('[data-action="guest-open"]').disabled=!reception.other;
    resetCourseIfInvalid();
  }
  if(e.target.form?.dataset.form==='arrival'&&['time','wait'].includes(e.target.name)){
    reception[e.target.name]=e.target.value;
  }
  if(e.target.id==='search'&&page==='home'){
    const query=e.target.value.trim();
    const matches=query?searchPhrases(phrases(),query):[];
    $('home-search-results').innerHTML=query?matches.length
      ?`<section class="panel stack"><h2>検索結果</h2><div class="list">${matches.slice(0,4).map(p=>phraseRow(p,true)).join('')}</div></section>`
      :empty('該当するフレーズがありません。「検索」で外部検索やマイフレーズ追加を利用できます。'):'';
  }
  if(e.target.id==='search'&&page==='search'){searchState.query=e.target.value;saveSession();renderSearch();}
  if(e.target.form?.dataset.form==='phrase'){drafts[editId||'new']=draftValues(e.target.form);saveSession();}
  if(e.target.id==='pocket-search'){
    pocketQuery=e.target.value;
    $('pocket-options').innerHTML=pocketOptions(availablePocketPhrases(),state.pocket);
  }
  if(e.target.name==='time'&&e.target.form?.dataset.form==='arrival'){
    e.target.removeAttribute('aria-invalid');
    const error=e.target.form.querySelector('#arrival-time-error');
    error.hidden=true;
    error.textContent='';
  }
  if(e.target.matches('[data-audio]'))e.target.closest('label').querySelector('output').textContent=e.target.value;
});
document.addEventListener('change',e=>{
  const input=e.target;
  if(['search-source','search-category'].includes(input.name)){
    searchState[input.name==='search-source'?'source':'category']=input.value;saveSession();renderSearch();return;
  }
  if(input.name==='visible-language'){toggleLanguage(input);return;}
  if(input.name==='my-category'){myCategory=input.value;draw();return;}
  if(input.id==='body-view'){bodyView=input.value;draw();$('body-view').focus({preventScroll:true});return;}
  if(input.id==='restore-file'){void restore(input);return;}
  if(input.id==='voice'){commit(s=>{s.audio.voices[currentLang()]=input.value;});return;}
  if(input.matches('[data-audio]')){
    if(!commit(s=>{s.audio[input.name]=Number(input.value);}))draw();
    return;
  }
  if(input.name==='quizMode')quizMode=input.value;
  if(input.name==='quizPool')quizPool=input.value;
  if(study.changeSetting(input))return;
  if(input.name==='session-price'){reception.showPrices=input.checked;draw();}
  if(input.matches('[data-reception]')){
    reception[input.name]=input.value;
    draw();
  }
});
dialog.addEventListener('close',()=>{studyAudio.cancel();customerContent=null;});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(page==='settings')draw();});
window.addEventListener('popstate',()=>{if(dialog.open)dialog.close();openRoute();});
synth?.addEventListener('voiceschanged',()=>{syncVoices();study.voicesChanged();});
function stopWhenLeaving(){
  study.blurred();
  studyAudio.cancel();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWhenLeaving();});
window.addEventListener('pagehide',stopWhenLeaving);
async function start(){
  try{await loadLanguage(currentLang());}
  catch{
    startupError='言語データを読み込めませんでした。接続を確認してください。';
    const fallback=state.languageSettings.visible.find(id=>id!==currentLang())??'en';
    try{
      await loadLanguage(fallback);
      state.language=fallback;
      if(!state.languageSettings.visible.includes(fallback))state.languageSettings=languageSettings();
    }catch{
      main.textContent=startupError;
      return;
    }
  }
  openRoute();
  if(startupError)toast(startupError);
}
void start();
