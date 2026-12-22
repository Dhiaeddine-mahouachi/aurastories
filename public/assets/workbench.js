(() => {
  const format = s => Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
  for (const form of document.querySelectorAll("[data-workbench]")) {
    const scenes=form.querySelector("[data-scenes]"), add=form.querySelector("[data-add-scene]");
    const cards=()=>Array.from(scenes.querySelectorAll("[data-scene]"));
    const refresh=()=>{
      let offset=0;
      cards().forEach((card,i,all)=>{
        const seconds=Number(card.querySelector("[name=scene_seconds]").value), valid=Number.isInteger(seconds)&&seconds>=1&&seconds<=600?seconds:0;
        card.querySelector("[data-scene-number]").textContent=String(i+1).padStart(2,"0");
        card.querySelector("[data-scene-time]").textContent=format(offset)+" – "+format(offset+valid);
        offset+=valid;
        card.querySelector("[data-move='-1']").disabled=i===0;
        card.querySelector("[data-move='1']").disabled=i===all.length-1;
        card.querySelector("[data-remove]").disabled=all.length===1;
        const selected=card.querySelector("[data-reference]").value;
        card.querySelectorAll("[data-reference-id]").forEach(fig=>fig.hidden=fig.dataset.referenceId!==selected);
      });
      const total=form.querySelector("[data-total]");
      total.textContent=total.textContent.split(" · ")[0]+" · "+format(offset);
      add.disabled=cards().length>=20;
    };
    form.addEventListener("input",refresh);
    form.addEventListener("change",refresh);
    form.addEventListener("click",e=>{
      const button=e.target.closest("button");
      if(!button)return;
      if(button===add){
        if(cards().length>=20)return;
        const fragment=form.querySelector("[data-scene-template]").content.cloneNode(true);
        fragment.querySelector("[name=scene_id]").value=crypto.randomUUID();
        const target=fragment.querySelector("[name=scene_title]");
        scenes.append(fragment); refresh(); target.focus(); return;
      }
      const card=button.closest("[data-scene]");
      if(!card)return;
      if(button.hasAttribute("data-remove")){
        const all=cards();if(all.length<=1)return;
        const target=all[all.indexOf(card)+1]||all[all.indexOf(card)-1];
        card.remove();refresh();target.querySelector("[name=scene_title]").focus();
      }else if(button.dataset.move){
        const sibling=button.dataset.move==="-1"?card.previousElementSibling:card.nextElementSibling;
        if(sibling){if(button.dataset.move==="-1")scenes.insertBefore(card,sibling);else scenes.insertBefore(sibling,card);refresh();card.querySelector("[name=scene_title]").focus();}
      }
    });
    refresh();
  }
  document.querySelector("[data-print-plan]")?.addEventListener("click",()=>window.print());
})();

(() => {
  const menu=document.querySelector("[data-workspace-menu]");
  if(!menu)return;
  const key="aura.workspace.menu.v1";
  try {const saved=localStorage.getItem(key); if(saved!==null)menu.open=saved==="open";}catch{}
  menu.addEventListener("toggle",()=>{try{localStorage.setItem(key,menu.open?"open":"closed");}catch{}});
  const links=[...menu.querySelectorAll("nav a")];
  const activate=()=>links.forEach(a=>{
    if(a.hash===location.hash)a.setAttribute("aria-current","location");
    else a.removeAttribute("aria-current");
  });
  const focusConversation=()=>{
    const id=location.hash.slice(1);
    if(!/^brief-[0-9a-f-]+-conversation$/i.test(id))return;
    const target=document.getElementById(id);
    if(target?.matches(".discussion"))target.focus({preventScroll:true});
  };
  addEventListener("hashchange",()=>{activate();focusConversation();});
  for(const link of document.querySelectorAll("[data-thread] a"))link.addEventListener("click",()=>{
    if(link.hash===location.hash)focusConversation();
  });
  activate(); focusConversation();
})();
