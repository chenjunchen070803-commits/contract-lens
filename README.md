# Contract Lens

**Turn a CSV handoff into an explicit, repeatable acceptance check.**

面向小团队的数据交付验收台：样例推断规则、人工调整契约、新数据逐行验证、描述性分布变化对比。

## Use it

1. Paste/import a UTF-8 baseline CSV and click **生成规则**.
2. Review inferred types, required flags, uniqueness and numeric bounds. A small sample does not define business truth.
3. Paste/import the candidate CSV and click **运行验收**.
4. Inspect issues by logical record number, column, rule and message.
5. Export reusable rules or the complete JSON validation report.

The complete demo has 4 candidate records, 2 problematic records and 4 rule issues (duplicate ID, out-of-range score, missing score and impossible date).

## Contract format

```json
{"version":1,"columns":[
  {"name":"id","type":"string","required":true,"unique":true},
  {"name":"score","type":"number","required":true,"unique":false,"min":0,"max":100}
]}
```

Types: `string`, `number`, `date` (strict calendar `YYYY-MM-DD`). Missing and unexpected columns are schema issues. Record numbers include the header and count quoted multiline values as one record. Blank string is missing; whitespace is preserved. Uniqueness compares raw text and skips empty optional cells, so `1` and `1.0` are distinct. Numeric strings with leading zeros are inferred as string identifiers. Header matching is exact and case-sensitive.

The CSV reader supports UTF-8 BOM, LF/CRLF, escaped quotes, quoted newlines and empty trailing fields. It rejects ragged rows, malformed quotes, duplicate/blank headers. Separator is comma; other formats require conversion.

## Drift

Displays missing counts, nonempty distinct counts, missing-rate change in percentage points and mean difference for entirely numeric nonempty columns. These are descriptive comparisons, not hypothesis tests or alerts with calibrated thresholds.

## Engine API

```js
import {parseCSV,inferContract,validate} from './core.mjs';
const baseline=parseCSV('id,score\nA,90\nB,80');
const contract=inferContract(baseline);
const report=validate(parseCSV('id,score\nA,100'),contract);
```

## Limits and development

5 MB per imported text file. Runs on the main thread; large data may pause rendering. No SQL connectors, streaming, ODCS compatibility, nested JSON or cross-column rules. Report includes column names and bounds but not raw cell values. No automatic persistence. Requires Node 22+ for development: `npm test`, `npm run build`, `npm start`. MIT licensed.
