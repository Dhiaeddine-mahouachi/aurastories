import { sha256Hex } from "./lib/security";
import type { Env } from "./env";
export async function memberToken(req:Request){
 const token=req.headers.get("cookie")?.match(/(?:^|;\s*)__Host-member=([a-f0-9]{64})(?:;|$)/)?.[1];
 return token?sha256Hex(token):"";
}
export async function currentMember(env:Env,token:string){
 if(!token)return null;
 return env.DB.prepare("SELECT m.id,m.role,m.profile,m.review,m.profile_revision,m.welcomed,u.email_verified_at FROM member_sessions s JOIN members m ON m.id=s.member JOIN users u ON u.id=m.id WHERE s.token=? AND s.expires>unixepoch() AND u.status='active' AND review NOT IN ('suspended','rejected')").bind(token).first<Record<string,string>>();
}
