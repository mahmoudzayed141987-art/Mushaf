(function(){
var panel=document.createElement('div');
panel.style.cssText='position:fixed;inset:0;background:#fffaf0;z-index:50;display:none;overflow:auto;padding:16px';
document.body.appendChild(panel);

function openPanel(title){
  panel.innerHTML='';
  var head=document.createElement('div');
  head.style.cssText='display:flex;justify-content:space-between;align-items:center;margin-bottom:12px';
  var h=document.createElement('h3');
  h.textContent=title;
  h.style.margin='0';
  var close=document.createElement('button');
  close.textContent='إغلاق';
  close.onclick=function(){panel.style.display='none';};
  head.appendChild(h);
  head.appendChild(close);
  panel.appendChild(head);
  panel.style.display='block';
}
function item(text,sub,onclick){
  var div=document.createElement('div');
  div.className='noteItem';
  div.style.cursor='pointer';
  div.textContent=text+(sub?'  •  '+sub:'');
  div.onclick=onclick;
  panel.appendChild(div);
}

document.getElementById('surahBtn').onclick=function(){
  openPanel('فهرس السور');
  var loading=document.createElement('p');
  loading.textContent='جاري تحميل الفهرس...';
  panel.appendChild(loading);
  fetch('https://api.quran.com/api/v4/chapters?language=ar')
    .then(function(r){return r.json();})
    .then(function(data){
      loading.remove();
      data.chapters.forEach(function(ch){
        var name=ch.name_arabic.replace(/^سورة\s+/,'');
        item(ch.id+'. '+name,'صفحة '+ch.pages[0],function(){
          panel.style.display='none';
          loadPage(ch.pages[0]);
        });
      });
    })
    .catch(function(){loading.textContent='مش قادر أوصل للفهرس، اتأكد من النت';});
};

document.getElementById('rubBtn').onclick=function(){
  openPanel('فهرس الأرباع');
  for(var juz=1;juz<=30;juz++){
    (function(j){
      var title=document.createElement('h4');
      title.textContent='الجزء '+j;
      title.style.margin='18px 0 8px';
      panel.appendChild(title);
      for(var r=1;r<=8;r++){
        (function(rr){
          var n=(j-1)*8+rr;
          var hizb=Math.ceil(rr/4);
          var q=((rr-1)%4)+1;
          var names=['بداية الحزب','ربع الحزب','نصف الحزب','ثلاثة أرباع الحزب'];
          item('الربع '+rr,'الحزب '+hizb+' من الجزء • '+names[q-1],function(){
            panel.style.display='none';
            fetch('https://api.quran.com/api/v4/verses/by_rub/'+n+'?fields=page_number&per_page=1')
              .then(function(res){return res.json();})
              .then(function(data){loadPage(data.verses[0].page_number);})
              .catch(function(){alert('مش قادر أوصل للربع ده، اتأكد من النت');});
          });
        })(r);
      }
    })(juz);
  }
};

function addDeleteButtons(){
  var items=document.querySelectorAll('#drawer .noteItem');
  items.forEach(function(div){
    if(div.querySelector('.delNote'))return;
    var btn=document.createElement('button');
    btn.className='delNote';
    btn.textContent='🗑 مسح';
    btn.style.cssText='float:left;background:#b00020;color:#fff;border:none;border-radius:8px;padding:4px 10px';
    btn.onclick=function(e){
      e.stopPropagation();
      if(!confirm('تمسح الملاحظة دي؟'))return;
      var text=div.textContent.replace('🗑 مسح','').trim();
      for(var i=0;i<localStorage.length;i++){
        var key=localStorage.key(i);
        try{
          var val=JSON.parse(localStorage.getItem(key));
          if(Array.isArray(val)){
            var before=val.length;
            val=val.filter(function(note){
              var s=typeof note==='string'?note:JSON.stringify(note);
              return text.indexOf(s)===-1 && s.indexOf(text.split('•')[0].trim())===-1;
            });
            if(val.length!==before)localStorage.setItem(key,JSON.stringify(val));
          }
        }catch(err){}
      }
      div.remove();
    };
    div.appendChild(btn);
  });
}
new MutationObserver(addDeleteButtons).observe(document.body,{childList:true,subtree:true});
addDeleteButtons();
})();