import { ApiError } from "../lib/http";
export const LANG = ["English","Arabic","Turkish","French","Other"] as const;
export const SPECIALTIES = ["Documentary","Food & hospitality","Product","Fashion","Events","Travel","Interviews","Social video","Other"] as const;
export const AVAILABILITY = ["Available","Limited","Unavailable"] as const;
export function optionalCreatorProfile(f:FormData) {
  const result:Record<string,string>={};
  for(const [key,options] of [["language",LANG],["specialty",SPECIALTIES],["availability",AVAILABILITY]] as const){
    const v=String(f.get(key)||"");if(v&&!options.includes(v as never))throw new ApiError(422,"Choose a supported "+key+".");if(v)result[key]=v;
  }
  const rate=String(f.get("rate")||"").trim();
  if(rate&&!/^[1-9]\d{0,7}$/.test(rate))throw new ApiError(422,"Enter a positive whole starting rate in TRY, or leave it empty.");
  if(rate)result.rate=rate;
  return result;
}
export const eligible="m.role='creator' AND m.review='approved' AND u.status='active'";
