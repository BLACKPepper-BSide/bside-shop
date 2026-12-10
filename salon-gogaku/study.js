import {button,checkbox,empty,esc,field,icon,select,subhead} from './ui.js';
import {reading,shuffle} from './model.js?v=15-hi-qa';
import {defaultListen,phraseDeck,scenes,setPhraseLearned,setNumberLearned,lastNumberMistakes,remember} from './study-data.js?v=15-hi-qa';
import {limits,numberGroups,numberLabel,numberLesson,numberNote,numberQuestions,parseNumberInput,resolveNumber} from './numbers.js?v=15-hi-qa';
import {createListenPlayer,slowSpeechRate} from './study-speech.js?v=15-hi-qa';

export const studyPages=['learn','study-scenes','study-card','study-review','study-listen','study-numbers','study-number-quiz'];
import {languageLabels as names} from './languages.js?v=15-hi-qa';
const cards=[
  ['マイフレーズの学習','登録した言葉を覚える','book','study-begin','mine'],
  ['マイフレーズの復習','未学習・苦手を復習','resume','study-begin','mine-review'],
  ['フレーズクイズ','意味と読み上げを確認','quiz','go','quiz'],
  ['まずはこれだけ','よく使う20フレーズ','star','study-begin','first'],
  ['場面別に覚える','受付からお見送りまで','book','go','study-scenes'],
  ['聞いて覚える','日本語と外国語を連続再生','sound','study-listen-open',''],
  ['苦手を復習','間違い・未学習から','quiz','go','study-review'],
  ['数字・時間・料金','読み方と聞き取り','numbers','study-numbers-open',''],
  ['前回の続きから','最後の学習位置へ','resume','study-resume',''],
];
const groupLabel=id=>({first:'まずはこれだけ',all:'すべてのフレーズ',review:'苦手を復習',mine:'マイフレーズの学習','mine-review':'マイフレーズの復習'}[id]??scenes.find(s=>s.id===id)?.label??'学習カード');
const groups=[['first','まずはこれだけ'],['all','すべてのフレーズ'],...scenes.map(s=>[s.id,s.label])];
const contextChoices=[['number','基本の数字'],['minutes','施術時間'],['time','予約時刻'],['price','料金'],['people','人数']];
const modeChoices=[['choose','音声を聞いて選ぶ'],['input','音声を聞いて入力する'],['read','数字を見て外国語を選ぶ']];
const timestamp=date=>date?new Intl.DateTimeFormat('ja-JP',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Tokyo'}).format(new Date(date)):'—';
const allRows=numberGroups.flatMap(([, ,rows])=>rows);
const hasStudyPage=page=>studyPages.includes(page);

export function createStudy({state,lang,phrases,commit,go,draw,toast,speech,page,root}){
  let card=null;
  let revealed=false;
  let sheet='number', freeKind='number', freeValue='', freeResult=null, freeError='';
  let qMode='choose',qContext='number',qSlow=false,q=null,qPending=false,qError='';
  let activeSpeech=0;
  let listenStatus={status:'stopped',position:0,repetition:1,total:0,phrase:null},listenSnapshot=null;
  let listenError='';
  const deck=group=>phraseDeck(phrases(),state(),lang(),group);
  const change=edit=>commit(edit);
  const current=()=>state().study;
  const progress=()=>new Map(state().progress.filter(p=>p.lang===lang()).map(p=>[p.phraseKey,p.status]));
  const numericProgress=()=>new Map(current().numbers.filter(p=>p.lang===lang()).map(p=>[p.id,p.status]));
  const records=()=>current().attempts.filter(p=>p.lang===lang());
  const currentCard=()=>card&&phrases().find(p=>p.key===card.ids[card.index]&&p[lang()]);
  const counts=(items,states)=>items.filter(p=>states.get(p.key??p.id)==='learned').length;
  const atCard=()=>rememberPosition('card',card.group,currentCard()?.key,card.direction);
  const rememberPosition=(mode,group,id,direction='ja')=>id&&change(s=>remember(s,lang(),mode,group,id,direction));
  const listenConfig=()=>({...defaultListen,...current().listen[lang()]});
  function makeCard(group,id,direction='ja'){
    const ids=deck(group).map(p=>p.key);
    card={group,ids,index:Math.max(0,ids.indexOf(id)),direction};
    revealed=false;
  }
  function openCard(group,id,direction){
    makeCard(group,id,direction);
    atCard();
    go('study-card');
  }
  function last(){
    if(current().last[lang()])return current().last[lang()];
    const recent=state().learningHistory.filter(row=>row.lang===lang()).at(-1);
    return recent?{mode:'card',group:'all',id:recent.phraseKey,direction:'ja',at:recent.updatedAt}:null;
  }
  function resume(){
    const item=last();
    if(!item)return;
    if(item.mode==='listen'){openListen(item.group,item.id);return;}
    if(item.mode==='numbers'){openNumbers(item.group,item.id);return;}
    if(item.mode==='number-quiz'){resumeQuiz(item);return;}
    openCard(item.group,item.id,item.direction);
  }
  function moveCard(offset){
    const next=card.index+offset;
    if(next<0||next>=card.ids.length)return;
    speech.cancel();
    card.index=next;
    revealed=false;
    atCard();
    draw();
  }
  const listenPlayer=createListenPlayer({
    speech,hidden:()=>document.hidden,
    change(next){
      listenStatus=next;
      if(page()!=='study-listen')return;
      const phrase=next.phrase;
      const saved=current().last[lang()];
      if(next.status==='playing'&&phrase&&(saved?.mode!=='listen'||saved.id!==phrase.key||saved.group!==listenSnapshot?.group))
        rememberPosition('listen',listenSnapshot?.group??listenConfig().group,phrase.key);
      if(next.status==='error')listenError='読み上げを開始または継続できません。端末の音声言語と音量を確認してください。';
      drawListenStatus();
    },
  });
  function loadListen(group,id){
    const config={...listenConfig(),group};
    const entries=deck(group);
    const sorted=config.random?shuffle(entries):entries;
    listenError='';
    listenSnapshot={lang:lang(),group};
    listenPlayer.load(sorted,lang(),config,Math.max(0,sorted.findIndex(p=>p.key===id)));
  }
  function openListen(group=listenConfig().group,id){
    loadListen(group,id);
    go('study-listen');
  }
  function openNumbers(group='number',id){
    sheet=numberGroups.some(([key])=>key===group)?group:'number';
    freeResult=null;freeError='';
    go('study-numbers');
    if(id)requestAnimationFrame(()=>[...root.querySelectorAll('[data-number-row]')].find(el=>el.dataset.numberRow===id)?.scrollIntoView({block:'center'}));
  }
  function drawListenStatus(){
    const el=root.querySelector('#listen-status');
    if(el)el.innerHTML=listenControls();
  }
  function unsupported(language=lang()){
    return !speech.supports(language)||state().audio.volume===0;
  }
  function playListen(){
    if(!listenSnapshot||listenSnapshot.lang!==lang())loadListen(listenConfig().group);
    if(unsupported()||(listenConfig().japanese&&unsupported('ja'))){
      listenError='利用できる音声がありません。音声を追加するか、日本語読み上げをOFFにしてください。';
      drawListenStatus();
      return;
    }
    listenError='';
    void listenPlayer.play();
  }
  function stop(){
    ++activeSpeech;
    qPending=false;
    if(page()==='study-listen')listenPlayer.leave();
    speech.cancel();
  }
  function languageChanged(after){
    if(after==='study-card'&&card)makeCard(card.group,undefined,card.direction);
    if(after==='study-listen')loadListen(listenConfig().group);
    if(after==='study-number-quiz'){q=null;qError='';qSlow=false;}
    if(after==='study-numbers'){freeResult=null;freeError='';}
  }
  function audioButtons(text,rate=1){
    const off=unsupported();
    return button('通常速度','study-say',{value:JSON.stringify([text,rate]),symbol:'sound',disabled:off})
      +button('ゆっくり','study-say',{value:JSON.stringify([text,slowSpeechRate(rate)]),symbol:'sound',disabled:off});
  }
  async function say(text,rate){
    if(unsupported()){toast('この言語の音声を利用できません。端末の読み上げ設定をご確認ください。');return;}
    const operation=++activeSpeech;
    const result=await speech.speak(text,lang(),rate);
    if(result==='unavailable'&&operation===activeSpeech)toast('読み上げできませんでした。端末の音声と音量を確認してください。');
  }
  function progressView(title,count,total){
    return `<div class="study-meter"><div class="section-head"><strong>${title}</strong><span>${count} / ${total}</span></div>
      <progress value="${count}" max="${total||1}" aria-label="${title}"></progress></div>`;
  }
  function home(){
    const mine=deck('mine'),known=deck('all').filter(p=>!Number.isSafeInteger(p.id));
    const knownCount=counts(known,progress()),mineCount=counts(mine,progress());
    const numCount=counts(allRows,numericProgress());
    const completion=known.length?Math.round(100*knownCount/known.length):0;
    return subhead('学習')+`<section class="panel stack study-overview">
      <div class="section-head"><h3>${names[lang()]}の学習達成率</h3><strong class="study-percent">${completion}%</strong></div>
      ${progressView('覚えた内蔵フレーズ',knownCount,known.length)}
      ${progressView('覚えたマイフレーズ',mineCount,mine.length)}
      ${progressView('覚えた数字・表現',numCount,allRows.length)}
    </section>
    <div class="study-home-grid">${cards.map(([label,description,symbol,action,value])=>`<button type="button" class="study-tile" data-action="${action}" data-value="${value}" ${action==='study-resume'&&!last()?'disabled':''}>
      ${icon(symbol)}<span><strong>${label}</strong><small>${description}</small></span></button>`).join('')}</div>`;
  }
  function sceneScreen(){
    const stages=progress();
    return subhead('場面別に覚える','learn')+`<section class="panel study-list">${scenes.map(scene=>{
      const entries=deck(scene.id),known=counts(entries,stages);
      return `<div class="study-scene">${button(scene.label,'study-begin',{value:scene.id,disabled:!entries.length})}
      ${progressView('覚えたフレーズ',known,entries.length)}</div>`;
    }).join('')}</section>`;
  }
  function cardScreen(){
    if(!card)makeCard('first');
    const p=currentCard();
    const title=subhead(groupLabel(card.group),card.group==='review'?'study-review':card.group.startsWith('scene-')||card.group==='posture'?'study-scenes':'learn');
    if(!p)return title+empty('この条件に合うフレーズはありません。');
    const reverse=card.direction==='foreign';
    const currentStatus=progress().get(p.key);
    const known=state().favorites.includes(p.key);
    return title+`<section class="panel stack study-card">
      <div class="section-head"><strong>${card.index+1} / ${card.ids.length}</strong>
        ${button(reverse?'外国語 → 日本語':'日本語 → 外国語','study-direction',{className:'quiet'})}</div>
      <h3 lang="${reverse?lang():'ja'}" class="study-prompt">${esc(reverse?p[lang()]:p.ja)}</h3>
      ${revealed?`<div class="study-answer">
        <p class="translation" lang="${reverse?'ja':lang()}">${esc(reverse?p.ja:p[lang()])}</p>
        ${reading(p,lang())?`<small>${esc(reading(p,lang()))}</small>`:''}</div>
        <div class="actions">${audioButtons(p[lang()])}</div>
        <div class="actions">${button('覚えた！','study-mark',{value:'learned',pressed:currentStatus==='learned'})}
        ${button('まだ覚えていない','study-mark',{value:'review',pressed:currentStatus==='review'})}
        ${button(known?'お気に入り済み':'お気に入り','favorite',{value:p.key,symbol:'star',pressed:known})}</div>`:
        button('答えを見る','study-reveal',{className:'primary'})}
      <div class="study-card-nav">${button('前へ','study-move',{value:-1,disabled:card.index===0})}
      ${button('次へ','study-move',{value:1,disabled:card.index===card.ids.length-1})}</div>
    </section>`;
  }
  function review(){
    const mistakes=lastNumberMistakes(state(),lang());
    const numbers=numericProgress();
    const unfinished=allRows.filter(p=>numbers.get(p.id)!=='learned');
    const unstudied=allRows.length-numbers.size;
    const pStatuses=progress();
    const unstudiedPhrases=deck('all').filter(p=>!pStatuses.has(p.key)).length;
    const numberStats=records(),phraseAttempts=state().quizAttempts.filter(p=>p.lang===lang());
    const history=state().learningHistory.filter(p=>p.lang===lang());
    const rate=rows=>rows.length?Math.round(100*rows.filter(p=>p.correct).length/rows.length)+'%':'—';
    return subhead('苦手を復習','learn')+`<section class="panel stack">
      <h3>フレーズ</h3><p>間違えた問題、まだ覚えていないカード、未学習の順で出します。</p>
      ${button('フレーズを復習する','study-begin',{value:'review',className:'primary',disabled:!deck('review').length})}
      <small>未学習 ${unstudiedPhrases}件 · 学習記録 ${history.length}回 · クイズ正解率 ${rate(phraseAttempts)}（${phraseAttempts.length}問）</small>
      <details><summary>最近の学習履歴</summary>${history.length?`<ul class="history">${history.slice(-10).reverse().map(p=>`<li>${esc(phrases().find(x=>x.key===p.phraseKey)?.ja??'フレーズ')} · ${p.status==='learned'?'覚えた':p.status==='review'?'復習':'未登録'} <small>${timestamp(p.updatedAt)}</small></li>`).join('')}</ul>`:empty('学習記録はまだありません。')}</details>
    </section><section class="panel stack">
      <h3>数字・時間・料金</h3>
      <p>未学習 ${unstudied}件 · 復習対象 ${unfinished.length}件 · 最近の間違い ${mistakes.length}件</p>
      <small>学習記録 ${current().numbersReviewed[lang()]??0}回 · クイズ正解率 ${rate(numberStats)}（${numberStats.length}問）</small>
      <div class="actions">${button('間違えた数字を解き直す','study-quiz-review',{disabled:!mistakes.length})}
      ${button('数字の未学習・苦手を見る','study-number-review',{disabled:!unfinished.length})}</div>
      <small>最終学習日時 ${timestamp(last()?.at)}</small>
    </section>`;
  }
  function listenControls(){
    const {status,position,phrase,total,repetition}=listenStatus;
    const config=listenConfig(),off=unsupported()||(config.japanese&&unsupported('ja'));
    const labels={stopped:'停止中',paused:'一時停止中',playing:'再生中',complete:'再生完了',error:'再生できません'};
    return `<p aria-live="polite"><strong>${labels[status]} · ${total?position+1:0} / ${total}</strong> <small>${repetition} / ${config.repeats} 周</small></p>
      ${phrase?`<p>${esc(phrase.ja)}</p><p class="translation" lang="${lang()}">${esc(phrase[lang()])}</p>`:empty('このカテゴリーにフレーズがありません。')}
      ${off||listenError?`<small role="status">${esc(listenError||'読み上げに利用できる音声がありません。端末の音声設定を確認してください。')}</small>`:''}
      <div class="actions">${button('再生','study-listen-play',{className:'primary',disabled:off||!total||status==='playing'})}
        ${button('一時停止','study-listen-pause',{disabled:status!=='playing'})}${button('停止','study-listen-stop',{disabled:status==='stopped'})}</div>
      <div class="study-card-nav">${button('前へ','study-listen-move',{value:-1,disabled:position<=0})}
        ${button('次へ','study-listen-move',{value:1,disabled:position>=total-1})}</div>`;
  }
  function listen(){
    if(listenSnapshot?.lang!==lang())loadListen(listenConfig().group);
    const c=listenConfig();
    return subhead('聞いて覚える','learn')+`<section class="panel stack" id="listen-status">${listenControls()}</section>
      <section class="panel stack">
        <h3>再生設定</h3>
        ${select('学習カテゴリー','group',groups,c.group,'data-listen')}
        ${checkbox('日本語を読み上げる（約2秒後に外国語）','listen-japanese',c.japanese)}
        ${select('外国語の通常速度','normal',[[.75,'0.75倍'],[1,'1.0倍'],[1.15,'1.15倍']],c.normal,'data-listen')}
        ${select('ゆっくり再生','slow',[[0,'OFF'],[.5,'0.50倍'],[.55,'0.55倍'],[.7,'0.70倍']],c.slow,'data-listen')}
        ${select('フレーズ間の待ち時間','wait',[[0,'なし'],[1,'1秒'],[2,'2秒'],[3,'3秒'],[5,'5秒']],c.wait,'data-listen')}
        ${select('繰り返し回数','repeats',[[1,'1周'],[2,'2周'],[3,'3周'],[5,'5周']],c.repeats,'data-listen')}
        ${select('再生順','random',[[false,'順番'],[true,'ランダム']],c.random,'data-listen')}
        <small>アプリを離れると一時停止します。画面消灯・バックグラウンド再生には対応していません。</small>
      </section>`;
  }
  function numberRow(row,track=true){
    const l=lang(),result=resolveNumber(row,l),status=numericProgress().get(row.id);
    return `<article class="panel stack study-number" data-number-row="${esc(row.id)}">
      <div class="section-head"><h3 class="study-number-label">${esc(row.label)}</h3>${track&&status==='learned'?'<small>覚えた</small>':''}</div>
      <div><p class="translation" lang="${l}">${esc(result.text)}</p><small>${esc(result.reading)}</small></div>
      <div class="actions">${audioButtons(result.text)}</div>
      ${result.alt?`<details><summary>${row.kind==='time'?'24時間式の読み方':'別の言い方'}</summary>
        <p lang="${l}">${esc(result.alt.text)}</p><small>${esc(result.alt.reading)}</small>
        <div class="actions">${audioButtons(result.alt.text)}</div></details>`:''}
      ${track?`<div class="actions">${button('覚えた！','study-number-mark',{value:'learned|'+row.id,pressed:status==='learned'})}
      ${button('まだ覚えていない','study-number-mark',{value:'review|'+row.id,pressed:status==='review'})}</div>`:''}
    </article>`;
  }
  function numberScreen(){
    const stats=numericProgress(),found=numberGroups.find(([key])=>key===sheet);
    const rows=sheet==='review'?allRows.filter(r=>stats.get(r.id)!=='learned').sort((a,b)=>Number(stats.get(b.id)==='review')-Number(stats.get(a.id)==='review')):found?.[2]??[];
    return subhead('数字・時間・料金','learn')+`<section class="panel stack">
      ${progressView('覚えた数字・表現',counts(allRows,stats),allRows.length)}
      <div class="study-number-tabs">${numberGroups.map(([key,label])=>button(label,'study-number-tab',{value:key,pressed:key===sheet})).join('')}</div>
      <div class="actions">${button('数字の聞き取りクイズ','study-number-quiz',{symbol:'quiz',className:'primary'})}</div>
      ${unsupported()?'<small>この言語の読み上げ音声を利用できません。文字の学習は続けられます。</small>':''}
      <small>${lang()==='en'?'カタカナ':lang()==='zh'?'ピンイン':'ローマ字'}は読み方の目安です。発音は音声を優先してください。</small>
    </section>
    <details class="panel study-lookup" ${freeResult||freeError?'open':''}><summary>数字を入力して読み方を調べる</summary>
      <form class="stack" data-form="study-number">
        ${select('入力カテゴリー','number-kind',Object.entries(limits).map(([k,v])=>[k,v[0]]),freeKind)}
        ${field('数字','number-entry',freeValue,'text','inputmode="numeric" autocomplete="off" aria-describedby="study-number-range"')}
        <small id="study-number-range">${limits[freeKind][1]}${freeKind==='date'?'。12月4日は 1204。':freeKind==='time'?'。15:00は 1500。':''}</small>
        ${freeError?`<p role="alert" class="study-error">${esc(freeError)}</p>`:''}
        <button class="primary">読み方を表示</button>
      </form>
      ${freeResult?numberRow(freeResult,false):''}
    </details>
    ${numberNote(sheet,lang())?`<p class="panel study-note">${numberNote(sheet,lang())}</p>`:''}
    ${sheet==='review'?'<h3 class="study-section-label">まだ覚えていない数字・表現</h3>':''}
    ${rows.map(row=>numberRow(row)).join('')||empty('復習する項目はありません。')}`;
  }
  const practiceChoices=()=>numberQuestions(lang(),qContext);
  const allQuestions=()=>contextChoices.flatMap(([kind])=>numberQuestions(lang(),kind));
  function saveQuiz(s){
    remember(s,lang(),'number-quiz',qContext,q.questions[q.index].id);
    s.study.last[lang()].quiz={ids:q.questions.map(row=>row.id),index:q.index,mode:q.mode,correct:q.correct,answer:q.answer,done:q.done};
  }
  function resumeQuiz(item){
    qContext=contextChoices.some(([key])=>key===item.group)?item.group:'number';
    qError='';
    q=null;
    const saved=item.quiz;
    if(saved){
      const pool=new Map(allQuestions().map(row=>[row.id,row]));
      const questions=saved.ids.map(id=>pool.get(id));
      if(questions.every(Boolean)){
        qMode=saved.mode;
        q={questions,index:saved.index,correct:saved.correct,mode:saved.mode,done:saved.done,answer:saved.answer,
          heard:saved.mode==='read'||saved.answer!==null,invalid:'',pendingValue:''};
      }
    }
    go('study-number-quiz');
  }
  function buildQuestions(reviewOnly){
    const missed=new Set(lastNumberMistakes(state(),lang()));
    const pool=reviewOnly?allQuestions().filter(row=>missed.has(row.id)):practiceChoices();
    return shuffle(pool).sort((a,b)=>Number(missed.has(b.id))-Number(missed.has(a.id))).slice(0,8).map(row=>({...row,options:shuffle(row.options)}));
  }
  async function playQuestion(){
    if(!q||q.done||qPending)return;
    if(unsupported()){q=null;qError='この言語の読み上げが利用できないため、聞き取りクイズを開始できません。';draw();return;}
    const question=q.questions[q.index],before=q;
    const id=++activeSpeech;
    qPending=true;
    draw();
    const result=await speech.speak(numberLesson(question.kind,question.value,lang()).text,lang(),qSlow ? slowSpeechRate(1) : 1);
    if(id!==activeSpeech||q!==before)return;
    qPending=false;
    if(result==='end')q.heard=true;
    else if(result==='unavailable'){q=null;qError='読み上げできませんでした。音声設定を確認するか、「数字を見て外国語を選ぶ」を利用してください。';}
    draw();
  }
  function startQuiz(reviewOnly=false){
    if(qMode!=='read'&&unsupported()){
      qError='この言語の読み上げが利用できないため、聞き取りクイズを開始できません。';draw();return;
    }
    const questions=buildQuestions(reviewOnly);
    if(!questions.length){toast('復習する問題はありません。');return;}
    qError='';
    q={questions,index:0,correct:0,mode:qMode,done:false,answer:null,heard:qMode==='read',invalid:'',pendingValue:''};
    change(saveQuiz);
    if(q.mode!=='read')void playQuestion();
    else draw();
  }
  function submitAnswer(raw,input=false){
    if(!q||q.done||q.answer!==null||!q.heard)return;
    const question=q.questions[q.index];
    const answer=input?parseNumberInput(raw,question.kind):question.options[Number(raw)];
    if(answer===null||answer===undefined){
      q.invalid='数字の形式と範囲を確認してください。';
      q.pendingValue=raw;
      draw();
      return;
    }
    const correct=answer===question.value;
    q.answer=answer;
    q.correct+=Number(correct);
    if(!change(s=>{
      s.study.attempts.push({lang:lang(),id:question.id,correct,mode:q.mode,at:new Date().toISOString()});
      saveQuiz(s);
    })){
      q.answer=null;q.correct-=Number(correct);
      return;
    }
    q.invalid='';
    draw();
  }
  function nextQuestion(){
    if(q.answer===null)return;
    speech.cancel();
    if(q.index===q.questions.length-1){q.done=true;change(saveQuiz);draw();return;}
    q.index++;q.answer=null;q.heard=q.mode==='read';q.invalid='';q.pendingValue='';
    change(saveQuiz);
    draw();
  }
  function numberQuiz(){
    const prefix=subhead('数字の聞き取りクイズ','study-numbers');
    if(!q){
      const off=qMode!=='read'&&unsupported();
      return prefix+`<section class="panel stack">
        ${select('出題方式','study-quiz-mode',modeChoices,qMode)}
        ${select('出題カテゴリー','study-quiz-context',contextChoices,qContext)}
        ${qError||off?`<p role="status" class="study-error">${esc(qError||'この言語の音声が利用できないため、聞き取りクイズを開始できません。')}</p>`:''}
        ${button('クイズを始める','study-quiz-start',{className:'primary',disabled:off})}
      </section>`;
    }
    if(q.done)return prefix+`<section class="panel stack"><h3>${q.questions.length}問中 ${q.correct}問正解</h3>
      ${button('出題設定へ戻る','study-quiz-reset')}${button('間違えた数字を解き直す','study-quiz-review',{disabled:!lastNumberMistakes(state(),lang()).length})}</section>`;
    const item=q.questions[q.index],answered=q.answer!==null, l=lang();
    const inputMode=q.mode==='input',read=q.mode==='read',canAnswer=!answered&&q.heard&&!qPending;
    const result=numberLesson(item.kind,item.value,l);
    return prefix+`<section class="panel stack study-card">
      <h3>${q.index+1} / ${q.questions.length} 問 · ${limits[item.kind][0]}</h3>
      ${read?`<p class="study-number-label">${numberLabel(item.kind,item.value)}</p>`:`<div class="actions">
        ${button(qPending?'再生中…':'問題を聞く','study-quiz-speak',{symbol:'sound',className:'primary',disabled:qPending})}
        ${button(qSlow?'速度：ゆっくり':'速度：通常','study-quiz-speed',{pressed:qSlow,disabled:qPending})}</div>
        ${!q.heard?'<small>音声を聞くと回答できます。</small>':''}`}
      ${inputMode?`<form data-form="study-number-answer" class="stack">
        ${field('答えを数字で入力','number-answer',answered?String(q.answer):q.pendingValue,'text',`inputmode="numeric" autocomplete="off" ${canAnswer?'':'disabled'}`)}
        ${q.invalid?`<p role="alert" class="study-error">${q.invalid}</p>`:''}
        <button ${canAnswer?'':'disabled'}>答える</button>
      </form>`:`<div class="answers">${item.options.map((value,i)=>button(read?numberLesson(item.kind,value,l).text:numberLabel(item.kind,value),'study-quiz-answer',{value:i,disabled:!canAnswer,pressed:q.answer===value})).join('')}</div>`}
      ${answered?`<div class="study-answer" role="status"><strong>${q.answer===item.value?'正解！':'正解は '+numberLabel(item.kind,item.value)}</strong><p lang="${l}">${esc(result.text)}</p><small>${esc(result.reading)}</small></div>
      ${button(q.index===q.questions.length-1?'結果を見る':'次の問題','study-quiz-next',{className:'primary'})}`:''}
      <div>${button('出題設定へ戻る','study-quiz-reset',{className:'quiet'})}</div>
    </section>`;
  }
  const views={learn:home,'study-scenes':sceneScreen,'study-card':cardScreen,'study-review':review,'study-listen':listen,'study-numbers':numberScreen,'study-number-quiz':numberQuiz};
  const actions={
    'study-begin':openCard,
    'study-resume':resume,
    'study-reveal'(){revealed=true;draw();},
    'study-direction'(){card.direction=card.direction==='ja'?'foreign':'ja';revealed=false;speech.cancel();atCard();draw();},
    'study-move':by=>moveCard(Number(by)),
    'study-mark'(status){
      const p=currentCard();
      if(p&&revealed&&change(s=>{setPhraseLearned(s,lang(),p.key,status);remember(s,lang(),'card',card.group,p.key,card.direction);}))draw();
    },
    'study-say'(value){const [text,rate]=JSON.parse(value);void say(text,rate);},
    'study-listen-open':()=>openListen(),
    'study-listen-play':playListen,
    'study-listen-pause':listenPlayer.pause,
    'study-listen-stop':listenPlayer.stop,
    'study-listen-move':by=>listenPlayer.move(Number(by)),
    'study-numbers-open':()=>openNumbers(),
    'study-number-review':()=>{sheet='review';go('study-numbers');},
    'study-number-tab'(key){sheet=key;draw();},
    'study-number-mark'(value){
      const [status,id]=value.split('|');
      if(change(s=>{setNumberLearned(s,lang(),id,status);remember(s,lang(),'numbers',sheet,id);}))draw();
    },
    'study-number-quiz'(){stop();q=null;qError='';go('study-number-quiz');},
    'study-quiz-start':()=>startQuiz(),
    'study-quiz-review'(){
      stop();q=null;qError='';
      go('study-number-quiz');
      startQuiz(true);
    },
    'study-quiz-answer':value=>submitAnswer(value),
    'study-quiz-speak':()=>{void playQuestion();},
    'study-quiz-speed'(){qSlow=!qSlow;draw();},
    'study-quiz-next':nextQuestion,
    'study-quiz-reset'(){stop();q=null;qError='';draw();},
  };
  function changeSetting(input){
    const name=input.name;
    if(name==='number-kind'){freeKind=input.value;freeResult=null;freeError='';draw();root.querySelector('.study-lookup').open=true;return true;}
    if(name==='study-quiz-mode'){qMode=input.value;qError='';draw();return true;}
    if(name==='study-quiz-context'){qContext=input.value;draw();return true;}
    if(input.hasAttribute('data-listen')||name==='listen-japanese'){
      const config=listenConfig();
      const value=name==='listen-japanese'?input.checked:name==='group'?input.value:name==='random'?input.value==='true':Number(input.value);
      config[name==='listen-japanese'?'japanese':name]=value;
      if(change(s=>{s.study.listen[lang()]=config;})){loadListen(config.group);draw();}
      return true;
    }
    return false;
  }
  function submit(form){
    const mode=form.dataset.form;
    if(mode==='study-number'){
      freeValue=String(new FormData(form).get('number-entry')??'');
      const value=parseNumberInput(freeValue,freeKind);
      freeResult=value===null?null:{id:'lookup',kind:freeKind,value,label:numberLabel(freeKind,value)};
      freeError=freeResult?'':'範囲内の正しい数字を入力してください。';
      draw();
      return true;
    }
    if(mode==='study-number-answer'){
      submitAnswer(String(new FormData(form).get('number-answer')??''),true);
      return true;
    }
    return false;
  }
  return {views,actions,changeSetting,submit,stop,languageChanged,hasStudyPage,
    blurred(){if(hasStudyPage(page()))stop();},voicesChanged(){if(['study-listen','study-numbers','study-number-quiz','study-card'].includes(page()))draw();}};
}
