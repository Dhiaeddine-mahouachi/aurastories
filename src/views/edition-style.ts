export const editionStyle = `/* R22. Public edition, shared application and archive treatments. */
:root {
  --edition-ink:#0b1712;
  --edition-paper:#f6f3e9;
  --edition-forest:#143c2d;
  --edition-mark:#e1e100;
  --edition-gap:clamp(20px,4vw,64px);
  --edition-line:1px solid #143c2d42;
}
body:is(.home,.apply-body,:has(.archive-grid,.archive-search,.edition-paths,.story-opening)){
  --forest:var(--edition-forest);--obsidian:var(--edition-ink);--ivory:var(--edition-paper);
  --aura:var(--edition-mark);--amber:var(--edition-mark);--sage:#c6d9cc;
}
:is(.home,.apply-body) .btn-accent,.edition-paths .btn-accent,.archive-search .btn-accent{
  background:var(--edition-mark);color:var(--edition-ink)
}
:is(.home,.apply-body,.edition-paths,.archive-search) .btn-accent:hover{background:#f3f35e}
:is(.home,.apply-body,.edition-paths,.archive-search) .btn:active{box-shadow:inset 0 0 0 3px currentColor}
.home .premiere .display{font-size:clamp(2rem,6.5vw,8.8rem);max-width:16ch;line-height:1.08}
.home .premiere em{color:var(--edition-paper);font-size:1.22em}
.home .premiere .lede{max-width:45ch;text-wrap:pretty}
.home .premiere .eyebrow{color:var(--edition-mark)}
.home .hero-copy .cta-row{max-width:610px;gap:12px 22px;flex-wrap:wrap}
.home .hero-copy .btn-text{min-height:44px;display:inline-flex;align-items:center}
.edition-faq{margin-block:22px;max-width:64ch}
.edition-faq summary{cursor:pointer;padding-block:14px;border-top:1px solid #ffffff55;font-weight:600}
.home .premiere .hero-copy{padding-block:clamp(110px,16svh,200px) 42px}
.home .hero-foot .credit{color:var(--edition-paper)}
.edition-paths{display:grid;gap:var(--edition-gap);margin-block:var(--edition-gap);grid-template-columns:repeat(2,minmax(0,1fr))}
.edition-paths article{display:flex;flex-direction:column;align-items:start;gap:20px}
.edition-paths p{max-width:48ch;margin:0 0 auto}
.edition-paths picture,.edition-paths img,.archive-grid img{width:100%;aspect-ratio:16/9;object-fit:cover;height:auto;display:block}
.edition-paths+.cta-row{padding-top:22px;border-top:var(--edition-line);justify-content:space-between}
.edition-paths+.cta-row a,.edition-back{display:inline-flex;align-items:center;min-height:44px;gap:12px}
.edition-back{color:var(--edition-forest);font-size:.925rem;font-weight:600;margin-bottom:18px;text-underline-offset:5px}
.edition-note{padding-inline-start:18px;border-inline-start:3px solid var(--edition-forest);max-width:52ch;margin-block:24px}
.apply-form{counter-reset:part}
.apply-form>.fstep{counter-increment:part;border-top:var(--edition-line);padding-top:16px;min-width:0}
.apply-form>.fstep>legend::before{content:counter(part,decimal-leading-zero);font:600 .875rem var(--f-ui);background:var(--edition-forest);color:white;width:38px;height:38px;display:grid;place-items:center;outline:none;flex:none}
.apply-form :is(input,select,textarea){scroll-margin-block:104px}
.archive-grid a{background:var(--edition-ink);border-color:#92aa9e;justify-content:flex-start}
.archive-grid a:is(:hover,:focus-visible){background:var(--edition-forest)}
.archive-grid a>span{margin-top:auto;color:var(--edition-mark)}
.archive-grid .archive-meta{color:#c6d9cc}
@media(min-width:861px){.home .paths{grid-template-columns:1fr 1fr}}
@media(min-width:901px){.archive-grid li:first-child:has(img){grid-column:span 2}}
@media(max-width:760px){
  .edition-paths{grid-template-columns:1fr;gap:40px}
  .home .premiere .display{font-size:clamp(2rem,10.7vw,4rem)}
  .home .hero-copy .cta-row{gap:8px 18px}
  .home .hero-copy .cta-row .btn{width:100%}
  .home .premiere .hero-copy{padding-block:132px 16px}
}
/* R23 */
:root{--sheet:#f6f3e9;--ink-strong:#0b1712;--sheet-muted:#45594d;--ink-muted:#c6d9cc;--sheet-rule:#86988e;--focus-outer:#08130f;--focus-inner:#fff;--frame-radius:6px;--frame-shadow:0 12px 32px #0b17121a}
:where(main,footer) :is(a,button,summary,input,textarea,select,[tabindex]):focus-visible,.adm :focus-visible{
 outline:3px solid var(--focus-inner);outline-offset:2px;box-shadow:0 0 0 7px var(--focus-outer)
}
main :is(h1,h2,h3,[id],a,button,input,select,textarea){scroll-margin-block:100px}
body :is(.btn,button,summary){min-height:44px}
body .btn{max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:center}
body .btn:disabled,body button:disabled{cursor:not-allowed;opacity:.7}
body [aria-busy=true]{cursor:progress}
body :is(.btn,button):active{box-shadow:inset 0 0 0 2px currentColor}
body .btn-accent:enabled:hover,body a.btn-accent:hover{color:#0b1712;background:#f3f35e}
.resource{padding-block-start:clamp(128px,15vw,210px);min-height:78svh}
.resource h1,.resource p,.resource ul,.resource .btn{margin-block:24px}
.resource .measure{max-width:60ch}
.city-index,.share-row,.review-links{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin-block:26px}
.city-index a,.review-links a{display:inline-flex;align-items:center;gap:10px;padding:10px 15px;min-height:44px;border:1px solid currentColor;border-radius:var(--frame-radius);overflow-wrap:anywhere}
.city-index a[aria-current],.review-links a[aria-current]{background:var(--edition-mark);color:var(--ink-strong)}
.city-index svg{width:18px;height:18px}
.share-row{max-width:760px;align-items:end}
.share-row label{display:grid;gap:10px;min-width:0;flex:1 1 290px}
.share-row input{background:#fff;color:var(--ink-strong);width:100%;min-width:0;padding:12px;border-radius:var(--frame-radius);border:1px solid var(--sheet-rule);font:inherit}
.share-row [hidden],.portfolio-desk img[hidden]{display:none}
.archive-copy{display:grid;gap:14px}
.archive-copy .tag{justify-self:start}
.archive-grid .archive-item{overflow-wrap:anywhere}
.card-hook{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.story-opening h1{max-width:20ch;text-wrap:balance;overflow-wrap:anywhere}
.editorial-film .film-frame video{width:100%;max-height:78svh;background:#050907;object-fit:contain}
.editorial-chapter blockquote footer{font:500 1rem/1.6 var(--f-ui);margin-top:1.2rem}
.edition-faq summary{min-height:48px}
.edition-faq p{padding:12px 0 22px}
.apply-form .hint{color:var(--sheet-muted)}
.apply-form :is(input,textarea,select)[aria-invalid=true]{border-color:#a72921}
.portfolio-desk img{max-width:100%;object-fit:contain}
.workspace-shell,.workspace-overview,.workspace-shell article,.brief-summary,.next-actions{min-width:0;overflow-wrap:anywhere}
.workspace-shell .next-actions{padding:20px;border-inline-start:4px solid var(--edition-mark);background:var(--edition-forest);color:var(--sheet);margin-block:20px}
.workspace-shell .next-actions a{display:block;min-height:44px;padding-block:12px;color:var(--sheet);border-top:1px solid #ffffff54}
.brief-summary{background:var(--ink-strong);color:var(--sheet);padding:clamp(16px,3vw,32px);border-radius:var(--frame-radius);margin:22px 0}
.brief-summary p{color:var(--sheet);max-width:66ch;line-height:1.65}
.brief-summary b,.workspace-shell .payment-state{color:#e1e100}
.payment-state{background:var(--ink-strong);padding:14px 18px}
.admin-skip{position:fixed;inset-block-start:-200px;padding:14px;background:white;color:#123427;z-index:90}
.admin-skip:focus{inset:12px auto auto 12px}
.adm .adm-main,.adm .panel,.adm .filters{min-width:0;overflow-wrap:anywhere}
.adm .table-wrap{max-width:100%;overflow:auto;overscroll-behavior-inline:contain;max-height:72vh}
.adm .table-wrap th{position:sticky;top:0;z-index:1;background:var(--edition-forest);color:var(--sheet)}
.adm .table-wrap td{vertical-align:top;min-width:100px;overflow-wrap:anywhere}
.adm .table-wrap tr:focus-within{outline:2px solid currentColor;outline-offset:-3px}
.adm :is(.table-wrap,.pager,.filters) a{display:inline-flex;min-height:44px;align-items:center}
.adm .filters{gap:14px;align-items:end;flex-wrap:wrap}
.adm .filters :is(input,select){min-height:44px}
.adm .panel{box-shadow:var(--frame-shadow);border-radius:var(--frame-radius)}
.adm .panel fieldset{min-width:0;margin-block:18px;padding:14px}
@media(max-width:680px){
 .adm .filters{display:grid;grid-template-columns:minmax(0,1fr)}
 .adm .panel .two{grid-template-columns:minmax(0,1fr)}
 .adm .filters>*{min-width:0}
 .workspace-shell :is(input:not([type=checkbox]),select,textarea),.apply-form :is(input,textarea,select){max-width:100%;font-size:16px}
 .city-index a,.share-row button{max-width:100%}
 .workspace-shell .project-steps{flex-wrap:wrap}
 .share-row button{width:100%}
}
@media(prefers-reduced-motion:reduce){.hero-in .hero-copy>*{animation:none!important}}
.ch-obsidian .lede,.ch-forest .lede,.resource .lede,.editorial-film .story-opening .lede{color:var(--sheet)}
.screening{margin-block:clamp(40px,6vw,100px) 12px;padding-block-start:36px;border-top:1px solid #ffffff55;color:var(--sheet)}
.screening>p{max-width:60ch;line-height:1.65;color:var(--ink-muted);margin-block:14px 36px}
.screening ol{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,3vw,48px);list-style:none;padding:0}
.screening a{display:flex;flex-direction:column;align-items:start;gap:12px;height:100%;text-decoration:none;color:inherit}
.screening h3{font:600 clamp(1.4rem,2.1vw,2.4rem)/1.14 var(--f-display);letter-spacing:-.035em;text-wrap:balance;overflow-wrap:anywhere}
.screening p{color:var(--ink-muted);line-height:1.55}
.screening small{font-size:1rem}
.screening .publisher{margin-top:auto;padding-block:14px;color:var(--edition-mark);font-weight:600}
.screening a:is(:hover,:focus-visible) .publisher{text-decoration:underline;text-underline-offset:5px}
.motif{position:relative;display:block;width:100%;aspect-ratio:2.25;overflow:hidden;background:#264239;margin-block-end:12px}
.motif b{position:absolute;inset:16px auto auto 16px;background:var(--ink-strong);color:white;padding:6px 10px;font:600 14px var(--f-ui)}
.motif.water{background:repeating-radial-gradient(ellipse 57% 118% at 67% 119%,#8ac4b4 0 5%,#285d57 6% 9%,#042f30 10% 19%,#eee4c2 20% 21%,#196853 22% 28%)}
.motif.wood{background:repeating-linear-gradient(117deg,#54291a 0 12px,#b96136 13px 26px,#e9ac74 27px 30px,#70321d 31px 42px,#d8924e 43px 62px)}
.motif.keys{background:repeating-linear-gradient(90deg,transparent 0 23px,#14201e 23px 42px,transparent 42px 56px,#14201e 56px 75px,transparent 75px 102px) 0 0/100% 66% no-repeat,repeating-linear-gradient(90deg,#e9e3d3 0 32px,#373c37 32px 34px)}
@media(max-width:760px){.screening ol{grid-template-columns:1fr}.screening li+li{margin-top:18px}}
@media(max-width:420px){
 .site-header .hdr{padding-inline:10px}
 .site-header .brand-word{font-size:1rem}
 .site-header .eco-pop{position:fixed;inset:72px 10px auto;width:auto}
 .legal .prose,.apply-main,.apply-body .apply-aside,.apply-body .fstep{overflow-wrap:anywhere;min-width:0}
}
.site-header details:not([open])>.pop,.site-header details:not([open])>.mobile-sheet{display:none}
@media(max-width:480px){
 .site-header .lang .pop{position:fixed;inset:72px 10px auto;width:auto;max-height:calc(100dvh - 90px);overflow:auto}
 .site-header .eco .pop{max-height:calc(100dvh - 90px);overflow:auto}
}

.rushes{display:grid;grid-template-columns:2fr 3fr;align-items:start;gap:6vw}
.rushes .director{position:sticky;top:17vh}
.director .h-xl{font-size:clamp(2.3rem,4vw,5rem);text-wrap:balance}
.director .lede{margin:1.3em 0}
.take{margin:0 0 7vh;color:#faf5e9}
.take>div{position:relative;overflow:hidden;aspect-ratio:1.94;background:#10120f}
.take picture,.take img{display:block;width:100%;height:100%;object-fit:cover}
.take span,.take small{font:12px monospace;letter-spacing:.09em;color:#eeeada}
.take span{position:absolute;top:6%;left:4%;padding:6px 10px;background:#080d0bd9;border-left:2px solid #e1e100}
.take figcaption{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 0;border-bottom:1px solid #ffffff45}
.take b{font:400 clamp(1.1rem,2vw,2rem) var(--f-serif)}
.rushes .credit{color:#cccfc5}
@media(max-width:850px),(max-height:630px){.rushes{grid-template-columns:1fr;gap:40px}.rushes .director{position:static}.take>div{aspect-ratio:1.35}}
@media(prefers-reduced-motion:no-preference){
.hero-editorial img{animation:establish 4s ease-out both}
@keyframes establish{from{scale:1.09}to{scale:1.01}}
.hero-editorial{translate:0 var(--lift,0px);scale:var(--zoom,1)}
.take>div{clip-path:inset(0 var(--crop,0%) 0 0)}
.take img,.duo-img img{scale:var(--zoom,1.01)}
.take>div:after{content:"";position:absolute;bottom:0;left:0;height:2px;background:#e1e100;width:var(--run,0%)}
}

.share-campaign{margin-top:1em;color:#efeee8}
.share-campaign a{display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:4px}
.portfolio-desk progress{accent-color:var(--aura);width:100%}

:is(.market,.admin,.studio) :is([role=alert],[role=status]):not(:empty){border-inline-start:3px solid currentColor;padding-inline-start:12px;overflow-wrap:anywhere}
:is(button,.btn,[role=button]):active:not(:disabled){box-shadow:inset 0 0 0 2px currentColor}
:is(button,.btn,[role=button]):focus-visible{outline:3px solid currentColor;outline-offset:4px}
:is(button,.btn)[aria-busy=true],form[aria-busy=true] button[type=submit]{cursor:progress;text-decoration:underline;text-underline-offset:5px}
@media(hover:hover){button[aria-label]:hover{outline:1px solid currentColor;outline-offset:2px}}

.adm .empty,.adm .flash,.adm .alert,.studio-form .form-status:not(:empty),.market [role=alert]{
 padding:1rem;border-inline-start:4px solid #28543e;background:#f6f3e9;color:#10251a;overflow-wrap:anywhere
}
.adm .empty a,.market [role=alert] a{color:inherit;text-decoration:underline}
.adm .alert,.market [role=alert]{border-color:#93371d}
.studio-form [aria-invalid=true]{outline:3px solid #ff896e;outline-offset:3px}
:is(.adm,.market,.studio-form,.apply-form,.site-footer,.mobile-menu) :is(button,.btn,summary,select,input:not([type=checkbox],[type=radio],[type=hidden])){min-height:44px}
@media(max-width:760px){
 .adm :is(a,button),.market :is(a,button),.site-footer li a{display:inline-flex;align-items:center;min-height:44px;overflow-wrap:anywhere;max-width:100%}
 .adm :is(input,textarea,select),.market :is(input,textarea,select){max-width:100%;font-size:16px}
 .adm :is(.panel,.adm-main,.adm-head,.filters),.market :is(form,article,section){min-width:0;overflow-wrap:anywhere}
 .adm .table-wrap{overflow-x:auto}
}
.camp-list .camp-planned>div{opacity:1;background:#f6f3e9;color:#10251a}
.camp-list .camp-planned :is(.tag,small){color:#40564b}

.water-feature{display:grid;grid-template-columns:1.15fr 1fr;gap:clamp(24px,4vw,70px);align-items:center;margin-bottom:52px}
.water-feature figure,.craft-sequence figure{margin:0;position:relative;overflow:hidden}
.water-feature svg{display:block;width:100%;aspect-ratio:7/6;background:#103433}
.water-feature figcaption,.craft-sequence figcaption{position:absolute;bottom:12px;inset-inline-start:12px;background:var(--edition-ink);color:var(--edition-paper);font-size:.84rem;padding:6px 10px}
.screening .water-feature h3{font-size:clamp(2rem,4vw,4rem);line-height:1.1;margin-block:14px}
.water-feature blockquote{margin:24px 0 8px;border-inline-start:2px solid var(--edition-mark);padding-inline-start:16px;font:italic 400 clamp(1.45rem,2vw,2.15rem)/1.18 var(--f-serif);color:var(--edition-paper)}
.screening .water-feature a{height:auto;width:fit-content;min-height:44px;margin-top:10px}
.craft-sequence{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.craft-sequence figure:first-child,.craft-sequence small{grid-column:1/-1}
.craft-sequence img{width:100%;display:block;aspect-ratio:1.15;object-fit:cover}
.craft-sequence figure:first-child img{aspect-ratio:1.9;object-position:50% 30%}
.craft-sequence small{color:#40564b;line-height:1.5}
@media(min-width:761px){.screening ol{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:760px){.water-feature{grid-template-columns:1fr}.craft-sequence figcaption{position:static;padding:8px;font-size:.8rem}.craft-sequence figure{background:var(--edition-ink)}}
@media(prefers-reduced-motion:no-preference) and (hover:hover){.water-feature svg,.craft-sequence img{transition:scale 1.2s ease}.water-feature:hover svg,.craft-sequence figure:hover img{scale:1.055}}
`;
