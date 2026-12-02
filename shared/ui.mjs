export const $=id=>document.getElementById(id);
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function download(name,content,type='application/json') {
  const url=URL.createObjectURL(new Blob([content],{type})), a=document.createElement('a'); a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function notice(message,bad=false){const el=$('notice');el.textContent=message;el.className=bad?'notice error':'notice';el.hidden=false;}
export function action(fn){return async event=>{try{await fn(event);}catch(e){notice(e.message,true);}};}
export async function readText(file){if(!file)throw Error('请选择文件');if(file.size>5*1024*1024)throw Error('文本文件上限为 5 MB');return file.text();}
export function mount({name,slug,kicker,title,description,body}){
  document.title=`${name} · Local First Lab`;
  document.body.innerHTML=`<a class="skip" href="#main">跳转到内容</a><aside><a class="brand" href="../index.html"><span class="brandmark">L/</span> LOCAL FIRST LAB</a><div class="workspace">独立工具 / WORKSPACE</div><nav>${[['evidence-atlas','◈','Evidence Atlas','证据工作台'],['contract-lens','▤','Contract Lens','数据验收台'],['sharesafe-studio','◐','ShareSafe Studio','脱敏编辑器']].filter(([id])=>id===slug).map(([id,icon,n,d])=>`<a href="../${id}/index.html" class="${slug===id?'active':''}"><span class="navicon">${icon}</span><span>${n}<small>${d}</small></span></a>`).join('')}</nav><div class="sidebar-bottom"><span class="local-indicator"></span> 计算留在你的浏览器<br><small>无需注册 · 无外部 API · v1.0</small><a href="../index.html">查看项目介绍</a></div></aside><main id="main"><header class="topbar"><span>${name} <span class="subtle">/ 工作台</span></span><span class="pill">LOCAL PROCESSING</span></header><section class="intro"><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${description}</p></section><div id="notice" class="notice" role="status" aria-live="polite" hidden></div>${body}<footer>Local First Lab <span>你的文件由当前浏览器处理，不发送至应用服务器。</span></footer></main>`;
}
export function empty(text){return `<div class="empty">${esc(text)}</div>`;}
