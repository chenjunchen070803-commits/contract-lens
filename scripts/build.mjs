import {mkdir,cp,writeFile} from 'node:fs/promises';
await mkdir('dist/contract-lens',{recursive:true});
await cp('src','dist/contract-lens',{recursive:true});
await cp('shared','dist/shared',{recursive:true});
await cp('template.html','dist/contract-lens/index.html');
await cp('favicon.svg','dist/favicon.svg');
await cp('README.md','dist/README.md');
await writeFile('dist/index.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./contract-lens/index.html"><title>contract-lens</title><a href="./contract-lens/index.html">Open contract-lens</a></html>');
console.log('Built contract-lens');
