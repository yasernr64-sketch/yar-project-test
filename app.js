const $=s=>document.querySelector(s), app=$('#app');
const ITEMS=[['لولای آرام‌بند','عدد'],['ریل ۴۵ سانت','جفت'],['پیچ سایز ۴','بسته']];
const F=['نام پروژه','کارفرما','صاحب پروژه','آدرس','تاریخ شروع'], B=['نام خریدار','فروشگاه','فروشنده','تاریخ خرید'];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const say=t=>{$('#msg').textContent=t;alertBox(t)};const alertBox=t=>{const m=$('#msg');m.scrollIntoView({block:'nearest'})};
const fnv=s=>{let h=2166136261;for(const c of new TextEncoder().encode(s))h=Math.imul(h^c,16777619);return(h>>>0).toString(36)};
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const pipe=async(u,T)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
const pack=async o=>b64(await pipe(new TextEncoder().encode(JSON.stringify(o)),CompressionStream));
const unpack=async s=>JSON.parse(new TextDecoder().decode(await pipe(unb64(s),DecompressionStream)));
let db,S={orders:[]};
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function open(){const r=indexedDB.open('yaragh-test',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');db=await req(r);S=await req(db.transaction('s').objectStore('s').get('state'))||S}
const save=()=>new Promise((ok,no)=>{const t=db.transaction('s','readwrite');t.objectStore('s').put(S,'state');t.oncomplete=ok;t.onerror=()=>no(t.error)});
const fields=(list,p)=>list.map((l,i)=>`<input id="${p}${i}" placeholder="${l}" aria-label="${l}">`).join('');
const vals=(n,p)=>[...Array(n)].map((_,i)=>$('#'+p+i).value.trim());
async function share(data,copy){try{if(navigator.share){await navigator.share(data);return}}catch(e){if(e.name==='AbortError')return}
 await navigator.clipboard.writeText(copy);say('کپی شد')}
async function file(name,blob){const f=new File([blob],name,{type:blob.type});
 if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}
const link=async o=>location.href.split('#')[0]+'#o='+await pack({id:o.id,p:o.p,items:o.items});

async function parseResult(code){
 const m=code.replace(/\s/g,'').match(/^YR1\.([\w-]+)\.(\w+)$/);
 if(!m)throw Error('کد ناقص است یا قالبش درست نیست');
 if(fnv(m[1])!==m[2])throw Error('کد خراب یا ناقص است');
 const r=JSON.parse(new TextDecoder().decode(unb64(m[1]))),o=S.orders.find(o=>o.id===r.id);
 if(!o)throw Error('این کد مال سفارش این دستگاه نیست');
 if(o.result)throw Error('نتیجهٔ این سفارش قبلاً ثبت شده');
 if(!Array.isArray(r.b)||r.b.length!==o.items.length||r.b.some(q=>!Number.isInteger(q)||q<0))throw Error('مقادیر کد نامعتبر است');
 return{o,r}}

function sheet(o){const r=o.result;return{head:['برگهٔ کنترل یراق'].concat(F.map((l,i)=>l+': '+o.p[i]),r?B.map((l,i)=>l+': '+r.info[i]):[]),
 rows:[['نام یراق','نیاز','خرید','تحویل','هست/نیست','کسری']].concat(o.items.map((x,i)=>[x[0]+' ('+x[1]+')',String(x[2]),r?String(r.b[i]):'','','☐','']))}}
function printSheet(o){const s=sheet(o);$('#print').innerHTML=s.head.map(h=>`<p>${esc(h)}</p>`).join('')+'<table>'+s.rows.map(r=>'<tr>'+r.map(c=>`<td>${esc(c)}</td>`).join('')+'</tr>').join('')+'</table>';window.print()}
function pdfBlob(o){const s=sheet(o),c=document.createElement('canvas');c.width=1240;c.height=1754;const g=c.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,1240,1754);g.fillStyle='#000';g.direction='rtl';g.textAlign='right';g.font='30px Tahoma,sans-serif';
 let y=80;for(const h of s.head){g.fillText(h,1180,y,1120);y+=48}
 const W=[400,120,120,150,180,150];for(const r of s.rows){let x=1180;r.forEach((t,i)=>{g.strokeRect(x-W[i],y,W[i],64);g.fillText(t,x-10,y+43,W[i]-20);x-=W[i]});y+=64}
 const jpg=atob(c.toDataURL('image/jpeg',.92).split(',')[1]),draw='q 595 0 0 842 0 0 cm /I Do Q';
 const objs=['<</Type/Catalog/Pages 2 0 R>>','<</Type/Pages/Kids[3 0 R]/Count 1>>','<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>',
 `<</Type/XObject/Subtype/Image/Width 1240/Height 1754/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n${jpg}\nendstream`,`<</Length ${draw.length}>>\nstream\n${draw}\nendstream`];
 let out='%PDF-1.4\n';const at=objs.map((b,i)=>{const p=out.length;out+=`${i+1} 0 obj\n${b}\nendobj\n`;return p});
 const x=out.length;out+='xref\n0 6\n0000000000 65535 f \n'+at.map(p=>String(p).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
 return new Blob([Uint8Array.from(out,ch=>ch.charCodeAt(0))],{type:'application/pdf'})}

async function backup(){const body=JSON.stringify(S.orders);return JSON.stringify({app:'yaragh-test',v:1,h:fnv(body),orders:S.orders})}
async function restore(text){let d;try{d=JSON.parse(text)}catch{throw Error('فایل خراب یا ناقص است')}
 if(d.app!=='yaragh-test'||d.v!==1||fnv(JSON.stringify(d.orders))!==d.h)throw Error('این فایل پشتیبان معتبر نیست');
 S={orders:d.orders};await save()}

async function buyer(data){const o=await unpack(data),key='res-'+o.id;$('#title').textContent='فرم خرید یراق';
 const done=localStorage.getItem(key);
 app.innerHTML=F.map((l,i)=>`<div>${l}: <b>${esc(o.p[i])}</b></div>`).join('')+(done?'<h2>ثبت شده و قفل است</h2><pre id="code"></pre><button id="send">ارسال کد نتیجه</button>':
 fields(B,'b')+o.items.map((x,i)=>`<h2>${esc(x[0])}: ${+x[2]} ${esc(x[1])}</h2><input id="q${i}" type="number" inputmode="numeric" min="0" placeholder="تعداد خریداری‌شده"><label><input id="n${i}" type="checkbox"> ناموجود</label>`).join('')+'<button id="ok">ثبت نهایی</button>');
 if(done){$('#code').textContent=done;$('#send').onclick=()=>share({text:done},done);return}
 $('#ok').onclick=async()=>{const b=o.items.map((_,i)=>$('#n'+i).checked?0:$('#q'+i).value===''?NaN:+$('#q'+i).value);
  if(b.some(q=>!Number.isInteger(q)||q<0))return say('برای هر قلم عدد درست وارد کن یا «ناموجود» را بزن');
  const body=b64(new TextEncoder().encode(JSON.stringify({id:o.id,b,info:vals(4,'b')})));
  localStorage.setItem(key,'YR1.'+body+'.'+fnv(body));buyer(data)}}

async function owner(){await open();navigator.storage?.persist?.();
 const kept=await navigator.storage?.persisted?.();
 app.innerHTML=`<h2>پروژه جدید</h2>${fields(F,'p')}${ITEMS.map((x,i)=>`<input id="i${i}" type="number" inputmode="numeric" min="0" placeholder="${x[0]} (${x[1]})" aria-label="${x[0]}">`).join('')}<button id="add">ثبت پروژه</button>
 <h2>سفارش‌ها</h2>${S.orders.map((o,i)=>`<p><b>${esc(o.p[0])}</b><br>${o.items.map((x,k)=>esc(x[0])+': نیاز '+x[2]+(o.result?'، خرید '+o.result.b[k]+'، کسری '+Math.max(0,x[2]-o.result.b[k]):'')).join('<br>')}</p><button data-a="link" data-i="${i}">ارسال لینک خرید</button><button data-a="print" data-i="${i}">چاپ (روش ۱)</button><button data-a="pdf" data-i="${i}">ساخت فایل PDF (روش ۲)</button>`).join('')||'<p>هنوز سفارشی نیست.</p>'}
 <h2>کد نتیجه</h2><textarea id="code" rows="4" aria-label="کد نتیجه"></textarea><button id="check">بررسی و ثبت کد</button>
 <h2>پشتیبان</h2><button id="bk">ساخت فایل پشتیبان</button><label>بازیابی از فایل<input id="rs" type="file" accept=".json,application/json"></label>
 <h2>آزمون‌ها و وضعیت</h2><button id="long">ارسال لینک بلند ۳۳ قلمی (فقط تست طول)</button>
 <p>اجرا از آیکون: ${matchMedia('(display-mode: standalone)').matches||navigator.standalone?'بله':'خیر'}<br>اینترنت: ${navigator.onLine?'وصل':'قطع'}<br>آمادهٔ آفلاین: ${navigator.serviceWorker?.controller?'بله':'خیر (یک بار ببند و باز کن)'}<br>ذخیرهٔ پایدار: ${kept?'تأیید شده':'تأیید نشده'}</p>`;
 $('#add').onclick=async()=>{const items=ITEMS.map((x,i)=>[...x,+$('#i'+i).value]).filter(x=>Number.isInteger(x[2])&&x[2]>0),p=vals(5,'p');
  if(!p[0]||!items.length)return say('نام پروژه و دست‌کم یک تعداد لازم است');
  S.orders.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),p,items,result:null});await save();await owner();say('ثبت شد')};
 app.querySelectorAll('[data-a]').forEach(b=>{const o=S.orders[b.dataset.i];let url,blob;
  if(b.dataset.a==='link')link(o).then(u=>url=u); /* prepared early: iOS share needs a direct tap */
  b.onclick=()=>{if(b.dataset.a==='link')share({url},url);else if(b.dataset.a==='print')printSheet(o);else file('yaragh.pdf',pdfBlob(o))}});
 $('#check').onclick=async()=>{try{const{o,r}=await parseResult($('#code').value);
  if(!confirm('ثبت شود؟\n'+o.items.map((x,i)=>x[0]+': '+r.b[i]+' از '+x[2]).join('\n')))return;
  o.result=r;await save();await owner();say('نتیجه ثبت شد')}catch(e){say(e.message)}};
 $('#bk').onclick=async()=>file('yaragh-backup.json',new Blob([await backup()],{type:'application/json'}));
 $('#rs').onchange=async e=>{const f=e.target.files[0];if(!f||!confirm('اطلاعات فعلی جایگزین می‌شود. ادامه؟'))return;
  try{await restore(await f.text());await owner();say('بازیابی شد')}catch(x){say(x.message)}};
 let long;pack({id:'long',p:['تست طول','کارفرمای آزمایشی','صاحب آزمایشی','تهران، خیابان آزمایشی، پلاک ۱۲','۱۴۰۵/۱۰/۰۵'],items:[...Array(33)].map((_,i)=>['قلم آزمایشی شمارهٔ '+(i+1),'عدد',i+1])}).then(x=>long=location.href.split('#')[0]+'#o='+x);
 $('#long').onclick=()=>{say('طول لینک: '+long.length);share({url:long},long)}}
const route=()=>{const m=location.hash.match(/^#o=(.+)/);(m?buyer(m[1]):owner()).catch(e=>say('خطا: لینک ناقص است یا مرورگر پشتیبانی نمی‌کند ('+e.message+')'))};
window.onhashchange=route;
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
route();
