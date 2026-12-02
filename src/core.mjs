/** Strict RFC-4180-style CSV reader. Logical record numbers include the header. */
export function parseCSV(input) {
  const text = input.replace(/^\uFEFF/, '');
  const rows = []; let row = [], field = '', quoted = false, closed = false;
  const cell = () => { row.push(field); field = ''; closed = false; };
  const record = () => { cell(); rows.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') { quoted = false; closed = true; }
      else field += c;
    } else if (c === '"') {
      if (field || closed) throw Error('CSV 引号位置不合法');
      quoted = true;
    } else if (c === ',') cell();
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; record(); }
    else { if (closed) throw Error('CSV 闭合引号后存在多余字符'); field += c; }
  }
  if (quoted) throw Error('CSV 存在未闭合的引号');
  if (field || row.length || closed) record();
  if (!rows.length) throw Error('CSV 不能为空');
  const headers = rows.shift();
  if (headers.some(h => !h.trim()) || new Set(headers).size !== headers.length) throw Error('列名不能为空或重复');
  if (rows.some(r => r.length !== headers.length)) throw Error('CSV 列数不一致，请检查分隔符');
  return {headers, rows};
}
const numberPattern = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
export const isNumber = v => numberPattern.test(v) && Number.isFinite(Number(v));
export function isDate(v) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
}
export function inferContract(data) {
  if (!data.rows.length) throw Error('至少需要一条样例记录');
  return {version:1, columns:data.headers.map((name, i) => {
    const values = data.rows.map(r => r[i]), nonempty = values.filter(v => v !== '');
    const numeric = nonempty.length && nonempty.every(isNumber) && !nonempty.some(v => /^0\d/.test(v));
    const type = numeric ? 'number' : nonempty.length && nonempty.every(isDate) ? 'date' : 'string';
    return {name, type, required:nonempty.length === values.length, unique:new Set(values).size === values.length,
      ...(numeric ? {min:nonempty.reduce((a,v)=>Math.min(a,Number(v)),Infinity), max:nonempty.reduce((a,v)=>Math.max(a,Number(v)),-Infinity)} : {})};
  })};
}
export function checkContract(contract) {
  if (contract?.version !== 1 || !Array.isArray(contract.columns) || !contract.columns.length) throw Error('不支持的规则格式');
  const seen = new Set();
  for (const c of contract.columns) {
    if (!c || typeof c.name !== 'string' || !c.name || seen.has(c.name) || !['number','date','string'].includes(c.type)) throw Error('规则列名或类型无效');
    if (typeof c.required !== 'boolean' || typeof c.unique !== 'boolean') throw Error('required 和 unique 必须是布尔值');
    for (const k of ['min','max']) if (c[k] !== undefined && (typeof c[k] !== 'number' || !Number.isFinite(c[k]))) throw Error('数值边界必须是有限数字');
    if (c.min !== undefined && c.max !== undefined && c.min > c.max) throw Error('下界不能超过上界');
    seen.add(c.name);
  }
  return contract;
}
export function validate(data, contract) {
  checkContract(contract); const issues = [];
  const add = (row,column,rule,message) => issues.push({row,column,rule,message});
  for (const c of contract.columns) {
    const i = data.headers.indexOf(c.name), seen = new Set();
    if (i < 0) { add(1,c.name,'missing','缺少必需列'); continue; }
    data.rows.forEach((r,j) => {
      const v = r[i], row = j + 2;
      if (v === '') { if (c.required) add(row,c.name,'required','不能为空'); return; }
      if (c.unique && seen.has(v)) add(row,c.name,'unique','值重复'); seen.add(v);
      if (c.type === 'number') {
        if (!isNumber(v)) add(row,c.name,'type','需要有限数字');
        else { if (c.min !== undefined && Number(v) < c.min) add(row,c.name,'min',`低于下界 ${c.min}`); if (c.max !== undefined && Number(v) > c.max) add(row,c.name,'max',`高于上界 ${c.max}`); }
      }
      if (c.type === 'date' && !isDate(v)) add(row,c.name,'type','需要真实的 YYYY-MM-DD 日期');
    });
  }
  for (const h of data.headers) if (!contract.columns.some(c => c.name === h)) add(1,h,'extra','出现规则外的新列');
  const badRows = new Set(issues.filter(i => i.row > 1).map(i => i.row)).size;
  return {version:1, rows:data.rows.length, badRows, valid:issues.length === 0, issues};
}
export function profile(data) {
  return data.headers.map((name,i) => {
    const values = data.rows.map(r => r[i]), filled = values.filter(v => v !== '');
    const numbers = filled.filter(isNumber).map(Number);
    return {name, rows:values.length, missing:values.length-filled.length, distinct:new Set(filled).size,
      mean:numbers.length === filled.length && numbers.length ? numbers.reduce((a,b)=>a+b,0)/numbers.length : null};
  });
}
export function drift(base, next) {
  const previous = profile(base);
  return profile(next).map(p => { const old = previous.find(b => b.name === p.name); return {...p,newColumn:!old,
    missingDelta:old ? p.missing/(p.rows || 1)-old.missing/(old.rows || 1) : null,
    meanDelta:old?.mean != null && p.mean != null ? p.mean-old.mean : null}; });
}
