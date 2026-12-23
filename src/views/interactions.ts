// Only progressive enhancements. Server-side validation remains authoritative.
export const interactions=String.raw`
for(const button of document.querySelectorAll("[data-copy]")){
 const row=button.closest(".share-row"),input=row.querySelector("input"),output=row.querySelector("output");
 input.addEventListener("focus",()=>input.select());
 if(navigator.clipboard?.writeText){
  button.hidden=false;
  button.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(input.value);output.textContent=output.dataset.success;}
    catch{input.focus();input.select();button.hidden=true;}
  });
 }
}
for(const form of document.querySelectorAll("form[data-apply]")){
 function validate(el){
  const box=el.closest("[data-field]"),error=box?.querySelector(".err");
  if(!error||!el.name)return;
  const v=el.value.trim();
  let key="";
  if(box.matches("fieldset.chips")){
    if(box.querySelector(".req")&&!box.querySelector("input:checked"))key="required";
  }else if(el.required&&(el.type==="checkbox"?!el.checked:!v))key="required";
  else if(el.type==="email"&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))key="invalid_email";
  else if(el.type==="url"&&v&&!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v))key="invalid_url";
  else if(el.required&&((el.name==="story"&&v.length<40)||(el.name==="message"&&v.length<20)))key="too_short";
  box.toggleAttribute("data-invalid",!!key);
  for(const field of box.querySelectorAll("input,textarea,select")){
    if(key)field.setAttribute("aria-invalid","true");else field.removeAttribute("aria-invalid");
  }
  error.setAttribute("aria-live","polite");
  error.textContent=key?form.getAttribute("data-msg-"+key)||form.dataset.msgInvalid:"";
  error.hidden=!key;
  if(!form.querySelector("[data-invalid]") && form.querySelector(".form-alert").textContent===form.dataset.msgSummary)
    form.querySelector(".form-alert").hidden=true;
 }
 form.addEventListener("focusout",event=>{if(event.target.matches("input,textarea,select"))validate(event.target)});
 form.addEventListener("input",event=>{if(event.target.matches("[aria-invalid=true]"))validate(event.target)});
}
for(const input of document.querySelectorAll(".portfolio-desk input[type=file]")){
 const preview=document.createElement("img"),status=document.createElement("p");
 status.setAttribute("role","status");preview.hidden=true;preview.alt="";preview.width=240;
 input.after(status,preview);
 const form=input.form,bar=document.createElement("progress");
 bar.max=100;bar.hidden=true;bar.setAttribute("aria-label",form.querySelector("button").textContent);
 status.before(bar);
 form.addEventListener("submit",event=>{
  if(event.defaultPrevented||!window.XMLHttpRequest)return;
  event.preventDefault();
  if(!bar.hidden)return;
  const xhr=new XMLHttpRequest();
  xhr.open("POST",form.action);
  xhr.setRequestHeader("X-Portfolio-Upload","progress");
  xhr.timeout=45000;
  bar.hidden=false;bar.value=0;
  xhr.upload.onprogress=e=>{if(e.lengthComputable)bar.value=e.loaded*100/e.total};
  xhr.onloadend=()=>{
   if(xhr.status===204){
    location.assign(location.pathname+"?media=1#portfolio");return;
   }
   bar.hidden=true;
   status.textContent=({tr:"Yükleme başarısız. Dosyayı kontrol edip tekrar deneyin.",ar:"تعذر الرفع. تحقق من الملف وحاول مجدداً.",fr:"Échec de l’envoi. Vérifiez le fichier et réessayez."})[document.documentElement.lang]||"Upload failed. Check the file and try again.";
  };
  xhr.send(new FormData(form));
 },true);
 let url="";
 input.addEventListener("change",()=>{
  if(url)URL.revokeObjectURL(url);
  preview.hidden=true;status.textContent="";input.setCustomValidity("");
  const file=input.files[0];if(!file)return;
  const problem=()=>{status.textContent="JPEG / PNG · ≤ 256 KB · ≤ 4096 px · ≤ 16 MP";input.setCustomValidity(status.textContent);preview.hidden=true};
  if(!["image/jpeg","image/png"].includes(file.type)||file.size>262144)return problem();
  url=URL.createObjectURL(file);
  preview.onload=()=>{
   if(preview.naturalWidth>4096||preview.naturalHeight>4096||preview.naturalWidth*preview.naturalHeight>16000000)return problem();
   preview.hidden=false;status.textContent=file.name+" · "+Math.ceil(file.size/1024)+" KB";
  };
  preview.onerror=problem;preview.src=url;
 });
}

const shots=Array.from(document.querySelectorAll(".hero-editorial,.take,.duo-img"));
if(shots.length){
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 let pending=false;
 function drawFrames(){
  pending=false;
  if(motion.matches)return;
  const height=innerHeight;
  const bounds=shots.map(el=>el.getBoundingClientRect());
  shots.forEach((el,i)=>{
   const box=bounds[i];
   if(box.bottom<0||box.top>height)return;
   const hero=el.classList.contains("hero-editorial");
   const progress=Math.max(0,Math.min(1,hero?-box.top/height:(height-box.top)/(height+box.height)));
   el.style.setProperty("--zoom",String(hero?1+progress*.14:1.19-progress*.18));
   if(hero)el.style.setProperty("--lift",progress*48+"px");
   const tc=el.querySelector("small");
   if(!tc)return;
   el.style.setProperty("--crop",Math.max(0,22-progress*70)+"%");
   el.style.setProperty("--run",progress*100+"%");
   const f=Math.floor(progress*240);
   tc.textContent="00:00:"+String(Math.floor(f/24)).padStart(2,"0")+":"+String(f%24).padStart(2,"0");
  });
 }
 function schedule(){if(!pending&&!motion.matches){pending=true;requestAnimationFrame(drawFrames)}}
 addEventListener("scroll",schedule,{passive:true});
 addEventListener("resize",schedule);
 motion.addEventListener("change",schedule);
 schedule();
}

for(const form of document.querySelectorAll(".archive-search")){
 const label=form.querySelector("button"),original=label.textContent;
 function reset(){form.removeAttribute("aria-busy");label.textContent=original}
 form.addEventListener("submit",event=>{
  if(event.defaultPrevented)return;
  form.setAttribute("aria-busy","true");
  label.textContent=document.body.dataset.working;
  setTimeout(reset,10000);
 });
 addEventListener("pageshow",reset);
}
`;
