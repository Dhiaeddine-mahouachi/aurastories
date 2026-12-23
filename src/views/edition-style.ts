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
`;
