#!/usr/bin/env bash
# Local only. The test asset and temporary manifest never touch the project tree.
set -eu
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R src public scripts migrations wrangler.jsonc package.json tsconfig.json "$work/"
ln -s "$PWD/node_modules" "$work/node_modules"
cd "$work"
mkdir -p public/editorial-files
ffmpeg -v error -f lavfi -i color=c=green:s=320x180:d=2 -c:v libvpx -threads 1 public/editorial-files/local.webm
ffmpeg -v error -i public/editorial-files/local.webm -frames:v 1 -threads 1 public/editorial-files/local.jpg
printf 'WEBVTT\n\n00:00:00.000 --> 00:00:01.900\nGreen test frame\n' >public/editorial-files/local.vtt
node --input-type=module <<'JS'
import fs from 'node:fs';
const file='src/media-manifest.json',m=JSON.parse(fs.readFileSync(file));
m.assets.push({id:"local-release",publicApproved:true,kind:"video",origin:"original",alt:"Local fixture",width:320,height:180,duration:2,files:{webm:"/editorial-files/local.webm",posterJpg:"/editorial-files/local.jpg",vtt:"/editorial-files/local.vtt"}});
fs.writeFileSync(file,JSON.stringify(m));
JS
unset E2E_BASE
TEST_LOCAL_RELEASE=1 node scripts/e2e.mjs
