(function(){
var drawer=document.getElementById('drawer');
var overlay=document.getElementById('overlay');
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
  return panel;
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
        item(ch.id+'. '+ch.name_arabic,'صفحة '+ch.pages[0],function(){
          panel.style.display='none';
          loadPage(ch.pages[0]);
        });
      });
    })
    .catch(function(){loading.textContent='مش قادر أوصل للفهرس، اتأكد من النت';});
};

document.getElementById('rubBtn').onclick=function(){
  openPanel('فهرس الأرباع');
  for(var i=1;i<=240;i++){
    (function(n){
      var juz=Math.ceil(n/8);
      var hizb=Math.ceil(n/4);
      var q=((n-1)%4)+1;
      var names=['بداية الحزب','ربع الحزب','نصف الحزب','ثلاثة أرباع الحزب'];
      item('الربع '+n,'الجزء '+juz+' • الحزب '+hizb+' • '+names[q-1],function(){
        panel.style.display='none';
        fetch('https://api.quran.com/api/v4/verses/by_rub/'+n+'?fields=page_number&per_page=1')
          .then(function(r){return r.json();})
          .then(function(data){loadPage(data.verses[0].page_number);})
          .catch(function(){alert('مش قادر أوصل للربع ده، اتأكد من النت');});
      });
    })(i);
  }
};
})();