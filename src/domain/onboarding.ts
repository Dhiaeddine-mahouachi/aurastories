import { ApiError } from "../lib/http";
import { optionalCreatorProfile } from "./discovery";
export const profileFields = (role:string) => role==="creator" ? ["name","city","niche","bio","portfolio","social"] : ["name","city","category","contact"];
export function profileForm(f:FormData,role:string,complete:boolean){
 const result:Record<string,string>={};
 for(const k of profileFields(role)){
  const v=f.get(k);
  if(v!==null&&typeof v!=="string")throw new ApiError(422,"Invalid profile field.");
  const s=(v||"").trim();
  if(s.length>500||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)||(complete&&!s))throw new ApiError(422,"Check "+k+".");
  if(complete&&role==="creator"&&["portfolio","social"].includes(k)){
   if(!URL.canParse(s)||new URL(s).protocol!=="https:"||new URL(s).username||new URL(s).password)throw new ApiError(422,"Use a valid HTTPS link.");
  }
  result[k]=s;
 }
 if(role==="creator")Object.assign(result,optionalCreatorProfile(f));
 return result;
}
export function revision(f:FormData,key:string){
 const v=f.get(key);if(typeof v!=="string"||!/^\d{1,10}$/.test(v))throw new ApiError(422,"Reload your profile before saving.");return Number(v);
}
export function stepNumber(f:FormData){
 const n=Number(f.get("step")||1);if(![1,2,3].includes(n))throw new ApiError(422,"Invalid onboarding chapter.");return n;
}
export const MAX_STILL_BYTES=256*1024;
export function stillInfo(bytes:Uint8Array,mime:string){
 if(bytes.length<24||bytes.length>MAX_STILL_BYTES)throw new ApiError(422,"Choose an image up to 256 KB.");
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let width=0,height=0;
 if(mime==="image/png"&&[137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)&&v.getUint32(8)===13&&v.getUint32(12)===0x49484452){
  width=v.getUint32(16);height=v.getUint32(20);
 }else if(mime==="image/jpeg"&&bytes[0]===255&&bytes[1]===216){
  let p=2;
  while(p+3<bytes.length){
   if(bytes[p++]!==255)break;
   while(bytes[p]===255)p++;
   const marker=bytes[p++]!;
   if(marker===0xda||marker===0xd9||p+2>bytes.length)break;
   const len=v.getUint16(p);if(len<2||p+len>bytes.length)break;
   if([0xc0,0xc1,0xc2].includes(marker)&&len>=8){height=v.getUint16(p+3);width=v.getUint16(p+5);break;}
   p+=len;
  }
 }
 if(!width||!height||width>4096||height>4096||width*height>16000000)throw new ApiError(422,"Use a valid PNG or JPEG image, maximum 4096 px per side.");
 return {width,height};
}
