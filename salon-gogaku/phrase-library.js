import {button,empty,esc,field,icon,select,subhead,textarea} from './ui.js';

import {languageInfo,languageLabels} from './languages.js?v=15-hi-qa';

export const isMyPhrase=phrase=>Number.isSafeInteger(phrase.id);
export const searchSources=[['all','すべて'],['builtin','内蔵'],['custom','マイフレーズ']];

export function externalTranslation(query='',lang){
  const translate=new URL('https://translate.google.com/');
  translate.search=new URLSearchParams({sl:'ja',op:'translate'});
  if(lang)translate.searchParams.set('tl',lang==='zh'?'zh-CN':lang);
  if(query)translate.searchParams.set('text',query);
  return translate.href;
}
export function externalLinks(query,lang){
  const search=new URL('https://www.google.com/search');
  const language=languageInfo[lang].picker??languageLabels[lang];
  search.search=new URLSearchParams({q:`${query} ${language} 言い方`,hl:'ja'});
  return [externalTranslation(query,lang),search.href];
}

export function searchBox(query){
  return `<label class="search">${icon('search')}<input type="search" id="search" maxlength="200" value="${esc(query)}"
    placeholder="日本語で検索" aria-label="日本語でフレーズ検索" autocomplete="off"></label>`;
}

export function searchScreen(query,source,category,categoryChoices){
  return `${subhead('検索')}<section class="panel stack">
    ${searchBox(query)}
    <div class="form-grid search-filters">
      ${select('対象','search-source',searchSources,source)}
      ${select('カテゴリー','search-category',[['','すべて'],...categoryChoices],category)}
    </div>
    ${button('マイフレーズを管理','go',{value:'phrase-settings'})}
  </section><div id="results"></div>`;
}

export function noResults(query,lang){
  if(!query.trim())return empty('この条件に合うフレーズがありません。');
  const [translate,search]=externalLinks(query.trim(),lang);
  return `<section class="empty-search stack"><p>該当するフレーズがありません。</p>
    <a class="action-link primary" href="${esc(translate)}" target="_blank" rel="noopener noreferrer" data-external-search>Google翻訳で調べる</a>
    <a class="action-link" href="${esc(search)}" target="_blank" rel="noopener noreferrer" data-external-search>Webで検索する</a>
    ${button('マイフレーズに追加する','phrase-add-search',{symbol:'plus'})}
    <small>外部検索にはインターネット接続が必要です。翻訳結果はコピーして貼り付けられます。</small>
  </section>`;
}

export function myPhraseEditor(phrase,values,choices,labels,back){
  return `${subhead(phrase?'マイフレーズを編集':'マイフレーズを登録',back)}
    <form data-form="phrase" class="panel stack">
      <p>日本語と外国語を1言語以上入力してください。</p>
      ${field('日本語','ja',values.ja,'text','required maxlength="200"')}
      ${select('カテゴリー','category',choices,values.category)}
      ${Object.entries(labels).map(([language,label])=>`<fieldset class="stack"><legend>${label}</legend>
        ${textarea('翻訳',language,values[language],'maxlength="400"')}
        ${field(language==='zh'?'ピンイン（任意）':'読み方（任意）','reading-'+language,values['reading-'+language],'text','maxlength="400"')}
      </fieldset>`).join('')}
      <button class="primary">フレーズを保存</button>
      ${phrase?button('削除する','phrase-delete',{value:phrase.key,className:'quiet'}):''}
    </form>`;
}

export function draftValues(form){
  return Object.fromEntries([...new FormData(form)].map(([key,value])=>[key,String(value)]));
}
