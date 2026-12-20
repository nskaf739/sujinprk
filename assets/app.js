/* ===== Settings: change these two values ===== */
var CONFIG={
  price:12,                                   /* price per calendar (EUR) */
  maxQty:10,                                  /* price table goes up to 10 calendars */
  currency:"€",
  paypalMe:"sujinprk", /* the name in your link paypal.me/NAME */
  currencyCode:"EUR",
  endpoint:"/api/order"                              /* Vercel function in /api/order.js */
};
/* DHL shipping at cost, by number of calendars (see Notion "Calendar Pricing & Shipping 2027") */
function shipCost(q){return q<=0?0:q<=2?2.9:q===3?4.19:q<=5?5.19:7.69}
function orderTotal(q,ship){return Math.round((q*CONFIG.price+(ship?shipCost(q):0))*100)/100}
var TOPICS=[
 {id:"art",title:"Art"},
 {id:"shop",title:"Shop"}
];
var ART_GALLERY=["assets/img/art01.jpg","assets/img/art02.jpg","assets/img/art03.jpg","assets/img/art04.jpg","assets/img/art05.jpg","assets/img/art06.jpg","assets/img/art07.jpg","assets/img/art08.jpg","assets/img/art09.jpg","assets/img/art10.jpg","assets/img/art11.jpg","assets/img/art12.jpg"];
var ORG_GALLERY=["assets/img/org01.jpg","assets/img/org02.jpg","assets/img/org03.jpg"];
var NEW_GALLERY=["assets/img/series02-04.jpg","assets/img/series02-01.jpg","assets/img/series02-02.jpg","assets/img/series02-03.jpg"];
var NEW_INFO=[{title:"Pas de Deux",date:"December 2026",notes:"",page:"pas-de-deux"},{title:"",date:"November 2026",notes:""},{title:"",date:"November 2026",notes:""},{title:"",date:"November 2026",notes:""}];
/* ===== Painting pages: one entry per painting that has its own page (opens from the gallery at #art/<slug>) ===== */
var ARTWORKS={
 "pas-de-deux":{src:"assets/img/series02-04.jpg",series:"Series 02 \u2013 Ambiguity of Awareness",title:"Pas de Deux",date:"December 2026",
  poemTitle:"Pas de Deux",poemDate:"2026. Dec 20",exactLines:true,
  poem:[["Two birds,", "two souls, ", "two forces", "competing ideals from different sources? ", "Are they fighting or dancing,", "competing or balancing ", "each other.", "Each bird appears as the other's opponent.", "But to the eye of a beholder, they're components", "of a duet,", "a gorgeous pas de deux."], ["Three lines", "each of them intertwines", "with another.", "Each line following their trajectory", "But for a fleeting moment", "when they intersect,", "they share the same coordinate.", "So each others company", "turns into a star-studded harmony."], ["And in the midst of it all,", "between scribbles and walls,", "there's a silence, holding it all."]]}
};
var ART_INFO=[{title:"Elephant",date:"October 04, 2026",notes:""},{title:"Red horse and iris",date:"April 10, 2026",notes:""},{title:"Two birds",date:"May 19, 2026",notes:""},{title:"Fish",date:"June 17, 2026",notes:""},{title:"Black cat",date:"June 17, 2026",notes:""},{title:"Blue moon",date:"June 17, 2026",notes:""},{title:"Duck",date:"June 24, 2026",notes:""},{title:"Butterfly",date:"July 10, 2026",notes:""},{title:"Bug",date:"July 11, 2026",notes:""},{title:"Tiger",date:"July 22, 2026",notes:""},{title:"Hill",date:"August 09, 2026",notes:""},{title:"Swans' dance",date:"August 09, 2026",notes:""}];
var CAL_GALLERY=["assets/img/cal08.jpg","assets/img/cal10.jpg","assets/img/cal01.jpg","assets/img/cal02.jpg","assets/img/cal03.jpg","assets/img/cal04.jpg","assets/img/cal09.jpg","assets/img/cal05.jpg","assets/img/cal06.jpg"];
var CAL_INFO=[{title:"The cover",notes:"Year 2027 \u2013 Edition 01."},{title:"The letter",notes:"A note printed inside the calendar."},{title:"October on the wall",notes:"The tiger spread, hanging."},{title:"September on the wall",notes:"The beetle spread, hanging."},{title:"Spiral binding",notes:"Wire-o binding with a hanging notch."},{title:"November",notes:"The elephant, seen from the side."},{title:"March",notes:"The red horse and iris."},{title:"October on the desk",notes:"Lays flat next to your coffee."},{title:"September by the lamp",notes:"The beetle spread on a shelf."}];
var MORE_GALLERY=["assets/img/more01.jpg","assets/img/more02.jpg","assets/img/more03.jpg"];
var MORE_INFO=[{title:"",date:"",notes:""},{title:"",date:"",notes:""},{title:"",date:"",notes:""}];
var ORG_INFO=[{title:"",date:"",notes:""},{title:"",date:"",notes:""},{title:"",date:"",notes:""}];
function esc(x){return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;")}
function calfig(src,info,alt){return '<figure><img src="'+src+'" alt="'+alt+'" loading="lazy"><figcaption class="type"><span>'+esc(info.title)+'</span><span>'+esc(info.notes)+'</span></figcaption></figure>'}
function fig(src,info,alt){info=info||{};function v(k){return info[k]&&String(info[k]).trim()?esc(info[k]):"-"}
  var im='<img src="'+src+'" alt="'+alt+'" loading="lazy">';
  if(info.page)im='<a class="artlink" href="#art/'+info.page+'" aria-label="Open '+esc(info.title||alt)+'">'+im+'<span class="more type">Find out more</span></a>';
  return '<figure>'+im+'<figcaption class="type"><span>Title: '+v("title")+'</span><span>Date: '+v("date")+'</span><span>Notes: '+v("notes")+'</span></figcaption></figure>'}

/* ===== Rendering ===== */
var app=document.getElementById("app"),chips=document.getElementById("chips"),first=true,lastOrder=null;
function topic(id){return TOPICS.filter(function(t){return t.id===id})[0]}
function payUrl(t){return 'https://www.paypal.me/'+encodeURIComponent(CONFIG.paypalMe)+'/'+(Math.round(t*100)/100).toFixed(2).replace(/\.00$/,'')+CONFIG.currencyCode}
function money(n){return CONFIG.currency+(Math.round(n*100)/100).toFixed(2).replace(/\.00$/,"")}
var STONE="assets/img/stone.webp";
var STUDIO="assets/img/hero-cover.jpg";
var DROPS={1:"assets/img/drop1.webp",2:"assets/img/drop2.webp"};
function renderChips(cur){
  chips.innerHTML=TOPICS.map(function(t,i){
    return '<a class="drop" href="#'+t.id+'"'+(t.id===cur?' aria-current="page"':'')+'><span class="gem"><img src="'+DROPS[i+1]+'" alt=""></span><span class="lbl">'+t.title+'</span></a>';
  }).join("");
}
function stone(){return '<img class="stone" src="'+STONE+'" alt="">'}

function home(){
    app.innerHTML='<div class="home-split">'+
  '<section class="sec soon"><div class="wrap">'+(window.HIYA_SVG||'<img class="hiya" src="assets/img/hiya-handwriting.png" alt="hiya! 안녕." width="1122" height="409">')+'</div></section>'+
  '<section class="sec news"><div class="wrap"><img class="hotnews" src="assets/img/hot-news.png" alt="hot news" width="1486" height="341">'+
    '<div class="notes">'+
      '<article class="news-item"><a class="news-link" href="#art/pas-de-deux"><h3 class="hand-bold">NEW PAINTING WITH POEM: Pas de deux</h3></a></article>'+
      '<article class="news-item"><a class="news-link" href="#shop"><h3 class="hand-bold">Calendar order available now</h3></a></article>'+
    '</div></div></section>'+
  '</div>';
}

function art(){
  app.innerHTML='<div><section class="sub"><div class="wrap">'+
    '<div class="crumb type"><a href="#home">Home</a><span>/</span><span>Art</span></div>'+
    '<div class="titlerow"><h1><mark>Art</mark></h1></div>'+
    '<p class="lead" style="margin-top:14px">Hiya, thanks for visiting my gallery!</p></div></section>'+
  '<section class="sec"><div class="wrap"><p class="type galcap">Series 01 \u2013 Year of 2027</p><div class="gallery">'+ART_GALLERY.map(function(src,n){return fig(src,ART_INFO[n],"Artwork "+(n+1))}).join("")+'</div></div></section>'+
  '<section class="sec" id="series02"><div class="wrap"><p class="type galcap">Series 02 \u2013 Ambiguity of Awareness</p><div class="gallery">'+NEW_GALLERY.map(function(src,n){return fig(src,NEW_INFO[n],"New artwork "+(n+1))}).join("")+'</div></div></section>'+
  '<section class="sec"><div class="wrap"><p class="type galcap">Series 03 \u2013 Organic</p><div class="gallery land more">'+MORE_GALLERY.map(function(src,n){return fig(src,MORE_INFO[n],"Painting "+(n+1))}).join("")+'</div></div></section>'+
  /* Organic row hidden for now: add it back here with ORG_GALLERY/ORG_INFO */
  '<section class="sec"><div class="wrap"><a class="pill" href="#shop">Visit shop</a></div></section>'+
  stone()+'</div>';
}

/* ===== Single painting page: poem on the left, big painting on the right ===== */
function artwork(slug){
  var a=ARTWORKS[slug]; if(!a){location.hash="#art";return false}
  var poem=a.poem.map(function(st){return '<p>'+st.map(esc).join('<br>')+'</p>'}).join('');
  /* layout: left = painting, then title + date, then back button; right = white card with poem/notes. No chrome stone on art subpages. */
  app.innerHTML='<div><section class="sub tight"><div class="wrap">'+
    '<div class="crumb type"><a href="#home">Home</a><span>/</span><a href="#art">Art</a><span>/</span><span>'+esc(a.title)+'</span></div>'+
    '</div></section>'+
  '<section class="sec"><div class="wrap aw-grid">'+
    '<div class="aw-art"><img class="aw-img" src="'+a.src+'" alt="'+esc(a.title)+', painting by Sujin Park">'+
      '<div class="aw-info type"><span>Title: '+esc(a.title)+'</span><span>Date: '+esc(a.date)+'</span></div>'+
      '<a class="btn line aw-back" href="#art" data-back="series02">\u2190 Back to gallery</a></div>'+
    '<div class="aw-poem"><article class="letter sheet poem'+(a.exactLines?' exact':'')+'"><h2 class="poem-title">'+esc(a.poemTitle)+'</h2><p class="poem-date">'+esc(a.poemDate)+'</p>'+poem+'</article></div>'+
  '</div></section></div>';
  lightbox(app.querySelectorAll(".aw-img"));
  return true;
}

/* ===== image viewer: click a photo to see it bigger, with close (x) and back/forward arrows ===== */
function lightbox(imgs){
  var list=Array.prototype.slice.call(imgs); if(!list.length) return;
  var idx=0, box=null, lastFocus=null, startX=null;
  function cap(i){var fc=list[i].parentNode&&list[i].parentNode.querySelector&&list[i].parentNode.querySelector("figcaption");
    return fc?Array.prototype.map.call(fc.children,function(c){return c.textContent}).filter(Boolean).join(" \u2013 "):list[i].alt}
  function show(i){idx=(i+list.length)%list.length;
    var im=box.querySelector(".lb-img");im.src=list[idx].currentSrc||list[idx].src;im.alt=list[idx].alt;
    box.querySelector(".lb-cap").textContent=cap(idx);
    box.querySelector(".lb-count").textContent=(idx+1)+" / "+list.length}
  function close(){if(!box)return;document.removeEventListener("keydown",key);document.body.style.overflow="";box.remove();box=null;if(lastFocus&&lastFocus.focus)lastFocus.focus()}
  function key(e){if(e.key==="Escape")close();else if(e.key==="ArrowLeft")show(idx-1);else if(e.key==="ArrowRight")show(idx+1)}
  function open(i){
    lastFocus=document.activeElement;
    box=document.createElement("div");box.className="lb";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label","Photo viewer");
    box.innerHTML='<button class="lb-x" aria-label="Close">\u00d7</button><button class="lb-nav lb-prev" aria-label="Previous photo">\u2039</button><figure class="lb-fig"><img class="lb-img" alt=""><figcaption class="lb-cap type"></figcaption></figure><button class="lb-nav lb-next" aria-label="Next photo">\u203a</button><div class="lb-count type"></div>';
    document.body.appendChild(box);document.body.style.overflow="hidden";
    box.querySelector(".lb-x").addEventListener("click",close);
    box.querySelector(".lb-prev").addEventListener("click",function(e){e.stopPropagation();show(idx-1)});
    box.querySelector(".lb-next").addEventListener("click",function(e){e.stopPropagation();show(idx+1)});
    box.addEventListener("click",function(e){if(e.target===box||e.target.classList.contains("lb-fig"))close()});
    box.addEventListener("touchstart",function(e){startX=e.touches[0].clientX},{passive:true});
    box.addEventListener("touchend",function(e){if(startX===null)return;var d=e.changedTouches[0].clientX-startX;startX=null;if(Math.abs(d)>50)show(idx+(d<0?1:-1))});
    document.addEventListener("keydown",key);
    show(i);box.querySelector(".lb-x").focus();
  }
  list.forEach(function(im,i){im.style.cursor="zoom-in";im.setAttribute("tabindex","0");im.setAttribute("role","button");
    im.addEventListener("click",function(){open(i)});
    im.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();open(i)}})});
}

function orderPage(){
  app.innerHTML='<div><section class="sub tight"><div class="wrap">'+
    '<div class="crumb type"><a href="#home">Home</a><span>/</span><span>Shop</span></div>'+
    '</div></section>'+
  '<section class="hero shop"><div class="wrap shop-grid"><div class="shop-left">'+
    '<p class="type" style="color:var(--muted);margin-bottom:20px">Series 01 \u2013 Year of 2027</p>'+
    '<h1>Art <mark>calendar</mark></h1>'+
    '<p class="lead"><strong>Twelve paintings, one calendar for 2027.</strong> Every page is one of my own paintings. Order yours, then have it shipped to your home or get it from me in person.</p>'+
    '<img class="studio shop-main" src="'+STUDIO+'" alt="The art calendar 2027 on a window sill">'+
    '<div class="gallery shop-gal">'+CAL_GALLERY.map(function(src,n){return calfig(src,CAL_INFO[n],"Calendar photo "+(n+1))}).join("")+'</div>'+
  '</div>'+
  '<div class="shop-right"><form class="order sheet" id="orderform" novalidate>'+
    '<div class="row2"><div class="field"><label for="f-first">First name</label><input type="text" id="f-first" name="first" autocomplete="given-name" required></div>'+
    '<div class="field"><label for="f-last">Last name</label><input type="text" id="f-last" name="last" autocomplete="family-name" required></div></div>'+
    '<div class="field"><label for="f-mail">Email</label><input type="email" id="f-mail" name="email" autocomplete="email" required></div>'+
    '<div class="field"><label for="f-qty">Quantity</label><input type="number" id="f-qty" name="qty" min="1" max="10" step="1" value="1" inputmode="numeric" required></div>'+
    '<fieldset class="field"><legend>Delivery</legend><div class="choices">'+
      '<label class="choice"><input type="radio" name="delivery" value="Receive it in person" checked><span class="ck"></span><span>Receive it in person<small>I\'ll hand it to you when we meet</small></span></label>'+
'<label class="choice"><input type="radio" name="delivery" value="Shipping to my home"><span class="ck"></span><span>Ship it to my home</span></label>'+
    '</div></fieldset>'+
    '<div id="addrbox"><div class="row2 r-street"><div class="field"><label for="f-street">Street</label><input type="text" id="f-street" name="street" autocomplete="address-line1"></div>'+
    '<div class="field"><label for="f-nr">House number</label><input type="text" id="f-nr" name="nr" autocomplete="off"></div></div>'+
    '<div class="row2 r-city"><div class="field"><label for="f-zip">Postcode</label><input type="text" id="f-zip" name="zip" autocomplete="postal-code" inputmode="numeric"></div>'+
    '<div class="field"><label for="f-city">City</label><input type="text" id="f-city" name="city" autocomplete="address-level2"></div></div>'+
    '<div class="field"><label for="f-country">Country</label><input type="text" id="f-country" name="country" autocomplete="country-name"></div></div>'+
    '<div class="total"><span class="type calc" id="calc"></span><span class="sum" id="sum"></span></div>'+
    '<div class="err" id="err" role="alert"></div>'+
    '<div class="formact"><button class="pill" type="submit">Place order</button><span class="type" style="color:var(--muted)">You pay after ordering.</span></div>'+
  '</form></div>'+
  '</div></section>'+

  '<section class="sec"><div class="wrap"><article class="letter sheet"><p class="type lh">Dear friend,</p>'+
    '<p>This series explores art as a way of navigating emotional uncertainty. When emotions resist clear naming or expression, visual language can give form to the intangible.</p>'+
    '<p>Through animals and abstract, graphic elements, emotions are translated into symbolic representations. What is difficult to articulate becomes perceptible, opening a space for reflection and understanding.</p>'+
    '<p class="type lh">Beauty lies in contrast and ambiguity.</p>'+
    '<p>This edition explores how emotions can become tangible without losing their complexity or having the goal to resolve their ambiguity. By balancing detailed perception with abstract form, the compositions invite you to embrace ambiguity as an essential part of that complexity, rather than searching for a definitive interpretation.</p>'+
    '<p class="lh sign">\u2013 Love, Sujin</p>'+
  '</article></div></section>'+
  '<section class="sec" style="padding-top:0"><div class="wrap"><div class="specs"><p class="type galcap">Product details</p><ul class="type">'+
    '<li>300 gsm high-quality matte print (metal spiral, Wire-O binding)</li>'+
    '<li>Spiral colour: black</li>'+
    '<li>Width: 21.0 cm \u00d7 height: 14.8 cm</li>'+
    '<li>Monthly calendar, 15 sheets (12 months + 2 cover sheets + 1 closing sheet)</li>'+
  '</ul></div></div></section>'+
  '<section class="sec" style="padding-top:0"><div class="wrap"><div class="actions"><a class="btn line" href="#art">See all paintings included in this calendar</a></div></div></section>'+
  stone()+'</div>';
  var f=document.getElementById("orderform");
  lightbox(app.querySelectorAll(".shop-main,.shop-gal img"));
  var go=app.querySelector("[data-go]");
  if(go)go.addEventListener("click",function(e){e.preventDefault();f.scrollIntoView({behavior:"smooth",block:"start"})});
  function upd(){
    var q=Math.max(0,Math.floor(Number(f.qty.value))||0);
    var sh=f.delivery.value==="Shipping to my home";
    document.getElementById("calc").textContent=q+" × "+money(CONFIG.price)+(sh&&q>0?" + shipping "+money(shipCost(q)):"");
    document.getElementById("sum").textContent=money(orderTotal(q,sh));
    var ship=f.delivery.value==="Shipping to my home";
    document.getElementById("addrbox").hidden=!ship;
    ['street','nr','zip','city','country'].forEach(function(k){f[k].required=ship});
  }
  f.addEventListener("input",upd);f.addEventListener("change",upd);upd();
  f.addEventListener("submit",function(e){
    e.preventDefault();
    var err=document.getElementById("err"),q=Math.floor(Number(f.qty.value)),ship=f.delivery.value==="Shipping to my home";
    var addrOk=!ship||['street','nr','zip','city','country'].every(function(k){return f[k].value.trim()});
    var m=!(f.first.value.trim()&&f.last.value.trim())?"Please enter your first and last name.":!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim())?"Please enter a valid email.":!(q>=1&&q<=CONFIG.maxQty)?"Quantity must be between 1 and "+CONFIG.maxQty+". For larger orders, please write to sujin.park@gmx.de.":!addrOk?"Please fill in all address fields.":"";
    if(m){err.textContent=m;return}
    err.textContent="";
    var o={first:f.first.value.trim(),last:f.last.value.trim(),name:f.first.value.trim()+" "+f.last.value.trim(),email:f.email.value.trim(),qty:q,delivery:f.delivery.value,address:ship?(f.street.value.trim()+" "+f.nr.value.trim()+", "+f.zip.value.trim()+" "+f.city.value.trim()+", "+f.country.value.trim()):"",street:f.street.value.trim(),nr:f.nr.value.trim(),zip:f.zip.value.trim(),city:f.city.value.trim(),country:f.country.value.trim(),shipping:ship?shipCost(q):0,total:orderTotal(q,ship),date:new Date().toISOString().slice(0,10)};
    var btn=f.querySelector("button");btn.disabled=true;
    function done(){lastOrder=o;location.hash="#thanks"}
    if(!CONFIG.endpoint){done();return}
    fetch(CONFIG.endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(o)})
      .then(function(r){if(!r.ok)throw 0;done()})
      .catch(function(){btn.disabled=false;err.textContent="Sorry, your order could not be sent. Please try again or write to sujin.park@gmx.de."});
  });
}

function thanks(){
  var o=lastOrder;
  if(!o){location.hash="#shop";return}
  app.innerHTML='<div><section class="sub"><div class="wrap">'+
    '<div class="crumb type"><a href="#home">Home</a><span>/</span><span>Thank you</span></div></div></section>'+
  '<section class="sec"><div class="wrap"><div class="thanks sheet"><h2>Thank you, '+esc(o.first)+'!</h2>'+
    '<p class="lead" style="margin-top:0">Your order is noted. One more step to make it final:</p>'+
    '<ol><li>Pay <strong>'+money(o.total)+'</strong> via PayPal.</li><li>I confirm your order by email once the payment has arrived.</li></ol>'+
    '<div class="recap type"><span>'+o.qty+' × Art calendar 2027</span><span>'+esc(o.delivery==='Shipping to my home'?'Ship it to my home':o.delivery)+'</span>'+(o.address?'<span>'+esc(o.address).replace(/\n/g,", ")+'</span>':'')+(o.shipping?'<span>Shipping: '+money(o.shipping)+'</span>':'')+'<span>Total: '+money(o.total)+'</span></div>'+
    '<div class="actions"><a class="pill" href="'+esc(payUrl(o.total))+'" target="_blank" rel="noopener">Pay with PayPal</a></div>'+
    '<p class="hint">I will confirm your order by email to '+esc(o.email)+'.<br><br>Questions? sujin.park@gmx.de</p>'+
  '</div></div></section>'+stone()+'</div>';
}

function route(){
  var h=(location.hash||"").replace("#","");
  var back=returnTo;returnTo=null;
  if(h==="art"){art();renderChips("art")}
  else if(h.indexOf("art/")===0){if(!artwork(h.slice(4)))return;renderChips("art");var aw=ARTWORKS[h.slice(4)];document.title=aw.title+" | sujinprk"}
  else if(h==="shop"||h==="order"){orderPage();renderChips("shop")}
  else if(h==="thanks"){thanks();renderChips("")}
  else{home();renderChips("")}
  if(h.indexOf("art/")!==0)document.title=({art:"Art | sujinprk",shop:"Shop | sujinprk",order:"Shop | sujinprk",thanks:"Thank you | sujinprk"})[h]||"sujinprk";
  window.scrollTo(0,0);
  var tgt=h==="art"&&back&&document.getElementById(back);if(tgt)tgt.scrollIntoView();
  if(!first){app.classList.remove("flip");void app.offsetWidth;app.classList.add("flip")}
  first=false;
}
document.addEventListener("wheel",function(e){
  var g=e.target.closest&&e.target.closest(".gallery"); if(!g||Math.abs(e.deltaY)<=Math.abs(e.deltaX)) return;
  var max=g.scrollWidth-g.clientWidth, x=g.scrollLeft;
  if((e.deltaY>0&&x<max-1)||(e.deltaY<0&&x>1)){e.preventDefault();g.scrollLeft=x+e.deltaY}
},{passive:false});
var returnTo=null;
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-back]");if(b)returnTo=b.getAttribute("data-back")});
window.addEventListener("hashchange",route);
route();
