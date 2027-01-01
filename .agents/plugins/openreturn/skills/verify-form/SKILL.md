---
name: verify-form
description: Run every gate for a form change (typecheck, lint, unit, integration, golden values, and the PDF fill of the scenarios and catalogs) and list the form's unsupported lines for the PR body. Use as the last step before a PR that adds or changes a form.
argument-hint: <form>  e.g. federal/8959
---

# Verify a form

Target (from the user's request): the form (`federal/<short>` or `state/<st>/<short>`).

1. Run `.agents/plugins/openreturn/skills/verify-form/check.sh <form>` from the repo root, after `npm run install:all`. It stops at the first gate that fails. A person or another agent can run the same script.
2. If a gate fails, report the gate and its output. Fix it with the skill that owns the part: `catalog-form-fields`, `register-form` or `write-binding-rules`. Never edit an `expected.ts` to make a golden test pass.
3. When every gate passes, read the `unsupported` entries in the form's `bindings.ts`. These lines are left for a person.
4. Open the form in the desktop app (`npm run sandbox`, Forms & PDFs) when a return there files it, or ask the user to: the app shows the lines and the filled PDF.
5. Report:
   - each gate and its result
   - the last lines of `form-status`
   - the `unsupported` list as a table (fieldId, reason), ready for the PR body
