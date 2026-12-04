import data from './phrases.js';
import {bodyGraphic} from './body.js';
import {activeCap,makeGuestScreen,makeReception,parseArrivalTime,statusText} from './reception.js';
import {ad,button,checkbox,empty,esc,field,icon,select,subhead,textarea} from './ui.js';
import {categories,courseStatus,limits,mixMenuOptions,singleMenuTimes,durationsFor,importBackup,languages,listPhrases,makeQuiz,newState,priceKinds,reading,searchPhrases,validDuration} from './model.js';

import {createStudy,studyPages} from './study.js';
import {renderAdPage} from './ads.js';
import {createStudySpeech} from './study-speech.js';
import {gestureLink,gestureScreen,pocketEditor,pocketOptions,pocketPicker,pocketSection} from './contact-tools.js';

const $=id=>document.getElementById(id);
const main=$('main');
const dialog=$('customer');
const STORAGE='bside-salon-phrases-v1';
const languageLabels={en:'英語',zh:'中国語',ko:'韓国語'};
const categoryLabels=['受付・予約','メニュー案内','問診・注意事項','着替え・施術前','施術中','施術後','お会計','日常会話'];
const tools=[
  ['pressure','力加減'],['pain','痛みの確認'],['body','お疲れの部位'],['posture','姿勢の指示'],
];
const tabs=[['home','接客','home'],['learn','学習','book'],['quiz','クイズ','quiz'],['favorites','お気に入り','star']];
const workPages=new Set(['settings','menus','menu-edit','backup','phrase-settings','phrase-edit']);
const adPlacement={...Object.fromEntries(studyPages.map(id=>[id,'top'])),quiz:'top',backup:'top',settings:'bottom','menu-edit':'bottom'};
const speakSamples={en:'Welcome. Please make yourself comfortable.',zh:'欢迎光临，请您放松。',ko:'어서 오세요. 편하게 계세요.'};
let state=newState();
let startupError='';
try {
  const stored=localStorage.getItem(STORAGE);
  if(stored)state=importBackup(JSON.parse(stored));
}catch{startupError='端末内のデータを読み込めません。設定からバックアップを復元できます。';}
let page='home',category=0,query='',answer='';
let quiz=null,quizMode='toJa',quizPool='all',editId='',installPrompt=null,customerContent=null;
const bodySelection=new Set();
const reception={cap:'all',other:0,time:'',wait:'',course:{},priceKind:'auto',showPrices:null};
let guest=null,pocketQuery='',gestureFrom='home';
let toastTimer,utterance;
const synth=window.speechSynthesis;
const currentLang=()=>state.language;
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
function speak(text,rate=state.audio.rate,lang=currentLang()){
  if(!text)return;
  if(!synth||typeof SpeechSynthesisUtterance==='undefined'){toast('このブラウザは読み上げに対応していません。');return;}
  const locale=data.langs.find(x=>x.id===lang).speech;
  const voices=voiceOptions(lang);
  if(!voices.length&&synth.getVoices().length){
    toast(`${languageLabels[lang]}の音声を端末に追加してください。`);
    return;
  }
  synth.cancel();
  utterance=new SpeechSynthesisUtterance(text);
  utterance.lang=locale;
  utterance.voice=voices.find(v=>v.voiceURI===state.audio.voices[lang])
    ??voices.find(v=>v.localService&&v.lang===locale&&v.default)
    ??voices.find(v=>v.localService&&v.lang===locale)
    ??voices.find(v=>v.localService)
    ??voices.find(v=>v.lang===locale)
    ??voices[0]??null;
  utterance.rate=rate;
  utterance.pitch=state.audio.pitch;
  utterance.volume=state.audio.volume;
  utterance.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))toast('音声を再生できません。端末の読み上げ音声と音量をご確認ください。');};
  synth.speak(utterance);
}
function showCustomer(content,{expanded=false,phrase=null}={}){
  customerContent={content,phrase};
  dialog.dataset.presentation=expanded?'open':'';
  drawCustomer();
  if(!dialog.open)dialog.showModal();
}
function drawCustomer(){
  const {content,phrase}=customerContent;
  const lang=currentLang(),text=content[lang];
  const labels={en:['Read aloud','Close'],zh:['朗读','关闭'],ko:['읽어 주기','닫기']}[lang];
  const expanded=dialog.dataset.presentation==='open';
  dialog.innerHTML=`<div class="line-wrap"><span>${languageLabels[lang]}</span>${button(expanded?labels[1]:'閉じる','close-dialog',{className:'quiet'})}</div>
    <div class="customer-text"><h2 id="customer-title" lang="${lang}">${text?esc(text):'この言語の翻訳は未登録です'}</h2>
    ${!expanded&&phrase&&reading(phrase,lang)?`<small>${esc(reading(phrase,lang))}</small>`:''}
    <p>${esc(content.ja)}</p></div>
    <div class="actions">${button(expanded?labels[0]:'読み上げ','speak',{value:text,symbol:'sound',className:'primary',disabled:!text})}
    ${expanded?'':button('お客様に見せる','expand-dialog',{symbol:'screen',disabled:!text})}
    ${!expanded&&phrase?button(isFavorite(phrase.key)?'お気に入り済み':'お気に入り','favorite',{value:phrase.key,symbol:'star',pressed:isFavorite(phrase.key)}):''}
    ${!expanded&&phrase&&phraseByKey(phrase.key)?button(inPocket(phrase.key)?'ポケットから解除':'ポケットに追加','pocket-toggle',{
      value:phrase.key,symbol:'plus',pressed:inPocket(phrase.key)}):''}</div>`;
}
function languagePicker(){
  return `<div class="langs" role="group" aria-label="利用言語">${languages.map(l=>button(languageLabels[l],'language',{value:l,pressed:l===currentLang(),disabled:page==='quiz'&&quiz&&!quiz.done})).join('')}</div>`;
}
function home(){
  const lang=currentLang();
  return `<label class="search">${icon('search')}<input type="search" id="search" value="${esc(query)}" placeholder="日本語で検索（例：力加減、トイレ）" aria-label="日本語でフレーズ検索" autocomplete="off"></label>
    <div id="results" ${query.trim()?'':'hidden'}></div>
    <div id="home-content" ${query.trim()?'hidden':''}>
      <div class="tools">${tools.map(([id,label])=>button(label,'go',{value:id,symbol:id})).join('')}</div>
      <div class="home-contact-extra">${gestureLink()}</div>
      ${pocketSection(pocketRows(),lang)}
      <section class="home-section"><h2>場面から探す</h2><div class="category-grid">
      ${categoryLabels.map((label,i)=>button(label,'category',{value:i})).join('')}</div></section>
    </div>
    <div class="home-footer"><a href="https://translate.google.com/?sl=ja&amp;tl=${lang}&amp;op=translate" target="_blank" rel="noopener noreferrer">Google 翻訳を開く ↗</a></div>`;
}
function phraseRow(p,showForeign=false,action='phrase'){
  return `<button type="button" class="phrase-row" data-action="${action}" data-value="${esc(p.key)}"><span>${esc(p.ja)}${showForeign?`<small lang="${currentLang()}">${esc(p[currentLang()])}</small>`:''}</span></button>`;
}
function renderSearch(){
  const results=$('results');
  if(!results)return;
  const searching=!!query.trim();
  $('home-content').hidden=searching;
  results.hidden=!searching;
  if(searching){
    const matches=searchPhrases(phrases(),query);
    results.innerHTML=`<section class="panel stack"><h3>検索結果 ${matches.length}件</h3>
    <div class="list">${matches.length?matches.map(p=>phraseRow(p,true)).join(''):empty('該当するフレーズがありません。別の言葉でも検索できます。')}</div></section>`;
  }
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
    <div class="answers">${options.map((p,i)=>`<button type="button" data-action="answer" data-value="${i}" aria-pressed="${answer===String(i)}"><span class="answer-foreign" lang="${lang}">${esc(p[lang])}</span><small>${esc(p.ja)}</small></button>`).join('')}</div>
  </section>`;
}
const figureLabels={
  en:['Front','Back','R · L','L · R','Left sole','Right sole','Tap the areas that feel tired or tense.','Clear'],
  zh:['正面','背面','右 · 左','左 · 右','左脚底','右脚底','请点选感到疲劳或紧绷的部位。','清除'],
  ko:['앞면','뒷면','오른쪽 · 왼쪽','왼쪽 · 오른쪽','왼쪽 발바닥','오른쪽 발바닥','뻐근하거나 피로한 부위를 눌러 주세요.','선택 해제'],
};
function partLabel(key,lang){
  const [part,side]=key.split('-');
  const p=data.bodyParts.find(x=>x.id===part);
  const prefixes={en:['Left ','Right '],zh:['左侧','右侧'],ko:['왼쪽 ','오른쪽 '],ja:['左の','右の']};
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
  const lang=currentLang(),labels=figureLabels[lang];
  const q=phraseByKey('interview-1')??data.phrases.find(p=>p.key==='interview-1');
  return `${subhead('お疲れの部位')}<section class="panel stack body-panel">
    <div class="body-question"><strong lang="${lang}">${esc(labels[6])}</strong>${button('','speak',{value:q[lang],symbol:'sound',title:'質問を読み上げ'})}</div>
    <div class="body-controls">${button(partLabel('whole',lang)+' / 全身','body-whole',{pressed:bodySelection.has('whole')})}${button(labels[7],'body-clear',{disabled:!bodySelection.size})}</div>
    ${bodyGraphic(labels,bodySelection,key=>esc(partLabel(key,lang)))}
    <div id="body-result" role="status">${bodySelection.size?`<strong lang="${lang}">${esc([...bodySelection].map(key=>partLabel(key,lang)).join(' / '))}</strong><small>${esc([...bodySelection].map(key=>partLabel(key,'ja')).join('・'))}</small>`:'<small>図をタップして部位を選択</small>'}</div>
  </section>`;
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
function settingsScreen(){
  const lang=currentLang();
  return `${subhead('設定')}<section class="panel stack">
    <h3>お店とデータ</h3><div class="actions">
      ${button('お店のメニュー','go',{value:'menus'})}${button('フレーズ管理','go',{value:'phrase-settings'})}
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
  </section>`;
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
      return `<fieldset class="stack"><legend>${label}</legend>${field('メニュー名','name-'+l,m?.name[l],'text','maxlength="100" required')}
      ${textarea('説明文','description-'+l,m?.description[l],'maxlength="800"')}
      ${field('施術範囲','scope-'+l,m?.scope[l],'text','maxlength="140"')}</fieldset>`;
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
  const all=phrases();
  return `${subhead('フレーズ管理','settings')}<section class="panel stack">
    <div class="section-head"><h3>フレーズ一覧（${all.length}件）</h3>${button('追加','phrase-add',{className:'primary'})}</div>
    <div class="list">${all.map(p=>phraseRow(p,false,'phrase-edit')).join('')}</div>
    ${state.hiddenPhrases.length?`<details><summary>非表示にした初期フレーズ</summary><div class="stack">${data.phrases.filter(p=>state.hiddenPhrases.includes(p.key)).map(p=>button(p.ja+' を戻す','phrase-unhide',{value:p.key})).join('')}</div></details>`:''}
    </section>`;
}
function phraseEditor(){
  const p=phraseByKey(editId);
  const additional=p&&!categories.includes(p.category)?[[p.category,p.category]]:[];
  return `${subhead(p?'フレーズ編集':'フレーズ追加','phrase-settings')}<form data-form="phrase" class="panel stack">
    ${field('日本語','ja',p?.ja,'text','required maxlength="200"')}
    ${select('分類','category',[...categories.map((c,i)=>[c,categoryLabels[i]]),...additional],p?.category??categories[0])}
    ${languages.map(l=>`<fieldset class="stack"><legend>${languageLabels[l]}</legend>
      ${textarea('翻訳',l,p?.[l],'maxlength="400"')}${field(l==='zh'?'ピンイン':'読み方','reading-'+l,p?reading(p,l):'','text','maxlength="400"')}
    </fieldset>`).join('')}
    <button class="primary">フレーズを保存</button>
    ${p?button('削除する','phrase-delete',{value:p.key,className:'quiet'}):''}
  </form>`;
}
function backupScreen(){
  return `${subhead('バックアップ・復元','settings')}<section class="panel stack">
  <h3>JSONバックアップ</h3><p>フレーズポケット・お気に入り・フレーズ・学習とクイズの記録・メニュー・音声などをまとめて保存します。</p>
  ${button('JSONをダウンロード','export',{className:'primary'})}</section>
  <section class="panel stack"><h3>バックアップを復元</h3>
  <p>選んだファイルの内容で、この端末の保存データを置き換えます。本人限定テスト版から移すときは、テスト版のこの画面で保存したJSONを選んでください。</p>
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
  const pageMap={
    home,category:categoryScreen,guest:()=>makeGuestScreen(state,reception,guest,lang),pressure:()=>answerScreen('pressure'),pain:()=>answerScreen('pain'),body:bodyScreen,
    posture:()=>subhead('姿勢の指示')+`<section class="panel list wide">${data.posturePhrases.map(ja=>{
      const original=data.phrases.find(p=>p.ja===ja);
      return phraseRow(phraseByKey(original.key)??original,true,'posture-speak');
    }).join('')}</section>`,
    pocket:()=>pocketEditor(pocketRows(),lang),'pocket-add':()=>pocketPicker(pocketQuery,availablePocketPhrases(),state.pocket),
    gestures:()=>gestureScreen(lang),...study.views,quiz:quizScreen,favorites:()=>subhead('お気に入り')+phraseList(state.favorites.map(phraseByKey).filter(Boolean)),
    settings:settingsScreen,menus:menuSettings,'menu-edit':renderMenuEditor,backup:backupScreen,'phrase-settings':phraseSettings,'phrase-edit':phraseEditor,
  };
  document.body.classList.toggle('body-route',page==='body');
  document.body.classList.toggle('guest-route',page==='guest');
  document.body.classList.toggle('gesture-route',page==='gestures');
  $('header').innerHTML=`<div class="brand"><img src="./salon-gogaku-192.png" alt=""><div><h1>サロン語学</h1><p>B面</p>${page==='home'?'<p class="brand-tagline">接客にも、毎日の学習にも。</p>':''}</div></div>
    ${button('','go',{value:'settings',symbol:'gear',title:'設定',className:'gear'})}`;
  const isStudy=study.hasStudyPage(page);
  const languages=['guest','menu-edit','phrase-edit'].includes(page)?'':languagePicker();
  const markup=(isStudy?'':languages)+pageMap[page]();
  renderAdPage(main,markup,page,adPlacement[page],ad(),isStudy?languages:'');
  main.classList.toggle('study-main',isStudy);
  if(optionsOpen&&main.querySelector('.reception-options'))main.querySelector('.reception-options').open=true;
  const activeTab=isStudy?'learn':workPages.has(page)?'':tabs.some(([id])=>id===page)?page:'home';
  $('nav').innerHTML=tabs.map(([id,label,symbol])=>button(label,'go',{value:id,symbol,pressed:activeTab===id})).join('');
  if(page==='home')renderSearch();
  if(preserve){
    if(active?.dataset.action){
      const candidates=[...document.querySelectorAll('[data-action]')].filter(e=>e.dataset.action===active.dataset.action);
      (candidates.find(e=>e.dataset.value===active.dataset.value&&!e.disabled)??candidates.find(e=>active.getAttribute('aria-label')&&e.getAttribute('aria-label')===active.getAttribute('aria-label')&&!e.disabled))?.focus({preventScroll:true});
    }
    if(active?.dataset.zone){
      [...main.querySelectorAll('[data-zone]')].find(e=>e.dataset.zone===active.dataset.zone&&e.closest('.body-front')?.textContent===active.closest('.body-front')?.textContent)?.focus({preventScroll:true});
    }
    window.scrollTo(0,scrollY);
  }
  if(page==='settings')syncVoices(lang);
}
function go(next,push=true){
  if(next!==page){if(study.hasStudyPage(page))study.stop();answer='';synth?.cancel();}
  if(next==='body'&&next!==page)bodySelection.clear();
  if(next==='quiz'&&quiz&&quiz.lang!==currentLang())quiz=null;
  if(next==='pocket-add'&&next!==page)pocketQuery='';
  page=next;
  draw(false);
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
  if(push){
    const name=next==='category'?'section-'+category:next;
    const hash=name==='home'?'':name;
    if(location.hash.slice(1)!==hash)history.pushState({page:next,category,editId,gestureFrom},'',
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
    const safeRoutes=['home','pressure','pain','body','posture','quiz','favorites','pocket','pocket-add','gestures',...studyPages,...workPages];
    editId=history.state?.editId??'';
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
  synth?.cancel();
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
const actions={
  go,
  category(value){category=Number(value);go('category');},
  language(value){
    if(value===currentLang())return;
    if(study.hasStudyPage(page))study.stop();
    synth?.cancel();
    if(commit(s=>{s.language=value;})){
      if(study.hasStudyPage(page))study.languageChanged(page);
      if(quiz?.done)quiz=null;
      draw();
    }
  },
  phrase(key){const p=phraseByKey(key);if(p)showCustomer(p,{phrase:p});},
  'posture-speak'(key){
    const p=phraseByKey(key)??data.phrases.find(p=>p.key===key);
    if(p){showCustomer(p,{phrase:p});speak(p[currentLang()]);}
  },
  speak,
  'close-dialog'(){dialog.close();synth?.cancel();},
  'expand-dialog'(){dialog.dataset.presentation='open';drawCustomer();},
  favorite:toggleFavorite,
  'pocket-toggle':key=>setPocket(key,!inPocket(key)),
  'pocket-add':key=>setPocket(key,true),
  'pocket-remove':key=>setPocket(key,false),
  'pocket-up':key=>movePocket(key,-1),
  'pocket-down':key=>movePocket(key,1),
  'pocket-play'(key){
    const phrase=phraseByKey(key);
    if(phrase?.[currentLang()]){
      showCustomer(phrase,{expanded:true,phrase});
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
  'body-whole'(){changeZone('whole');},
  'body-clear'(){bodySelection.clear();draw();},
  'quiz-start'(){
    if(quizMode==='listen'&&(!synth||(!voiceOptions(currentLang()).length&&synth.getVoices().length))){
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
  'phrase-add'(){editId='';go('phrase-edit');},
  'phrase-edit'(id){editId=id;go('phrase-edit');},
  'phrase-delete'(key){
    const p=phraseByKey(key);
    if(!p||!confirm(`「${p.ja}」をフレーズ一覧から削除しますか？`))return;
    if(commit(s=>{
      if(key.startsWith('u'))s.customPhrases=s.customPhrases.filter(p=>`u${p.id}`!==key);
      else if(!s.hiddenPhrases.includes(key))s.hiddenPhrases.push(key);
      s.favorites=s.favorites.filter(k=>k!==key);
      s.pocket=s.pocket.filter(k=>k!==key);
      s.progress=s.progress.filter(p=>p.phraseKey!==key);
    })){quiz=null;go('phrase-settings');}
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
  if(Object.values(name).some(value=>!value)){toast('4言語のメニュー名を入力してください。');return;}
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
  const f=new FormData(form),p=phraseByKey(editId);
  const phrase={ja:String(f.get('ja')).trim(),category:String(f.get('category'))};
  if(!phrase.ja){toast('日本語のフレーズを入力してください。');return;}
  for(const l of languages){
    const text=String(f.get(l)).trim(),guide=String(f.get('reading-'+l)).trim();
    if(p&&text&&text!==p[l]&&guide===reading(p,l)){
      toast(`${languageLabels[l]}の翻訳と一緒に読み方も更新してください。`);
      return;
    }
    phrase[l]=text;
    phrase[l+'Reading']=text?guide:'';
  }
  if(commit(s=>{
    if(!p)s.customPhrases.push({...phrase,id:s.nextPhraseId++});
    else if(p.key.startsWith('u'))s.customPhrases=s.customPhrases.map(x=>x.id===p.id?{...phrase,id:p.id}:x);
    else s.phraseOverrides=[...s.phraseOverrides.filter(x=>x.key!==p.key),{...phrase,key:p.key}];
  })){quiz=null;go('phrase-settings');toast('フレーズを保存しました。');}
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
  if(commit(s=>Object.assign(s,restored))){
    quiz=null;reception.course={};reception.showPrices=null;reception.priceKind='auto';
    draw();toast('バックアップを復元しました。');
  }
}
document.addEventListener('click',e=>{
  const zone=e.target.closest('[data-zone]');
  if(zone){changeZone(zone.dataset.zone);return;}
  const target=e.target.closest('button[data-action]');
  if(target&&!target.disabled)(actions[target.dataset.action]??study.actions[target.dataset.action])?.(target.dataset.value);
});
document.addEventListener('keydown',e=>{
  if(e.target.dataset?.zone&&[' ','Enter'].includes(e.key)){
    e.preventDefault();changeZone(e.target.dataset.zone);
  }
});
document.addEventListener('submit',e=>{
  const form=e.target,type=form.dataset.form;
  if(!type)return;
  e.preventDefault();
  if(study.submit(form))return;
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
  if(e.target.id==='search'){query=e.target.value;renderSearch();}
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
dialog.addEventListener('close',()=>{synth?.cancel();customerContent=null;});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(page==='settings')draw();});
window.addEventListener('popstate',()=>{if(dialog.open)dialog.close();openRoute();});
synth?.addEventListener('voiceschanged',()=>{syncVoices();study.voicesChanged();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)study.blurred();});
window.addEventListener('pagehide',()=>study.blurred());
openRoute();
if(startupError)toast(startupError);
