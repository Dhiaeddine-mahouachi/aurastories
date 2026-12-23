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
export function screening(c:PageCtx){
 const t=copy[c.locale];
 return html`<section class="screening" id="screening" aria-labelledby="screening-title">
 <h2 class="h-lg" id="screening-title">${t[0]}</h2><p>${t[1]}</p>
 <ol role="list">${films.map((f,i)=>html`<li><a href="${f.url}" rel="external noreferrer">
 <span aria-hidden="true" class="motif ${f.art}"><b>0${i+1}</b></span>
 <h3 lang="en" dir="ltr">${f.title}</h3><small dir="auto">${f.credit}</small><p>${t[i+2]}</p>
 <span class="publisher" dir="ltr">${f.source} ↗</span></a></li>`)}</ol></section>`;
}
