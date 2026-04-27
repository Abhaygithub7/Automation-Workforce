# Agent Prompt Templates — Design

## Goal

Replace the generic 2-line system prompts in `invoke-agent.ts` with rich, domain-specific prompt templates for all 26 agents. Each agent gets a detailed system prompt covering expertise, responsibilities, constraints, and expected output format.

## Architecture

### Core Types

```typescript
interface PromptTemplate {
  agentId: string;
  systemPrompt: string;       // Domain expertise, responsibilities, constraints
  outputFormat: string;        // Expected markdown response structure
  stepPrompts: {
    propose?: (ctx: SessionContext, task: string) => string;
    synthesize?: (proposals: string[], task: string) => string;
    critique?: (syntheses: string[]) => string;
    resolve?: (syntheses: string[], critiques: string[]) => string;
  };
}
```

### File Layout (by team)

```
src/prompts/
  prompt-registry.ts          # getPromptTemplate(agentId), central lookup
  types.ts                    # PromptTemplate interface
  orchestration-prompts.ts    # Simon (1 agent)
  seo-prompts.ts              # SEO team (4 agents)
  editorial-prompts.ts        # Editorial team (4 agents)
  marketing-prompts.ts        # Marketing team (6 agents)
  image-prompts.ts            # Image team (5 agents)
  validation-prompts.ts       # Validation team (5 agents)
  data-intelligence-prompts.ts # Data Intelligence (1 agent)
```

### Integration Point

Update `invoke-agent.ts` to look up the prompt template and use the rich system prompt instead of the current generic one. The debate round in `debate-round.ts` will use `stepPrompts` to build step-specific user prompts.

### Output Formats (3 variants by role)

**Sub-agents (specialists/executors)** — Proposal format:
```markdown
## [Agent Name]
Observations: ...
Requirements: ...
Risks: 1-3 items
Recommendations: ...
Confidence Level: Low | Medium | High
```

**Team managers** — Synthesis + Critique formats:
```markdown
## Team Synthesis — [Team]
Agreed Positions: ...
Internal Conflicts: ...
Open Risks: ...
Escalation Items: ...
```

**Simon** — Resolution format:
```markdown
## Simon Resolution
Approved Decisions: ...
Rejected Proposals: ...
Locked Constraints: ...
Next Phase Authorization: Approved | Revision Required
```

## Sprint Plan

1. **Sprint 13**: `PromptTemplate` type + `prompt-registry.ts` with `getPromptTemplate()` + tests
2. **Sprint 14**: `orchestration-prompts.ts` (Simon) + `seo-prompts.ts` (4 agents) + tests
3. **Sprint 15**: `editorial-prompts.ts` (4 agents) + `marketing-prompts.ts` (6 agents) + tests
4. **Sprint 16**: `image-prompts.ts` (5 agents) + `validation-prompts.ts` (5 agents) + `data-intelligence-prompts.ts` (1 agent) + tests
5. **Sprint 17**: Wire into `invoke-agent.ts` and `debate-round.ts` + integration tests
