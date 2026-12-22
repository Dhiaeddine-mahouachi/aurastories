import type {Env} from "./env";
import {html,raw,type SafeHtml} from "./lib/html";
import {dict,localePath,type Locale} from "./i18n";
import {calendarOptions,calendarZones,displayDay,analyticsPeriod} from "./domain/planning";
import type {Row} from "./market";

export const eventAccess=(alias="e")=>`(${alias}.brief IS NULL OR EXISTS(SELECT 1 FROM briefs b WHERE b.id=${alias}.brief AND (b.owner=${alias}.member OR EXISTS(SELECT 1 FROM bids a WHERE a.brief=b.id AND a.creator=${alias}.member) OR (b.status='published' AND b.due>date('now') AND EXISTS(SELECT 1 FROM invitations i WHERE i.brief=b.id AND i.creator=${alias}.member) AND EXISTS(SELECT 1 FROM members m JOIN users u ON u.id=m.id WHERE m.id=b.owner AND m.review='approved' AND u.status='active')))))`;
export async function insightView(env:Env,m:Row,projects:Row[],url:URL,locale:Locale,csrf:string){
 const admin=m.role==="admin",owner=m.role==="business",uid=m.id!;
 const t=dict(locale).planning,w=dict(locale).workspace,path=admin?"/admin/market":localePath(locale,"/dashboard");
 const read=async(sql:string,...args:unknown[])=>(await env.DB.prepare(sql).bind(...args).all<Row>()).results;
 const scope=admin?"1":owner?"b.owner=?":"EXISTS(SELECT 1 FROM bids a WHERE a.brief=b.id AND a.creator=? AND a.result='accepted')";
 const args=admin?[]:[uid];
 const cal=calendarOptions(url.searchParams);
 const shoots=await read(`SELECT s.brief,s.shoot_at,s.revision FROM project_schedule s JOIN briefs b ON b.id=s.brief WHERE ${scope}`,...args);
 const approvals=await read(`SELECT b.id brief,MAX(l.at) at FROM audit_log l JOIN briefs b ON b.id=l.entity_id WHERE l.entity_type='market' AND l.action='market.published' AND ${scope} GROUP BY b.id`,...args);
 const events: {day:string;id:string;label:string;title:string;time?:string}[]=[];
 const title=(p:Row)=>String(JSON.parse(p.details||"{}").title||t.project);
 for(const p of projects){
   if(!["closed","rejected","suspended"].includes(p.status!))events.push({day:p.due!,id:p.id!,title:title(p),label:t.deadline});
   const s=shoots.find(r=>r.brief===p.id);
   if(s?.shoot_at){const d=new Date(s.shoot_at.replace(" ","T")+"Z");events.push({day:displayDay(d,cal.zone),id:p.id!,title:title(p),label:t.shoot,time:new Intl.DateTimeFormat(locale,{timeStyle:"short",timeZone:cal.zone}).format(d)});}
   const a=approvals.find(r=>r.brief===p.id);
   if(a?.at){const d=new Date(a.at.replace(" ","T")+"Z");events.push({day:displayDay(d,cal.zone),id:p.id!,title:title(p),label:t.approval,time:new Intl.DateTimeFormat(locale,{timeStyle:"short",timeZone:cal.zone}).format(d)});}
 }
 const monthName=new Intl.DateTimeFormat(locale,{month:"long",year:"numeric",timeZone:"UTC"}).format(cal.first);
 const monthUrl=(month:string)=>path+"?"+new URLSearchParams({month,zone:cal.zone,period:String(analyticsPeriod(url.searchParams.get("period")))})+"#calendar";
 const edit=owner?projects.filter(p=>["selected","agreed","delivered"].includes(p.status!)):[];
 const calendar=html`<section id="calendar" class="calendar-panel"><header><h2>${t.calendar}</h2><p>${t.utcNote}</p></header>
 <form method="get" action="${path}" class="calendar-filter"><label>${t.month}<input name="month" type="month" value="${cal.month}"></label><label>${t.zone}<select name="zone">${calendarZones.map(z=>html`<option value="${z}"${z===cal.zone?raw(" selected"):""}>${z}</option>`)}</select></label><button type="submit">${t.show}</button></form>
 <nav class="calendar-nav" aria-label="${t.calendar}"><a href="${monthUrl(cal.prev)}">${t.previous}</a><strong>${monthName}</strong><a href="${monthUrl(cal.next)}">${t.next}</a></nav>
 <div class="calendar-grid" role="list" aria-label="${monthName}">${Array.from({length:7},(_,i)=>html`<span class="calendar-weekday" aria-hidden="true">${new Intl.DateTimeFormat(locale,{weekday:"short",timeZone:"UTC"}).format(new Date(Date.UTC(2024,0,1+i)))}</span>`)}${cal.days.map(day=>day?html`<div class="calendar-day" data-has-event="${events.some(e=>e.day===day)}" role="listitem"><time datetime="${day}">${Number(day.slice(-2)).toLocaleString(locale)}</time>${events.filter(e=>e.day===day).map(e=>html`<a href="${path}#brief-${e.id}" class="calendar-event"><small>${e.label}${e.time?" · "+e.time:""}</small><b dir="auto">${e.title}</b></a>`)}</div>`:html`<div class="calendar-blank" aria-hidden="true"></div>`)}</div>
 ${!events.some(e=>e.day.startsWith(cal.month))?html`<p>${t.emptyMonth}</p>`:""}
 ${edit.length?html`<details class="calendar-edit"><summary>${t.editShoot}</summary>${edit.map(p=>{const s=shoots.find(r=>r.brief===p.id);return html`<form method="post" action="${path}"><h3 dir="auto">${title(p)}</h3><input type="hidden" name="id" value="${p.id}"><input type="hidden" name="op" value="scheduleShoot"><input type="hidden" name="schedule_revision" value="${s?.revision||0}"><label>${t.shootUtc}<input type="datetime-local" name="shoot_at" value="${s?.shoot_at?s.shoot_at.slice(0,16).replace(" ","T"):""}" max="${p.due}T23:59"></label><button type="submit">${t.saveShoot}</button></form>`;})}</details>`:""}</section>`;
 const days=analyticsPeriod(url.searchParams.get("period"));
 const metrics=await read(`SELECT substr(l.at,1,10) day,l.action,count(*) n FROM audit_log l JOIN briefs b ON b.id=l.entity_id WHERE l.entity_type='market' AND l.action IN ('market.published','market.agree','market.deliver','market.complete') AND l.at>=datetime('now',?) AND ${scope} GROUP BY day,l.action ORDER BY day DESC,l.action`,"-"+days+" days",...args);
 const labels:Record<string,string>={"market.published":t.approval,"market.agree":w.agreed,"market.deliver":w.delivered,"market.complete":w.completed};
 const totals=Object.keys(labels).map(key=>metrics.filter(r=>r.action===key).reduce((sum,r)=>sum+Number(r.n),0));
 const largest=Math.max(1,...totals);
 const analytics=html`<section id="history-metrics" class="history-panel"><h2>${t.history}</h2><p>${t.historyNote}</p><form method="get" action="${path}" class="calendar-filter"><label>${t.period}<select name="period">${[7,30,90].map(n=>html`<option value="${n}"${n===days?raw(" selected"):""}>${n} ${t.days}</option>`)}</select></label><button type="submit">${t.show}</button></form>
 <dl class="metric-grid">${Object.entries(labels).map(([key,label],i)=>html`<div><dt>${label}</dt><dd>${totals[i]!.toLocaleString(locale)}<meter min="0" max="${largest}" value="${totals[i]}" aria-label="${label}"></meter></dd></div>`)}</dl>
 ${metrics.length?html`<details><summary>${t.historyTable}</summary><div class="table-wrap"><table><thead><tr><th>${t.date}</th><th>${t.event}</th><th>${t.count}</th></tr></thead><tbody>${metrics.map(r=>html`<tr><td><time datetime="${r.day}">${new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeZone:"UTC"}).format(new Date(r.day!))}</time></td><td>${labels[r.action!]}</td><td>${Number(r.n).toLocaleString(locale)}</td></tr>`)}</tbody></table></div></details>`:html`<p>${t.emptyHistory}</p>`}</section>`;
 let activity:SafeHtml=html``;
 if(!admin){
  const recent=await read(`SELECT e.id,e.brief,e.kind,e.created_at,e.read_at,json_extract(b.details,'$.title') title FROM workspace_events e LEFT JOIN briefs b ON b.id=e.brief WHERE e.member=? AND ${eventAccess()} ORDER BY e.id DESC LIMIT 30`,uid);
  const unread=await env.DB.prepare(`SELECT count(*) n FROM workspace_events e WHERE e.member=? AND e.read_at IS NULL AND ${eventAccess()}`).bind(uid).first<{n:number}>();
  const labels:Record<string,string>={profile_approved:t.profileApproved,profile_pending:t.profilePending,campaign_approved:t.campaignApproved,campaign_rejected:t.campaignRejected,campaign_suspended:t.campaignSuspended,invite:t.invited,proposal:t.proposal,accepted:t.selected,rejected:t.notSelected,agreement:w.agreed,delivery:w.delivered,revision:w.revision,message:t.message,completed:w.completed,paid:w.paid};
  const high=recent[0]?.id;
  activity=html`<section id="notifications" class="notification-panel"><h2>${t.notifications} · ${Number(unread?.n||0).toLocaleString(locale)} ${w.unread}</h2><p>${t.notificationNote}</p>${recent.length?html`<ul>${recent.map(r=>html`<li data-notification="${r.id}"><a href="${r.brief?path+"#brief-"+r.brief:localePath(locale,"/onboarding")}"><b>${labels[r.kind!]}${r.title?" · "+r.title:""}</b></a><small>${new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(r.created_at!.replace(" ","T")+"Z"))} UTC · ${r.read_at?w.read:w.unread}</small></li>`)}</ul>${unread?.n&&high?html`<form method="post" action="${path}"><input type="hidden" name="id" value="${high}"><button name="op" value="readActivity">${t.markRead}</button></form>`:""}`:html`<p>${t.noNotifications}</p>`}</section>`;
 }
 return html`<div class="workspace-insights">${calendar}${analytics}${activity}</div>`;
}
