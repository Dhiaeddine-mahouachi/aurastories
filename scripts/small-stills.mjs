// Regenerate from approved public masters with ImageMagick before bundling.
import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
const files={};
for(const a of JSON.parse(readFileSync("src/media-manifest.json","utf8")).assets){
 if(!a.publicApproved||a.origin!=="stock"||!/^still-[a-z-]+$/.test(a.id)||a.files.webp!=='/media/stills/'+a.id+'.webp')continue;
 const source="public"+a.files.webp;
 const bytes=execFileSync("convert",[source,"-resize","640x>","-strip","-quality","76","webp:-"]);
 if(bytes.length<readFileSync(source).length)files[a.id]=bytes.toString("base64");
}
if(!files["still-baker"])throw Error("Missing licensed stills");
writeFileSync("src/small-stills.json",JSON.stringify(files,null,2)+"\n");
