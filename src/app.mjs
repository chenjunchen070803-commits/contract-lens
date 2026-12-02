import {parseCSV,inferContract,validate,drift,checkContract} from './core.mjs';
import {$,esc,mount,notice,action,readText,download,empty} from '../shared/ui.mjs';
mount({name:'Contract Lens',slug:'contract-lens',kicker:'DATA HANDOFF / 数据交付验收',title:'让数据交接，有据可验。',description:'从样例建立规则，检查新文件的每一行。规则可修改、可复用；分布变化单独呈现，不混同为质量错误。',body:`
<div class="metrics" id="metrics"><div class="metric"><span>验收状态</span><strong>待检查</strong><em>导入数据开始</em></div><div class="metric"><span>记录数</span><strong>—</strong></div><div class="metric"><span>问题记录</span><strong>—</strong></div><div class="metric"><span>规则问题</span><strong>—</strong></div></div>
<div class="toolbar"><button id="demo">载入完整示例</button><button id="exportRules">导出规则</button><button id="exportReport" disabled>导出验收报告</button></div>
<div class="grid"><section class="panel"><div class="panelhead"><div><h2>基准数据</h2><p>用已认可的样本建立验收条件</p></div><span class="tag">BASELINE</span></div><label for="baseFile">导入 UTF-8 CSV</label><input id="baseFile" type="file" accept=".csv,text/csv"><label for="baseline">或粘贴 CSV 内容</label><textarea id="baseline" rows="8" placeholder="id,score,date"></textarea><button id="infer" class="primary">生成规则</button><p class="hint">推断的唯一性和数值范围只反映样本，请根据业务要求调整。</p></section>
<section class="panel"><div class="panelhead"><div><h2>待验收数据</h2><p>列名精确匹配，保留原始字段值</p></div><span class="tag">CANDIDATE</span></div><label for="nextFile">导入 UTF-8 CSV</label><input id="nextFile" type="file" accept=".csv,text/csv"><label for="candidate">或粘贴 CSV 内容</label><textarea id="candidate" rows="8" placeholder="粘贴新一批数据"></textarea><button id="run" class="primary">运行验收</button></section>
<section class="panel wide"><div class="panelhead"><div><h2>规则编辑器</h2><p>支持 string / number / date、必填、唯一性、数值上下界</p></div><div><label for="rulesFile">导入规则 JSON</label><input id="rulesFile" type="file" accept=".json"></div></div><label for="rules">规则 JSON</label><textarea id="rules" rows="11" spellcheck="false" placeholder="先生成规则，或导入已有规则"></textarea></section>
<section class="panel wide"><div class="panelhead"><h2>验收结果</h2><span class="muted">记录号包含表头；多行字段算一条记录</span></div><div id="results">${empty('检查结果会在这里显示')}</div></section>
<section class="panel wide"><div class="panelhead"><h2>分布变化</h2><span class="muted">描述性差异，不是统计显著性检验</span></div><div id="drift">${empty('提供基准数据后，可同时查看缺失率与均值变化')}</div></section></div>`});
let report=null;
const invalidate=()=>{report=null;$('exportReport').disabled=true;$('results').innerHTML=empty('输入已变化，请重新验收');$('drift').innerHTML=empty('等待重新验收');$('metrics').querySelectorAll('strong').forEach(e=>e.textContent='—');};
['baseline','candidate','rules'].forEach(id=>$(id).addEventListener('input',invalidate));
for(const [file,target] of [['baseFile','baseline'],['nextFile','candidate'],['rulesFile','rules']]) $(file).onchange=action(async()=>{$(target).value=await readText($(file).files[0]);invalidate();notice('文件已读取，仅保留在当前页面内存');});
function infer(){const data=parseCSV($('baseline').value);$('rules').value=JSON.stringify(inferContract(data),null,2);invalidate();notice(`已从 ${data.rows.length} 条记录生成规则，请复核边界与唯一性要求`);}
$('infer').onclick=action(infer);
$('run').onclick=action(()=>{
  invalidate(); const data=parseCSV($('candidate').value), contract=checkContract(JSON.parse($('rules').value));
  const result=validate(data,contract);let changes=[];
  if($('baseline').value.trim()) changes=drift(parseCSV($('baseline').value),data);
  report={...result,changes,contract,createdAt:new Date().toISOString()};
  $('metrics').innerHTML=[[result.valid?'通过':'需复核','验收状态'],[result.rows,'记录数'],[result.badRows,'问题记录'],[result.issues.length,'规则问题']].map(([v,l])=>`<div class="metric"><span>${l}</span><strong>${v}</strong></div>`).join('');
  $('results').innerHTML=result.issues.length?`<div class="tablewrap"><table><thead><tr><th>记录</th><th>列名</th><th>规则</th><th>说明</th></tr></thead><tbody>${result.issues.slice(0,1000).map(i=>`<tr><td>${i.row}</td><td>${esc(i.column)}</td><td><span class="badge warn">${i.rule}</span></td><td>${esc(i.message)}</td></tr>`).join('')}</tbody></table></div><p class="hint">界面最多显示 1,000 项，导出报告包含全部问题；报告不包含单元格原始值。</p>`:empty('所有规则检查通过');
  $('drift').innerHTML=changes.length?`<div class="tablewrap"><table><thead><tr><th>列名</th><th>缺失值</th><th>不同值</th><th>缺失率变化</th><th>均值变化</th></tr></thead><tbody>${changes.map(c=>`<tr><td>${esc(c.name)} ${c.newColumn?'(新列)':''}</td><td>${c.missing}</td><td>${c.distinct}</td><td>${c.missingDelta===null?'—':(c.missingDelta*100).toFixed(2)+' pp'}</td><td>${c.meanDelta===null?'—':c.meanDelta.toFixed(3)}</td></tr>`).join('')}</tbody></table></div>`:empty('未提供基准数据');
  $('exportReport').disabled=false;notice(result.valid?'验收完成，全部规则通过':'验收完成，请查看问题记录',!result.valid);
});
$('exportRules').onclick=action(()=>download('contract.json',JSON.stringify(checkContract(JSON.parse($('rules').value)),null,2)));
$('exportReport').onclick=()=>{if(report)download('validation-report.json',JSON.stringify(report,null,2));};
$('demo').onclick=action(()=>{$('baseline').value='id,score,cohort,date\nP001,82,A,2026-11-01\nP002,91,B,2026-11-02\nP003,75,A,2026-11-03\nP004,88,B,2026-11-04';$('candidate').value='id,score,cohort,date\nP005,84,A,2026-11-05\nP005,120,B,2026-11-06\nP007,,A,2026-02-30\nP008,79,B,2026-11-08';infer();$('run').click();});
