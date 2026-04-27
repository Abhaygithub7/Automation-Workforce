# AI Blog Workforce System
## File 07 — Validation System Full QC Checklist

---

# 1. Purpose of the Validation System

The Validation System is the final deterministic gate before publication.

Its purpose is to:

- Enforce all structural constraints
- Enforce SEO compliance
- Enforce ICP alignment
- Enforce Simon’s assigned objectives
- Enforce image governance rules
- Enforce accessibility standards
- Prevent hallucinated links
- Prevent scope violations

Validation is not advisory.
It is authoritative.

If validation fails beyond allowed retry limits, the session terminates as failed.

---

# 2. Validation Architecture

Validation Team Manager oversees four primary auditors:

1. Structural Auditor
2. SEO & GEO Compliance Auditor
3. Instruction Compliance Auditor
4. Visual & Accessibility Compliance Auditor

Each auditor produces structured findings.

Validation passes only if all auditors return PASS.

---

# 3. Structural Auditor Checklist

## 3.1 Word Count

- Total word count between 1000 and 1500
- No padding content
- No repetitive filler

## 3.2 Heading Structure

- Exactly one H1
- Logical H2 hierarchy
- H3 used only under valid H2
- No heading level skipping
- No empty sections

## 3.3 Section Integrity

- All outline sections present
- No missing strategic sections
- Logical progression maintained

## 3.4 Readability & Tone Compliance

- Readability matches ICP target set by Simon in Phase 4 (`readability_target` from session state)
- Sentence structure aligns with ICP style brief (`icp_style_brief` from session state)
- Tone register matches ICP expectations
- Domain-appropriate vocabulary used (technical terms permitted when ICP profile allows)
- Paragraphs limited in length

Readability targets are dynamic per session, not a fixed grade level. The ICP Specialist defines the target range during the Strategic Roundtable, and Simon locks it.

If readability significantly deviates from the ICP target → FAIL.

---

# 4. SEO & GEO Compliance Auditor Checklist

## 4.1 Keyword Enforcement

- Primary keyword present in H1
- Primary keyword naturally used in first 150 words
- Secondary keywords used naturally
- No keyword stuffing

## 4.2 Meta Elements

- Meta title within optimal character range
- Meta description within optimal character range
- Meta description compelling and aligned to intent

## 4.3 Search Intent Alignment

- Content matches classified intent
- No intent drift

## 4.4 Internal Linking

- Links only from client_urls table
- No hallucinated URLs
- Anchor text relevant
- Links contextually placed

## 4.5 External Linking

- Links only from external_authority_urls table
- No fabricated domains
- Links relevant and helpful

## 4.6 Schema & FAQ

- FAQ included if required by SEO blueprint
- Schema blocks present if required
- Structured format valid

## 4.7 Accessibility Requirements

- Clear descriptive headings
- No vague anchor text like "click here"
- Logical reading order

## 4.8 GEO Compliance

- Key entities from GEO blueprint present in content
- At least one clear definition per major concept introduced
- Citation-ready statements present (concise, factual, standalone sentences)
- Structured claims format used where specified in blueprint
- Entity density meets minimum threshold defined in SEO & GEO blueprint
- No vague or unattributable claims where specificity was required

---

# 5. Instruction Compliance Auditor Checklist

## 5.1 Simon Objective Alignment

- Blog objective clearly fulfilled
- Strategic positioning reflected
- Success metric aligned

## 5.2 ICP Alignment

- Tone matches ICP awareness level and ICP style brief from session state
- Readability matches ICP-derived readability_target from session state
- Pain points addressed accurately
- Objections acknowledged
- Messaging consistent with brand positioning
- Differentiation angle (locked in Phase 4) is evident in content

## 5.3 Business Relevance

- CTA present if required
- CTA contextual and not forced
- Value proposition reinforced

---

# 6. Visual & Accessibility Compliance Auditor Checklist

## 6.1 Image Count

- Exactly 2 images
- 1 banner
- 1 in-article

## 6.2 Element Count

- Each image has maximum 2 visual elements

## 6.3 Prohibited Content

- No humans
- No faces
- No silhouettes
- No generic icons
- No emojis
- No timeline layouts
- No cluttered compositions

## 6.4 Spacing Requirements

- Prompt includes ample spacing guidance
- Balanced layout described
- Clear separation between elements

## 6.5 Text Overlay Rules

- Text overlay rare
- If used, minimal and explanatory
- US number formatting used
- Text does not dominate image

## 6.6 Alt Text & Metadata

- Alt text present
- Alt text meaningful
- Alt text not decorative
- Caption present
- Title present

---

# 7. URL Integrity Validation

System must verify:

- All internal links exist in client_urls
- All external links exist in external_authority_urls
- No hard-coded links outside database

If mismatch detected → FAIL.

---

# 8. Structural Integrity of Markdown

- Markdown valid
- No broken formatting
- Image placement markers valid
- JSON conversion markers intact

---

# 9. Validation Output Format

Each auditor returns:

```
## Auditor Name

Status: PASS | FAIL

Issues Found:
1.
2.
3.

Severity Level:
Minor | Moderate | Major

Recommended Fixes:
```

Validation Team Manager compiles:

```
## Final Validation Decision

Overall Status: PASS | FAIL

Blocking Issues:

Routed To:

Retry Count:
```

---

# 10. Retry Logic

If FAIL:

- Route only to responsible team
- Increment retry counter
- Allow maximum 1 retry

If second failure:

- Mark session FAILED
- Persist full trace
- Require manual review

---

# 11. Severity Classification

Minor:
- Small clarity issue
- Minor formatting problem

Moderate:
- SEO inconsistency
- Weak ICP alignment

Major:
- Word count violation
- Hallucinated URL
- Image rule violation
- Intent mismatch
- Missing required section

Major issues require correction before approval.

---

# 12. Deterministic Enforcement Principle

Validation does not negotiate.

If rule exists → it is enforced.

Simon cannot override structural or compliance failures.

---

# 13. Logging Requirements

Store:

- Individual auditor reports
- Final decision
- Retry count
- Resolution path

Logged into:

- blog_session_phases
- agent_logs

---

# 14. Summary

The Validation System ensures:

- Structural integrity
- SEO compliance
- Brand alignment
- Accessibility compliance
- Image governance enforcement
- URL integrity
- Deterministic publication control

No blog is exported without passing all required checks.

---

End of File 07

