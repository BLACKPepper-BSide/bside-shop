import {parseArrivalTime} from './reception.js?v=15-hi-qa';

import {numberLocales} from './languages.js?v=15-hi-qa';

const enSmall='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const enTens='  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const enKana='ゼロ ワン トゥー スリー フォー ファイヴ シックス セヴン エイト ナイン テン イレヴン トゥエルヴ サーティーン フォーティーン フィフティーン シックスティーン セヴンティーン エイティーン ナインティーン'.split(' ');
const tensKana='  トゥエンティ サーティ フォーティ フィフティ シックスティ セヴンティ エイティ ナインティ'.split(' ');
const cnDigits='零一二三四五六七八九';
const koDigits='영일이삼사오육칠팔구';
const koNative=['','한','두','세','네','다섯','여섯','일곱','여덟','아홉'];
const koNativeTens=['','열','스물','서른','마흔','쉰','예순','일흔','여든','아흔'];
const pinyin=Object.fromEntries([...cnDigits+'十百千万两点分上下中午夜凌晨半日元个人人位月年号'].map((c,i)=>[c,'líng yī èr sān sì wǔ liù qī bā jiǔ shí bǎi qiān wàn liǎng diǎn fēn shàng xià zhōng wǔ yè líng chén bàn rì yuán ge rén rén wèi yuè nián hào'.split(' ')[i]]));
const rr=Object.fromEntries(Object.entries({
  영:'yeong',일:'il',이:'i',삼:'sam',사:'sa',오:'o',육:'yuk',칠:'chil',팔:'pal',구:'gu',십:'sip',백:'baek',천:'cheon',만:'man',
  한:'han',두:'du',세:'se',네:'ne',다:'da',섯:'seot',여:'yeo',곱:'gop',덟:'deol',열:'yeol',스:'seu',물:'mul',무:'mu',
  서:'seo',른:'reun',마:'ma',흔:'heun',쉰:'swin',예:'ye',순:'sun',일:'il',든:'deun',아:'a',홉:'hop',시:'si',분:'bun',명:'myeong',밤:'bam',낮:'nat',자:'ja',정:'jeong',
  엔:'en',간:'gan',전:'jeon',후:'hu',각:'gak',반:'ban',년:'nyeon',월:'wol',유:'yu',원:'won',달:'dal',
}));
const pair=(text,reading)=>({text,reading});
const range=(start,end,step=1)=>Array.from({length:Math.floor((end-start)/step)+1},(_,i)=>start+i*step);
const fmt=n=>n.toLocaleString('en-US');
const pad=n=>String(n).padStart(2,'0');

function english(n,kana=false){
  if(n<20)return (kana?enKana:enSmall)[n];
  if(n<100)return (kana?tensKana:enTens)[Math.floor(n/10)]+(n%10?(kana?' ':'-')+english(n%10,kana):'');
  const unit=n<1000?100:1000;
  const word=unit===100?(kana?'ハンドレッド':'hundred'):(kana?'サウザンド':'thousand');
  return english(Math.floor(n/unit),kana)+' '+word+(n%unit?' '+english(n%unit,kana):'');
}
function chineseBlock(n){
  let out='',gap=false;
  for(const [div,unit] of [[1000,'千'],[100,'百'],[10,'十'],[1,'']]){
    const value=Math.floor(n/div)%10;
    if(!value){gap=!!out;continue;}
    if(gap)out+='零';
    out+=cnDigits[value]+unit;
    gap=false;
  }
  return out;
}
function chinese(n){
  if(n===0)return '零';
  if(n<10000)return chineseBlock(n).replace(/^一十/,'十');
  const rest=n%10000;
  return chineseBlock(Math.floor(n/10000)).replace(/^一十/,'十')+'万'+(rest?(rest<1000?'零':'')+chineseBlock(rest):'');
}
function koreanBlock(n){
  return [[1000,'천'],[100,'백'],[10,'십'],[1,'']].map(([div,unit])=>{
    const number=Math.floor(n/div)%10;
    return number?(number===1&&unit?'':koDigits[number])+unit:'';
  }).join('');
}
function korean(n){
  if(!n)return '영';
  if(n<10000)return koreanBlock(n);
  const outer=Math.floor(n/10000);
  return (outer===1?'':koreanBlock(outer))+'만'+(n%10000?koreanBlock(n%10000):'');
}
function nativeCounter(n){
  if(n===20)return '스무';
  if(n<10)return koNative[n];
  return koNativeTens[Math.floor(n/10)]+koNative[n%10];
}
function chineseReading(text){
  return [...text].map(c=>pinyin[c]??c).filter(c=>c!==' ').join(' ');
}
function koreanReading(text){
  return text.split(' ').map(word=>[...word].map(c=>rr[c]??c).join('')
    .replace(/sipyuk/g,'simnyuk').replace(/sipo/g,'sibo').replace(/sipi/g,'sibi')
    .replace(/yuksip/g,'yukssip')
    .replace(/sipgu/g,'sipkku').replace(/sipsam/g,'sipssam').replace(/sipsa/g,'sipssa')
    .replace(/nyukwol/g,'yuwol').replace(/sipwol/g,'siwol')).join(' ');
}
const translated=(lang,text,kana='')=>pair(text,lang==='zh'?chineseReading(text):lang==='ko'?koreanReading(text):kana);
const monthNames='January February March April May June July August September October November December'.split(' ');
const monthKana='ジャニュエリー フェブラリー マーチ エイプリル メイ ジューン ジュライ オーガスト セプテンバー オクトーバー ノーヴェンバー ディセンバー'.split(' ');
const ordSmall=' first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ');
const ordKana=' ファースト セカンド サード フォース フィフス シックスス セヴンス エイス ナインス テンス イレヴンス トゥエルフス サーティーンス フォーティーンス フィフティーンス シックスティーンス セヴンティーンス エイティーンス ナインティーンス トゥエンティエス'.split(' ');
const dayEnglish=(n,kana=false)=>n<=20?(kana?ordKana:ordSmall)[n]:n===30?(kana?'サーティエス':'thirtieth'):english(n-n%10,kana)+(kana?' ':'-')+(kana?ordKana:ordSmall)[n%10];
const koMonth=m=>m===6?'유월':m===10?'시월':korean(m)+'월';

export function numberLesson(kind,value,lang){
  const localized=numberLocales.get(lang);
  if(localized)return localized.hindiLesson(kind,value);
  const n=Number(value);
  if(kind==='time'){
    const [h,m]=value.split(':').map(Number);
    const hour=h%12||12;
    const pm=h>=12;
    if(lang==='en'){
      const ending=pm?'p.m.':'a.m.';
      const tail=m===0?'':m<10?' oh '+english(m):' '+english(m);
      const sounds=m===0?'':(m<10?' オウ ':' ')+english(m,true);
      const format24=(part,kana=false)=>part<10?english(0,kana)+' '+english(part,kana):english(part,kana);
      const alt=format24(h)+(m===0?' hundred hours':' '+format24(m)+' hours');
      return {...pair(english(hour)+tail+' '+ending,english(hour,true)+sounds+' '+(pm?'ピーエム':'エーエム')),alt:translated('en',alt,format24(h,true)+(m===0?' ハンドレッド アワーズ':' '+format24(m,true)+' アワーズ'))};
    }
    if(lang==='zh'){
      const minutes=m?(m<10?'零':'')+chinese(m)+'分':'';
      const clock=h=> (h===2?'两':chinese(h))+'点'+minutes;
      return {...translated(lang,h===0?'凌晨'+clock(0):(h===12?'中午':pm?'下午':'上午')+clock(hour)),alt:translated(lang,clock(h))};
    }
    const tail=m?' '+korean(m)+' 분':'';
    const spoken=h===0?(m?'밤 열두 시'+tail:'자정'):h===12?(m?'낮 열두 시'+tail:'정오'):
      (pm?'오후 ':'오전 ')+nativeCounter(hour)+' 시'+tail;
    return {...translated(lang,spoken),alt:translated(lang,korean(h)+' 시'+tail)};
  }
  if(['date','month','day'].includes(kind)){
    const [year,month,day]=kind==='date'?value.split('-').map(Number):[0,kind==='month'?n:0,kind==='day'?n:0];
    if(lang==='en')return pair([month?monthNames[month-1]:'',day?dayEnglish(day):'',year?english(year):''].filter(Boolean).join(' '),
      [month?monthKana[month-1]:'',day?dayEnglish(day,true):'',year?english(year,true):''].filter(Boolean).join(' '));
    if(lang==='zh')return translated(lang,(year?[...String(year)].map(d=>cnDigits[Number(d)]).join('')+'年':'')+(month?chinese(month)+'月':'')+(day?chinese(day)+'日':''));
    return translated(lang,[year?korean(year)+' 년':'',month?koMonth(month):'',day?korean(day)+' 일':''].filter(Boolean).join(' '));
  }
  const en=english(n), kana=english(n,true), cn=chinese(n), ko=korean(n);
  if(kind==='people'){
    const people=n===1?'person':'people';
    return lang==='en'?pair(en+' '+people,kana+' '+(n===1?'パーソン':'ピープル'))
      :lang==='zh'?translated(lang,(n===2?'两':cn)+'位'):translated(lang,nativeCounter(n)+' 분');
  }
  if(kind==='price')return lang==='en'?pair(en+' yen',kana+' イェン'):translated(lang,lang==='zh'?cn+'日元':ko+' 엔');
  if(kind==='minutes'||kind==='wait'){
    const enUnit=n===1?'minute':'minutes';
    const enText=en+' '+enUnit, enReading=kana+' '+(n===1?'ミニット':'ミニッツ');
    if(kind==='wait'){
      if(lang==='en')return pair('Could you wait about '+enText+', please?','クッジュー ウェイト アバウト '+enReading+' プリーズ');
      if(lang==='zh')return pair('请再等大约'+cn+'分钟。','qǐng zài děng dàyuē '+chineseReading(cn+'分')+' zhōng');
      return pair(ko+' 분 정도만 더 기다려 주세요.',koreanReading(ko+' 분')+' jeongdoman deo gidaryeo juseyo');
    }
    const base=lang==='en'?pair(enText,enReading):lang==='zh'?pair(cn+'分钟',chineseReading(cn+'分')+' zhōng'):translated(lang,ko+' 분');
    if(n>=60&&n<=180){
      const h=Math.floor(n/60), m=n%60;
      if(lang==='en')base.alt=pair(english(h)+(h===1?' hour':' hours')+(m?' and '+english(m)+' minutes':''),english(h,true)+(h===1?' アワー':' アワーズ')+(m?' アンド '+english(m,true)+' ミニッツ':''));
      if(lang==='zh')base.alt=pair((h===2?'两':chinese(h))+'小时'+(m?chinese(m)+'分钟':''),chineseReading(h===2?'两':chinese(h))+' xiǎoshí'+(m?' '+chineseReading(chinese(m)+'分')+' zhōng':''));
      if(lang==='ko')base.alt=translated(lang,nativeCounter(h)+' 시간'+(m?' '+korean(m)+' 분':''));
    }
    return base;
  }
  return lang==='en'?pair(en,kana):translated(lang,lang==='zh'?cn:ko);
}

export const limits={
  number:['数字','0〜999,999',0,999999],
  price:['料金（円）','0〜999,999円',0,999999],
  minutes:['施術時間（分）','1〜1,440分',1,1440],
  time:['予約時刻','000〜2359（3桁・4桁）'],
  people:['人数','1〜99名',1,99],
  date:['日付','月日3〜4桁、または年月日8桁（1900〜2099年）'],
};
export function parseNumberInput(input,kind){
  if(!Object.hasOwn(limits,kind))return null;
  const s=input.normalize('NFKC').trim();
  if(kind==='time')return parseArrivalTime(s)||null;
  if(kind==='date'){
    const match=/^(?:(19\d{2}|20\d{2})(\d{2})(\d{2})|(\d{1,2})(\d{2}))$/.exec(s);
    if(!match)return null;
    const year=match[1]?Number(match[1]):0;
    const month=Number(match[2]??match[4]),day=Number(match[3]??match[5]);
    if(month<1||month>12||day<1||day>new Date(Date.UTC(year||2000,month,0)).getUTCDate())return null;
    return `${year}-${pad(month)}-${pad(day)}`;
  }
  if(!/^\d{1,6}$/.test(s))return null;
  const n=Number(s),[, ,min,max]=limits[kind];
  return n>=min&&n<=max?n:null;
}
export function numberLabel(kind,value){
  if(kind==='date'){
    const [year,month,day]=value.split('-').map(Number);
    return `${year?year+'年':''}${month}月${day}日`;
  }
  if(kind==='time')return value;
  if(kind==='wait')return `あと${value}分ほどお待ちください。`;
  return fmt(value)+({price:'円',minutes:'分',people:'名',month:'月',day:'日'}[kind]??'');
}
const fixed=(id,label,en,zh,ko)=>({id,label,translations:{en:pair(...en),zh:pair(...zh),ko:pair(...ko)}});
const weekdays=[
  ['月曜日',['Monday','マンデイ'],['星期一','xīngqī yī'],['월요일','woryoil']],
  ['火曜日',['Tuesday','チューズデイ'],['星期二','xīngqī èr'],['화요일','hwayoil']],
  ['水曜日',['Wednesday','ウェンズデイ'],['星期三','xīngqī sān'],['수요일','suyoil']],
  ['木曜日',['Thursday','サーズデイ'],['星期四','xīngqī sì'],['목요일','mogyoil']],
  ['金曜日',['Friday','フライデイ'],['星期五','xīngqī wǔ'],['금요일','geumyoil']],
  ['土曜日',['Saturday','サタデイ'],['星期六','xīngqī liù'],['토요일','toyoil']],
  ['日曜日',['Sunday','サンデイ'],['星期日','xīngqī rì'],['일요일','iryoil']],
];
const dates=[
  ['今日',['today','トゥデイ'],['今天','jīntiān'],['오늘','oneul']],
  ['明日',['tomorrow','トゥモロウ'],['明天','míngtiān'],['내일','naeil']],
  ['明後日',['the day after tomorrow','ザ デイ アフター トゥモロウ'],['后天','hòutiān'],['모레','more']],
  ['今週',['this week','ディス ウィーク'],['这周','zhè zhōu'],['이번 주','ibeon ju']],
  ['来週',['next week','ネクスト ウィーク'],['下周','xià zhōu'],['다음 주','daeum ju']],
];
const rows=(kind,values)=>values.map(value=>({id:kind+':'+value,kind,value,label:numberLabel(kind,value)}));
export const numberGroups=[
  ['number','基本の数字',rows('number',[...range(0,20),21,29,30,34,40,47,50,56,60,67,70,78,80,89,90,99,...range(100,900,100),1000,10000,100000])],
  ['minutes','施術時間',rows('minutes',range(15,180,15))],
  ['time','予約時刻',[
    ...rows('time',['09:00','13:30','15:00','18:45']),
    fixed('time-am','午前',['a.m.','エーエム'],['上午','shàngwǔ'],['오전','ojeon']),
    fixed('time-pm','午後',['p.m.','ピーエム'],['下午','xiàwǔ'],['오후','ohu']),
    fixed('time-question','何時がよろしいですか？',['What time works for you?','ワット タイム ワークス フォー ユー'],['请问您几点方便？','qǐngwèn nín jǐ diǎn fāngbiàn'],['몇 시가 편하세요?','myeot siga pyeonhaseyo?']),
  ]],
  ['price','料金',rows('price',[500,1000,2500,3600,5000,10000])],
  ['people','人数',[
    ...rows('people',range(1,10)),
    fixed('people-question','何名様ですか？',['How many people are in your party?','ハウ メニー ピープル アー イン ユア パーティ'],['请问几位？','qǐngwèn jǐ wèi'],['몇 분이세요?','myeot buniseyo?']),
  ]],
  ['wait','待ち時間',rows('wait',[5,10,15,20,30,45,60])],
  ['date','日付・曜日',[
    ...rows('month',range(1,12)),...rows('day',range(1,31)),
    ...weekdays.map((args,i)=>fixed('weekday:'+i,...args)),...dates.map((args,i)=>fixed('day-ref:'+i,...args)),
  ]],
];
export const resolveNumber=(row,lang)=>row.translations?.[lang]??numberLocales.get(lang)?.hiFixed[row.id]??numberLesson(row.kind,row.value,lang);
export const numberNotes={
  number:{
    en:'21〜99は十の位＋一の位。21は twenty-one。13〜19の -teen と、30〜90の -ty はアクセントと語尾に注目。',
    zh:'21は 二十一。十の位＋十＋一の位で、11〜19の先頭の一は省略します。途中で位が抜けるときは 零。10,000は 一万。',
    ko:'21は 이십일。数字＋십＋一の位。100・1,000では先頭の 일 を省き、10,000は 만 と読みます。',
  },
  time:{
    en:'a.m. は午前、p.m. は午後。13:30なら接客では one thirty p.m. が自然です。24時間式は形式的な読み方です。',
    zh:'午前は 上午、午後は 下午。午後2時は 下午两点。分が1桁のときは 零 を添えます。24時間式も表示します。',
    ko:'午前は 오전、午後は 오후。12時間式の「時」は固有数詞、分は漢数詞。24時間式では時も漢数詞を使えます。',
  },
  price:{en:'学習用の金額例です。yen は金額が複数でも同じ形です。',zh:'学習用の金額例です。日本円は人民币と区別して 日元 と読みます。',ko:'学習用の金額例です。日本円は 엔 を添え、漢数詞で読みます。'},
  people:{en:'1名は one person。2名以上は people を使います。',zh:'人数を丁寧に数えるときは 位。2名は 両に当たる 两 を使い、两位 と読みます。',ko:'人数を丁寧に数えるときは固有数詞＋분。お一人様は 한 분、お二人様は 두 분 です。'},
  date:{en:'日付の「日」は序数。5月1日は May first と読みます。',zh:'月・日は漢数字を使います。日付の「日」は 日、会話では 号 も使います。',ko:'月・日は漢数詞。6月は 유월、10月は 시월 と読みます。'},
};
export const numberNote=(kind,lang)=>numberNotes[kind]?.[lang]??numberLocales.get(lang)?.hiNumberNotes[kind];
const basicPairs={
  hi:[[14,40],[19,99],[29,39],[35,45],[56,66],[67,77],[59,69]],
  en:[[15,50],[13,30],[14,40],[16,60],[17,70],[18,80],[19,90]],
  zh:[[14,40],[4,10],[44,14],[17,70],[7,17],[12,20],[25,52]],
  ko:[[16,60],[17,70],[18,80],[14,40],[15,50],[19,90],[13,30]],
};
const contexts={
  minutes:[[15,50],[30,13],[45,54],[60,16],[90,19],[75,57]],
  price:[[1500,5000],[2500,5200],[3600,6300],[1000,10000],[1800,8000],[3500,5300]],
  time:[['09:00','19:00'],['13:30','13:13'],['15:00','05:00'],['18:45','18:54'],['07:30','17:30'],['14:00','04:00']],
  people:[[1,2],[2,3],[3,4],[4,7],[6,10],[8,9]],
};
export function numberQuestions(lang,context){
  const pairs=context==='number'?basicPairs[lang]:contexts[context];
  return pairs.flatMap(([a,b])=>[[a,b],[b,a]].map(([value,distractor])=>({
    id:context+':'+value,kind:context,value,options:[value,distractor],
  })));
}
