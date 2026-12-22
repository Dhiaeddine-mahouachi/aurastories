(() => {
 for(const form of document.querySelectorAll("[data-onboarding]")){
  const sections=Array.from(form.querySelectorAll("[data-chapter]"));
  const prev=form.querySelector("[data-prev]"),next=form.querySelector("[data-next]"),submit=form.querySelector("button[value=profile]");
  const save=form.querySelector("button[value=saveProfileDraft]"),status=form.querySelector("[data-draft-status]");
  const step=form.elements.namedItem("step"),revision=form.elements.namedItem("draft_revision"),progress=form.querySelector("[data-progress]");
  let index=Math.max(0,Math.min(sections.length-1,(Number(step.value)||1)-1));
  let saving=false,editCount=0,savedCount=0,timer,conflict=!!form.dataset.conflict,leaving=false;
  const show=(focus=false)=>{
   sections.forEach((section,i)=>section.hidden=i!==index);
   const dots=Array.from(form.querySelectorAll("[data-chapter-dot]"));
   dots.forEach((dot,i)=>{if(i===index)dot.setAttribute("aria-current","step");else dot.removeAttribute("aria-current");});
   progress.textContent=(index+1)+" / "+sections.length+" · "+dots[index].textContent.trim().replace(/^\d+\s*/,"");
   step.value=String(index+1);prev.hidden=index===0;next.hidden=index===sections.length-1;submit.hidden=index!==sections.length-1;
   if(focus){const heading=sections[index].querySelector("h3");heading.tabIndex=-1;heading.focus();}
  };
  const preview=()=>document.querySelectorAll("[data-preview]").forEach(el=>{
   const field=form.elements.namedItem(el.dataset.preview);
   if(field)el.textContent=field.value.trim()||"—";
  });
  const validate=(section)=>{
   const invalid=Array.from(section.querySelectorAll("input,select,textarea")).find(el=>!el.checkValidity());
   if(invalid){invalid.reportValidity();return false;}return true;
  };
  form.querySelector("[data-onboarding-controls]").hidden=false;
  // Keep native no-JS validation as the fallback; the enhanced path exposes the chapter containing invalid input.
  form.noValidate=true;
  prev.addEventListener("click",()=>{index--;show(true);changed();});
  next.addEventListener("click",()=>{if(validate(sections[index])){index++;show(true);changed();}});
  const schedule=()=>{clearTimeout(timer);if(!conflict&&!leaving)timer=setTimeout(()=>{if(editCount!==savedCount)persist(false);},1800);};
  const changed=()=>{editCount++;preview();schedule();};
  form.addEventListener("input",changed);
  const persist=async(manual)=>{
   clearTimeout(timer);
   if(saving||conflict||leaving)return;
   if(!navigator.onLine){status.textContent=status.dataset.failed;return;}
   const snapshot=editCount,data=new URLSearchParams(new FormData(form));
   data.set("op","saveProfileDraft");
   saving=true;save.disabled=true;submit.disabled=true;status.textContent=status.dataset.saving;
   let success=false;
   try{
    const response=await fetch(form.action,{method:"POST",body:data,headers:{Accept:"application/json"}});
    const result=await response.json();
    if(response.status===409){conflict=true;throw Error(status.dataset.conflict);}
    if(!response.ok||!result.ok)throw Error(result.error||status.dataset.failed);
    revision.value=String(result.revision);savedCount=snapshot;success=true;
    const time=new Intl.DateTimeFormat(document.documentElement.lang||"en",{hour:"numeric",minute:"2-digit"}).format(new Date());
    status.textContent=status.dataset.saved+" · "+status.dataset.last+": "+time+(snapshot!==editCount?" · "+status.dataset.failed:"");
   }catch(error){status.textContent=error instanceof Error&&error.message!=="Failed to fetch"?error.message:status.dataset.failed;}
   finally{saving=false;save.disabled=false;submit.disabled=false;if(success&&savedCount!==editCount)schedule();}
  };
  window.addEventListener("online",()=>{if(savedCount!==editCount&&!conflict)persist(false);});
  window.addEventListener("beforeunload",e=>{if(!leaving&&editCount!==savedCount){e.preventDefault();e.returnValue="";}});
  form.addEventListener("submit",async e=>{
   if(saving){e.preventDefault();return;}
   if(e.submitter===save){e.preventDefault();if(conflict){status.textContent=status.dataset.conflict;return;}await persist(true);return;}
   clearTimeout(timer);
   for(let i=0;i<sections.length;i++){
    const bad=Array.from(sections[i].querySelectorAll("input,select,textarea")).find(el=>!el.checkValidity());
    if(bad){e.preventDefault();index=i;show();bad.reportValidity();return;}
   }
   leaving=true;
  });
  show();preview();
 }
})();
