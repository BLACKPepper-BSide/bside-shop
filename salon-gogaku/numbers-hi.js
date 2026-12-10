// Hindi uses distinct forms for 0–99 and Indian grouping above 99,999.
const small=[
  'शून्य एक दो तीन चार पाँच छह सात आठ नौ',
  'दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस',
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस',
  'तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस',
  'चालीस इकतालीस बयालीस तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास',
  'पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ',
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर',
  'सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी',
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी',
  'नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे',
].join(' ').split(' ');
const roman=[
  'shoonya ek do teen chaar paanch chhah saat aath nau',
  'das gyaarah baarah terah chaudah pandrah solah satrah athaarah unnees',
  'bees ikkees baais teis chaubees pachchees chhabbees sattaais atthaais untees',
  'tees iktees battees taintees chauntees paintees chhattees saintees adtees untaalees',
  'chaalees iktaalees bayaalees taintaalees chavaalees paintaalees chhiyaalees saintaalees adtaalees unchaas',
  'pachaas ikyaavan baavan tirpan chauvan pachpan chhappan sattaavan atthaavan unsath',
  'saath iksath baasath tirsath chaunsath painsath chhiyaasath sadsath adsath unhattar',
  'sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satahattar athahattar unaasee',
  'assee ikyaasee bayaasee tiraasee chauraasee pachaasee chhiyaasee sattaasee atthaasee navaasee',
  'nabbe ikyaanave baanave tiraanave chauraanave pachaanave chhiyaanave sattaanave atthaanave ninyaanave',
].join(' ').split(' ');
const pair=(text,reading)=>({text,reading});
const join=(...parts)=>pair(...['text','reading'].map(k=>parts.filter(Boolean).map(p=>p[k]).join(' ')));
const minutes=pair('मिनट','minat');
export function hiNumber(n){
  if(n<100)return pair(small[n],roman[n]);
  const [unit,text,reading]=n>=10000000?[10000000,'करोड़','karor']:n>=100000?[100000,'लाख','laakh']:n>=1000?[1000,'हज़ार','hazaar']:[100,'सौ','sau'];
  return join(hiNumber(Math.floor(n/unit)),pair(text,reading),n%unit?hiNumber(n%unit):null);
}

const months='जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'.split(' ');
const monthReadings='janvaree farvaree maarch aprail maee joon julaaee agast sitambar aktoobar navambar disambar'.split(' ');
export const hiFixed={
  'time-am':pair('रात बारह बजे से दोपहर बारह बजे तक','raat baarah baje se dopahar baarah baje tak'),
  'time-pm':pair('दोपहर बारह बजे से रात बारह बजे तक','dopahar baarah baje se raat baarah baje tak'),
  'time-question':pair('आपके लिए कौन-सा समय सुविधाजनक रहेगा?','aapke liye kaun-saa samay suvidhaajanak rahega?'),
  'people-question':pair('आप कितने लोग हैं?','aap kitne log hain?'),
  'weekday:0':pair('सोमवार','somvaar'),'weekday:1':pair('मंगलवार','mangalvaar'),
  'weekday:2':pair('बुधवार','budhvaar'),'weekday:3':pair('गुरुवार','guruvaar'),
  'weekday:4':pair('शुक्रवार','shukravaar'),'weekday:5':pair('शनिवार','shanivaar'),
  'weekday:6':pair('रविवार','ravivaar'),'day-ref:0':pair('आज','aaj'),
  'day-ref:1':pair('कल','kal'),'day-ref:2':pair('परसों','parson'),
  'day-ref:3':pair('इस हफ़्ते','is hafte'),'day-ref:4':pair('अगले हफ़्ते','agle hafte'),
};
export function hindiClock(value){
  const [h,m]=value.split(':').map(Number);
  const period=h<4?pair('रात','raat'):h<12?pair('सुबह','subah'):h<17?pair('दोपहर','dopahar'):h<21?pair('शाम','shaam'):pair('रात','raat');
  const suffix=m?join(hiNumber(m),minutes):null;
  const hourSuffix=pair('बजकर','bajkar');
  const clock=(hours,context)=>join(context,hiNumber(hours),m?hourSuffix:pair('बजे','baje'),suffix);
  const spoken=clock(h%12||12,period);
  return {...spoken,alt:clock(h,null)};
}

export function hindiLesson(kind,value){
  if(kind==='time')return hindiClock(value);
  if(['date','month','day'].includes(kind)){
    const [y,m,d]=kind==='date'?value.split('-').map(Number):[0,kind==='month'?value:0,kind==='day'?value:0];
    return join(d?hiNumber(d):null,m?pair(months[m-1],monthReadings[m-1]):null,y?hiNumber(y):null);
  }
  const number=hiNumber(value);
  if(kind==='people')return join(number,value===1?pair('व्यक्ति','vyakti'):pair('लोग','log'));
  if(kind==='price')return join(number,pair('जापानी येन','jaapaanee yen'));
  if(kind==='wait')return join(pair('कृपया लगभग','kripaya lagbhag'),number,minutes,pair('और इंतज़ार कीजिए।','aur intazaar keejiye.'));
  if(kind==='minutes'){
    const h=Math.floor(value/60),m=value%60;
    const text=join(number,minutes);
    return h?{...text,alt:join(hiNumber(h),h===1?pair('घंटा','ghanta'):pair('घंटे','ghante'),m?join(hiNumber(m),minutes):null)}:text;
  }
  return number;
}
export const hiNumberNotes={
  number:'0〜99は個別の読み方が多くあります。100は सौ、1,000は हज़ार、100,000は लाख です。',
  time:'午前・午後は時刻に合わせて言い分けます。深夜は रात、朝は सुबह、昼は दोपहर、夕方は शाम が目安です。',
  price:'学習用の金額例です。日本円は जापानी येन と言い、インドルピーと区別します。',
  people:'1名は एक व्यक्ति、2名以上は数詞＋लोग（例：दो लोग）です。',
  date:'日付は日・月・年の順に読みます。 कल は文脈によって「昨日」または「明日」を表します。',
};
