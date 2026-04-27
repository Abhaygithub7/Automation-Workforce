# AI Blog Workforce System
## File 04 — Collaboration & Structured Debate Mechanics

---

# 1. Collaboration Philosophy

The workforce does not operate in a waterfall model.

No agent completes work and passes it forward without review.

Instead, collaboration follows a structured debate system where:

- Sub-agents propose domain-specific perspectives
- Team managers synthesize
- Cross-team critique occurs
- Simon resolves
- Decisions are locked before advancing

All collaboration is deterministic and logged.

---

# 2. Communication Architecture

Agents do not directly communicate with each other.

All communication flows through:

1. Shared Workspace State
2. Team Manager synthesis layers
3. Simon’s final resolution layer

This prevents uncontrolled drift and recursive feedback loops.

---

# 3. Standard Debate Round Structure

Every collaborative phase follows the same core structure.

## Step 1 — Proposal Phase

Each relevant sub-agent produces a structured proposal.

Proposal must include:

- Observations
- Requirements
- Risks
- Recommendations
- Confidence level

No agent may exceed its domain boundary.

---

## Step 2 — Team Synthesis Phase

Team Manager:

- Reviews all sub-agent proposals
- Removes redundancy
- Resolves internal contradictions
- Produces unified team position
- Highlights unresolved tradeoffs

Output must include:

- Agreed positions
- Internal disagreements
- Open risks
- Escalation items for cross-team review

---

## Step 3 — Cross-Team Critique Phase

Each Team Manager critiques the other teams.

Critique requirements:

- 1–3 risks identified
- 1–3 alignment opportunities identified

Risks must be concrete.
Alignment opportunities must be constructive.

No vague statements allowed.

---

## Step 4 — Simon Resolution Phase

Simon:

- Reviews all team syntheses
- Reviews cross-team critiques
- Resolves conflicts
- Sets non-negotiables
- Defines locked constraints
- Approves advancement to next phase

Simon’s decision is final for that phase.

---

# 4. Structured Output Contract for Debate

All agents must return machine-parseable markdown blocks.

## Standard Format

```
## Agent Name

Observations:

Requirements:

Risks:
1.
2.
3.

Recommendations:

Confidence Level:
Low | Medium | High
```

Team Managers must use:

```
## Team Synthesis — [Team Name]

Agreed Positions:

Internal Conflicts:

Open Risks:

Escalation Items:
```

Simon must return:

```
## Simon Resolution

Approved Decisions:

Rejected Proposals:

Locked Constraints:

Next Phase Authorization:
Approved | Revision Required
```

---

# 5. Domain Boundary Enforcement

Each agent has strict domain limits.

Examples:

- SEO agents cannot rewrite narrative tone.
- Editorial agents cannot redefine keyword clusters.
- Marketing agents cannot alter heading hierarchy without editorial review.
- Image team cannot alter strategic positioning.
- Differentiation Strategist cannot override SEO structural requirements.
- SEO team cannot override ICP-derived readability and tone targets set by Simon.

If a proposal exceeds domain scope:

- Flag as boundary violation
- Route to appropriate team

---

# 6. Conflict Resolution Rules

When teams disagree:

1. Each side must state objective reasoning
2. Each must quantify risk level
3. Simon evaluates based on:
   - Search intent alignment
   - ICP alignment
   - Business objective
   - Content differentiation strength
   - Structural coherence
   - Constraint compliance
   - GEO visibility impact

Simon must document rationale.

---

# 7. Risk Escalation Protocol

Risks categorized as:

- Minor (stylistic)
- Moderate (structural impact)
- Major (intent misalignment, compliance risk)

Major risks require Simon decision before advancing.

---

# 8. Loop Control Mechanism

To prevent infinite debate:

- Each phase has defined max iterations
- If unresolved after max loops:
  - Simon must choose dominant direction
  - Decision locked
  - Execution proceeds

No open-ended negotiation allowed.

---

# 9. Logging Requirements

For each debate phase, system logs:

- Agent proposals
- Team syntheses
- Cross-team critiques
- Simon resolution
- Loop count
- Duration

Stored in:

- blog_session_phases
- agent_logs

Ensures reproducibility and debugging capability.

---

# 10. Collaboration Integrity Safeguards

The system must prevent:

- Circular argument loops
- Scope creep
- Role overlap
- Decision reversals after lock
- Silent overrides

Locked decisions cannot be changed unless:

- Simon explicitly reopens phase
- Justification logged

---

# 11. Performance Feedback Integration (Future Phase)

When learning layer is added:

Data Intelligence Agent may inject:

- Historical performance patterns
- Title format performance
- Image performance trends

These are treated as advisory inputs during Proposal Phase.

Simon retains final authority.

---

# 12. Core Principles Summary

1. Structured debate, not free conversation
2. Deterministic flow control
3. Clear domain boundaries
4. Logged decisions
5. Limited iteration loops
6. Simon as final authority

This ensures collaboration without cha