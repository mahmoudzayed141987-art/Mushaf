var SOURCES=[
'https://cdn.jsdelivr.net/gh/zonetecde/mushaf-layout@v2/mushaf/QPC2/page-',
'https://raw.githubusercontent.com/zonetecde/mushaf-layout/refs/heads/v2/mushaf/QPC2/page-'
];
var FONT='https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p';
var page=3,selected=null,pressTimer=null,longPressed=false;
var startX=null,startY=null,swiped=false;
var cache={},fontsDone={};
var recorder=null,recordChunks=[],recording=false;
function $(id){return document.getElementById(id);}
function pad(n){return String(n).padStart(3,'0');}

var pinStyle=document.createElement('style');
pinStyle.textContent='.word{position:relative}.word.has-note::after{content:"📌";position:absolute;top:-14px;right:-6px;font-size:13px;font-family:system-ui,sans-serif;z-index:5}#notesView{margin-top:10px}#notesView .nv{border:1px solid #e3d5b8;border-radius:10px;padding:8px;margin-bottom:6px;background:#fffaf0}#notesView audio{width:100%}';
document.head.appendChild(pinStyle);

var notesView=document.createElement('div');
notesView.id='notesView';
$('bubble').appendChild(notesView);

function fetchPage(n){
  if(cache[n])return Promise.resolve(cache[n]);
  function trySource(i){
    if(i>=SOURCES.length)return Promise.reject(new Error('fail'));
    var ctrl=new AbortController();
    var timer=setTimeout(function(){ctrl.abort();},8000);
    return fetch(SOURCES[i]+pad(n)+'.json',{signal:ctrl.signal})
      .then(function(r){clearTimeout(timer);if(!r.ok)throw new Error(r.status);return r.json();})
      .then(function(d){cache[n]=d;return d;})
      .catch(function(){clearTimeout(timer);return trySource(i+1);});
  }
  return trySource(0);
}

function ensureFont(n){
  if(!fontsDone[n]){
    var s=document.createElement('style');
    s.textContent="@font-face{font-family:'p"+n+"';src:url('"+FONT+n+".woff2') format('woff2');font-display:block}";
    document.head.appendChild(s);
    fontsDone[n]=true;
  }
  return Promise.race([
    document.fonts.load("40px 'p"+n+"'").catch(function(){}),
    new Promise(function(r){setTimeout(r,2000);})
  ]);
}

function preload(n){
  if(n<1||n>604)return;
  fetchPage(n).catch(function(){});
  ensureFont(n);
}

function loadPage(n){
  page=Math.min(604,Math.max(1,n));
  $('pageNum').textContent='صفحة '+page+' • v8';
  closeBubble();
  var myPage=page;
  Promise.all([fetchPage(page),ensureFont(page)]).then(function(res){
    if(myPage!==page)return;
    var data=res[0];
    var frag=document.createDocumentFragment();
    data.lines.forEach(function(line){
      var div=document.createElement('div');
      div.className='line';
      var type=String(line.type);
      if(type.indexOf('surah')>-1){
        div.classList.add('surah');
        div.textContent='سورة '+(line.text||'');
      }else if(type.indexOf('basmala')>-1){
        div.classList.add('basmala');
        div.textContent=line.text||'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
      }else{
        div.classList.add('ayah');
        div.style.fontFamily="'p"+page+"'";
        (line.words||[]).forEach(function(w){
          var s=document.createElement('span');
          s.className='word';
          s.textContent=w.qpcV2||'';
          s.dataset.location=w.location||'';
          s.dataset.text=w.text||w.word||w.location||'';
          div.appendChild(s);
        });
      }
      frag.appendChild(div);
    });
    $('page').style.visibility='hidden';
    $('page').innerHTML='';
    $('page').appendChild(frag);
    fitLines();
    markNotes();
    $('page').style.visibility='visible';
    preload(page+1);
    preload(page-1);
  }).catch(function(){
    $('page').style.visibility='visible';
    $('page').innerHTML='<div id="status">مش قادر أوصل لبيانات الصفحة، اتأكد من النت واعمل تحديث.</div>';
  });
}

function fitLines(){
  var lines=document.querySelectorAll('.line.ayah');
  if(!lines.length)return;
  var size=40,i,w,widest=0;
  for(i=0;i<lines.length;i++)lines[i].style.fontSize=size+'px';
  var avail=$('page').clientWidth-20;
  for(i=0;i<lines.length;i++){
    w=0;
    for(var j=0;j<lines[i].children.length;j++)w+=lines[i].children[j].offsetWidth;
    if(w>widest)widest=w;
  }
  if(widest>0){
    size=Math.floor(size*avail/widest);
    for(i=0;i<lines.length;i++)lines[i].style.fontSize=size+'px';
  }
}
window.addEventListener('resize',fitLines);

function selectWord(el){
  if(selected)selected.classList.remove('selected');
  selected=el;
  if(el)el.classList.add('selected');
}
function openBubble(el){
  $('bubbleTitle').textContent=el.dataset.text+'  ('+el.dataset.location+')';
  $('noteText').style.display='none';
  $('noteText').value='';
  $('saveNoteBtn').style.display='none';
  $('noteBtn').style.display='';
  showNotesFor(el.dataset.location);
  $('bubble').classList.add('open');
}
function closeBubble(){$('bubble').classList.remove('open');}

function getNotes(){
  try{return JSON.parse(localStorage.getItem('mushafNotes')||'[]');}
  catch(e){return[];}
}
function saveNote(type,text){
  if(!selected)return;
  var notes=getNotes();
  notes.unshift({type:type,text:text,page:page,location:selected.dataset.location,word:selected.dataset.text});
  try{
    localStorage.setItem('mushafNotes',JSON.stringify(notes));
  }catch(e){
    alert('مساحة الحفظ خلصت، امسح ملاحظات صوتية قديمة');
    return;
  }
  renderNotes();
  markNotes();
  showNotesFor(selected.dataset.location);
}
function markNotes(){
  var locs={};
  getNotes().forEach(function(n){locs[n.location]=true;});
  var words=document.querySelectorAll('.word');
  for(var i=0;i<words.length;i++){
    if(locs[words[i].dataset.location])words[i].classList.add('has-note');
    else words[i].classList.remove('has-note');
  }
}
function showNotesFor(location){
  var mine=getNotes().filter(function(n){return n.location===location;});
  notesView.innerHTML='';
  mine.forEach(function(note){
    var div=document.createElement('div');
    div.className='nv';
    if(note.type==='voice'){
      var audio=document.createElement('audio');
      audio.controls=true;
      audio.src=note.text;
      div.appendChild(audio);
    }else{
      div.textContent=note.type==='bookmark'?'🔖 بوكمارك':note.text;
    }
    notesView.appendChild(div);
  });
}
function renderNotes(){
  var notes=getNotes();
  var box=$('notesList');
  box.innerHTML=notes.length?'':'<p>لسه فاضية، دوس ضغطة طويلة على كلمة واكتب ملاحظة.</p>';
  notes.forEach(function(note){
    var div=document.createElement('div');
    div.className='noteItem';
    var b=document.createElement('strong');b.textContent=note.word;
    var span=document.createElement('span');
    span.textContent=note.type==='bookmark'?'بوكمارك':(note.type==='voice'?'🎙 ملاحظة صوتية':note.text);
    var small=document.createElement('small');small.textContent='صفحة '+note.page+' • '+note.location;
    div.appendChild(b);div.appendChild(document.createElement('br'));
    div.appendChild(span);div.appendChild(document.createElement('br'));
    div.appendChild(small);
    div.onclick=function(){closeDrawerFn();loadPage(note.page);};
    box.appendChild(div);
  });
}

$('noteBtn').onclick=function(){
  $('noteText').style.display='block';
  $('saveNoteBtn').style.display='';
  $('noteBtn').style.display='none';
  $('noteText').focus();
};
$('saveNoteBtn').onclick=function(){
  var text=$('noteText').value.trim();
  if(!text)return;
  saveNote('text',text);
  $('noteText').style.display='none';
  $('saveNoteBtn').style.display='none';
  $('noteBtn').style.display='';
};
$('bubbleBookmarkBtn').onclick=function(){saveNote('bookmark','');};
$('voiceBtn').onclick=function(){
  if(recording){
    recorder.stop();
    return;
  }
  if(!navigator.mediaDevices||!window.MediaRecorder){
    alert('المتصفح ده مش بيدعم التسجيل');
    return;
  }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    recordChunks=[];
    recorder=new MediaRecorder(stream);
    recorder.ondataavailable=function(e){if(e.data.size)recordChunks.push(e.data);};
    recorder.onstop=function(){
      recording=false;
      $('voiceBtn').textContent='ملاحظة صوتية';
      stream.getTracks().forEach(function(t){t.stop();});
      var blob=new Blob(recordChunks,{type:recorder.mimeType||'audio/webm'});
      var reader=new FileReader();
      reader.onload=function(){saveNote('voice',reader.result);};
      reader.readAsDataURL(blob);
    };
    recorder.start();
    recording=true;
    $('voiceBtn').textContent='⏹ إيقاف التسجيل';
  }).catch(function(){
    alert('لازم تسمح باستخدام الميكروفون عشان تسجل');
  });
};
$('drawBtn').onclick=function(){alert('الرسم في مرحلته الجاية');};

$('page').addEventListener('pointerdown',function(e){
  startX=e.clientX;startY=e.clientY;swiped=false;
  var el=e.target.closest?e.target.closest('.word'):null;
  if(!el)return;
  longPressed=false;
  pressTimer=setTimeout(function(){longPressed=true;selectWord(el);openBubble(el);},550);
});
$('page').addEventListener('pointerup',function(e){
  clearTimeout(pressTimer);
  if(startX===null)return;
  var dx=e.clientX-startX,dy=e.clientY-startY;
  startX=null;
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){
    swiped=true;
    loadPage(page+(dx>0?1:-1));
  }
});
$('page').addEventListener('pointercancel',function(){clearTimeout(pressTimer);startX=null;});
$('page').addEventListener('click',function(e){
  if(swiped)return;
  var el=e.target.closest?e.target.closest('.word'):null;
  if(!el||longPressed)return;
  selectWord(el);
  if(el.classList.contains('has-note'))openBubble(el);
  else closeBubble();
});
$('page').addEventListener('contextmenu',function(e){e.preventDefault();});

function closeDrawerFn(){
  $('drawer').classList.remove('open');
  $('overlay').classList.remove('open');
}
$('menuBtn').onclick=function(){renderNotes();$('drawer').classList.add('open');$('overlay').classList.add('open');};
$('closeDrawer').onclick=closeDrawerFn;
$('overlay').onclick=closeDrawerFn;
$('closeBubble').onclick=closeBubble;
$('bookmarkBtn').onclick=function(){
  if(!selected){alert('دوس على كلمة الأول');return;}
  saveNote('bookmark','');alert('اتحفظ البوكمارك');
};
$('surahBtn').onclick=function(){alert('فهرس السور في المرحلة الجاية');};
$('rubBtn').onclick=function(){alert('فهرس الأرباع في المرحلة الجاية');};

renderNotes();
loadPage(page);