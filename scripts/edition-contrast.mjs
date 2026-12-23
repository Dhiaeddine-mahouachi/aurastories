import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('src/views/edition-style.ts','utf8');
function token(key){
 const value=css.match(new RegExp('--edition-'+key+':(#[0-9a-f]{6})'))?.[1];
 assert.ok(value,key);
 return value;
}
function light(hex){
 const rgb=hex.slice(1).match(/../g).map(byte=>parseInt(byte,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
}
const [ink,paper,forest,mark]=['ink','paper','forest','mark'].map(token);
for(const fg of [ink,forest,'#10251a','#40564b']){
 for(const bg of [paper,mark,'#f3f35e','#ffffff']){
  const ratio=(light(bg)+.05)/(light(fg)+.05);
  console.log(fg,bg,ratio.toFixed(2));
  assert.ok(ratio>=4.5);
 }
}
