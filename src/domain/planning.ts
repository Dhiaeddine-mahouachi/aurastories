/** Dates are stored in UTC. Date-only delivery deadlines are never shifted by a display zone. */
export const calendarZones=["UTC","Europe/Istanbul","Africa/Tunis","Asia/Dubai","Europe/Paris","Europe/London","America/New_York"] as const;
export function validShoot(value:string):string|null {
 if(!value)return null;
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw Error("Choose a valid UTC shoot date and time.");
 const d=new Date(value+":00Z");
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,16)!==value)throw Error("Choose a valid UTC shoot date and time.");
 return d.toISOString().slice(0,19).replace("T"," ");
}
export const utcDay=(d:Date)=>d.toISOString().slice(0,10);
export function displayDay(date:Date,zone:string){
 const values=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
 return [values.find(p=>p.type==="year")!.value,values.find(p=>p.type==="month")!.value,values.find(p=>p.type==="day")!.value].join("-");
}
export function calendarOptions(params:URLSearchParams,now=new Date()){
 const zone=calendarZones.find(v=>v===params.get("zone"))||"UTC";
 const input=params.get("month")||"";
 const month=/^(20[0-9]{2})-(0[1-9]|1[0-2])$/.test(input)?input:displayDay(now,zone).slice(0,7);
 const first=new Date(month+"-01T00:00:00Z");
 const next=new Date(first);next.setUTCMonth(next.getUTCMonth()+1);
 const prev=new Date(first);prev.setUTCMonth(prev.getUTCMonth()-1);
 const offset=(first.getUTCDay()+6)%7; // Monday first; explicit weekday labels.
 const days=Array.from({length:offset+new Date(next.getTime()-86400000).getUTCDate()},(_,i)=>i<offset?null:month+"-"+String(i-offset+1).padStart(2,"0"));
 return {zone,month,first,prev:utcDay(prev).slice(0,7),next:utcDay(next).slice(0,7),days};
}
export const analyticsPeriod=(value:string|null)=>value==="7"?7:value==="90"?90:30;
