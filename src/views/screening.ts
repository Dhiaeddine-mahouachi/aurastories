import {html} from "../lib/html";
import type {PageCtx} from "./layout";

// Outbound editorial recommendations only. No remote embeds or campaign records.
const films=[
 {art:"water",title:"The Ancient Art of Painting on Water",credit:"Great Big Story",source:"Colossal",url:"https://www.thisiscolossal.com/2020/07/garip-ay-water-paintings/"},
 {art:"wood",title:"Jack Mauch Making a Door with Hand-Roasted Veneer",credit:"Jesse Beecher",source:"Craftsmanship Magazine",url:"https://craftsmanship.net/video/jack-mauch-making-a-door-with-hand-roasted-veneer/"},
 {art:"keys",title:"Miracle in a Box",credit:"John Korty / Bridge Pin Productions",source:"Craftsmanship Magazine",url:"https://craftsmanship.net/video/watch-miracle-in-a-box/"}
];
const copy={
 en:["Beyond AuraStories","Three films about craft. Watch on the publishers’ sites. These independent works are outside the 100 Stories campaign.","In Istanbul, Garip Ay draws on water. Watch the moment one painting becomes another.","Jack Mauch builds a door one strip at a time. Heat gives the wood its changing tones.","What does it take to give a piano its voice back? Step inside a restoration workshop."],
 tr:["AuraStories’in ötesinde","Üç zanaat filmi. Yayıncıların sitelerinde izleyebilirsiniz. Bu bağımsız yapımlar 100 Hikâye kampanyasına dahil değildir.","İstanbul’da Garip Ay suya resim yapıyor. Bir resmin diğerine dönüştüğü anı izleyin.","Jack Mauch bir kapıyı şerit şerit inşa ediyor. Ahşaba tonlarını ısı veriyor.","Bir piyanoya sesini nasıl geri verirsiniz? Bir restorasyon atölyesine girin."],
 ar:["من خارج أورا ستوريز","ثلاثة أفلام عن الحِرف اخترناها لكم على مواقع ناشريها. هذه الأعمال المستقلة خارج حملة ١٠٠ حكاية.","في إسطنبول يرسم غريب آي على الماء. شاهد اللحظة التي تتحول فيها لوحة إلى أخرى.","يصنع جاك ماوخ بابًا شريحة تلو الأخرى. تمنح الحرارة الخشب درجاته اللونية.","كيف يعود للبيانو صوته؟ ادخل ورشة لترميم الآلات الموسيقية."],
 fr:["Au-delà d’AuraStories","Trois films sur les métiers d’art à voir chez leurs éditeurs. Ces œuvres indépendantes sont hors campagne.","À Istanbul, Garip Ay dessine sur l’eau. Observez l’instant où un tableau devient un autre.","Jack Mauch fabrique une porte, lame après lame. La chaleur donne ses nuances au bois.","Comment rendre sa voix à un piano ? Entrez dans un atelier de restauration."]
};
const focus={
 en:["Garip Ay paints on a moving canvas","Istanbul · Short documentary","Watch the film","Illustration","At the wheel","The shape of a bowl","Glass in the flame"],
 fr:["Garip Ay peint sur une toile en mouvement","Istanbul · Court documentaire","Voir le film","Illustration","Au tour de potier","La forme du bol","Le verre à la flamme"],
 tr:["Garip Ay’ın tuvali su","İstanbul · Kısa belgesel","Filmi izle","İllüstrasyon","Çömlekçi çarkında","Kâsenin biçimi","Alevde cam"],
 ar:["غاريب آي يرسم على سطح الماء","إسطنبول · وثائقي قصير","شاهد الفيلم","رسم توضيحي","على دولاب الخزف","شكل الوعاء","الزجاج على اللهب"]
};
function marbling(){
 const palette=["#103433","#f4dfae","#b1402c","#193d49","#619890","#edb454","#0e252b"];
 return html`<svg aria-hidden="true" viewBox="0 0 700 600" preserveAspectRatio="xMidYMid slice">
 <defs><filter id="pigment" x="-10%" y="-10%" width="120%" height="120%">
 <feTurbulence type="fractalNoise" baseFrequency=".004 .006" numOctaves="3" seed="9" result="swirl"/>
 <feDisplacementMap in="SourceGraphic" in2="swirl" scale="155" xChannelSelector="R" yChannelSelector="G"/>
 </filter></defs>
 <g filter="url(#pigment)" transform="rotate(-22 350 300)">
 ${Array.from({length:58},(_,i)=>{
 const y=i*24-430;
 return html`<path fill="${palette[i%7]}" d="M-250 ${y} Q50 ${y-250} 310 ${y+15} T960 ${y-80} V1200 H-250Z"/>`;
 })}
 ${[0,1,2].map(j=>html`<g transform="translate(${170+j*205} ${240+(j%2)*130}) rotate(${25-j*28})">
 ${Array.from({length:10},(_,i)=>html`<ellipse rx="${106-i*10}" ry="${150-i*14}" cy="${i*4}" fill="${palette[(i+j*2)%7]}"/>`)}</g>`)}
 </g></svg>`;
}
export function screening(c:PageCtx){
 const t=copy[c.locale],f=films[0]!,l=focus[c.locale];
 return html`<section class="screening" id="screening" aria-labelledby="screening-title">
 <h2 class="h-lg" id="screening-title">${t[0]}</h2><p>${t[1]}</p>
 <article class="water-feature">
 <figure>${marbling()}<figcaption>${l[3]} · AuraStories</figcaption></figure>
 <div><small>${l[1]}</small><h3>${l[0]}</h3>
 <p dir="ltr" lang="en">${f.title} · ${f.credit}</p>
 <blockquote cite="${f.url}" lang="en" dir="ltr">“While doing ebru, you have control problems because you’re doing something on water”</blockquote>
 <p dir="ltr">Garip Ay · Great Big Story</p>
 <a href="${f.url}" rel="external noreferrer"><span class="publisher">${l[2]} · Colossal ↗</span></a></div>
 </article>
 <ol role="list" start="2">${films.slice(1).map((film,i)=>html`<li><a href="${film.url}" rel="external noreferrer">
 <span aria-hidden="true" class="motif ${film.art}"><b>0${i+2}</b></span>
 <h3 lang="en" dir="ltr">${film.title}</h3><small dir="auto">${film.credit}</small><p>${t[i+3]}</p>
 <span class="publisher" dir="ltr">${film.source} ↗</span></a></li>`)}</ol></section>`;
}
export function shotLabels(c:PageCtx){return focus[c.locale].slice(4)}
