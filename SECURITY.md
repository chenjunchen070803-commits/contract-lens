# Security model

All application file content is processed in browser memory; no upload endpoint exists. The static preview binds only to 127.0.0.1. Hosting access logs, browser extensions, OS compromise and downloaded exports are outside the application boundary.

ShareSafe is a rule-based assistance tool, not a guarantee of anonymization. Review output manually. It handles plain text only; do not assume a PDF, image, spreadsheet or document has been sanitized. Exported summaries exclude raw matches. Evidence exports contain filenames, claims and notes, which may themselves be sensitive.

Please use GitHub private vulnerability reporting when enabled by the repository owner. Do not publish real exploit payloads containing personal data in an issue. The current version has not undergone an independent security audit.
