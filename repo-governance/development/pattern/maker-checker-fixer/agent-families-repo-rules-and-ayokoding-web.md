---
description: "Two agent families using this pattern."
when_to_use: "Use for repo-wide rules or ayokoding-web content."
---

# Agent Families — repo-rules and ayokoding-web

## 1. repo-rules-\* (Repository Consistency)

**Domain**: Repository-wide consistency across agents, conventions, AGENTS.md, and documentation

**Agents**:

- **rules-maker** (🟦 Maker) - Propagates rule changes across multiple files
- **rules-checker** (🟩 Checker) - Validates consistency, generates audit reports
- **rules-propagation** (workflow, not an agent) - Sole writer of every rule edit

**Use Case**: Maintaining consistency when adding/modifying conventions or standards

**Example**:

```
1. rules-maker: Add new emoji usage rule to convention doc + update AGENTS.md + update agents
2. rules-checker: Validate all files comply with new rule
3. rules-propagation: Write every fix for non-compliant files found in the audit
```

## 2. apps-ayokoding-web-\* (Content for ayokoding-web)

**Domain**: content for ayokoding-web (the Go app) - learning content, blog posts, by-example tutorials

**Agents (General/By-Example/In-the-Field)**:

- **apps-ayokoding-web-general-maker** (🟦 Maker) - Creates general learning content following conventions
- **apps-ayokoding-web-by-example-maker** (🟦 Maker) - Creates by-example tutorials with annotated code
- **content-checker** (🟩 Checker) - Validates general content (frontmatter, links, quality)
- **tutorial-by-example-checker** (🟩 Checker) - Validates by-example tutorial quality (coverage, annotations)
- **content-fixer** (🟨 Fixer) - Fixes general content issues
- **tutorial-by-example-fixer** (🟨 Fixer) - Fixes by-example tutorial issues
- **apps-ayokoding-web-in-the-field-maker** (🟦 Maker) - Creates in-the-field tutorials from real-world experiences
- **tutorial-in-the-field-checker** (🟩 Checker) - Validates in-the-field tutorial quality
- **tutorial-in-the-field-fixer** (🟨 Fixer) - Applies validated fixes to in-the-field tutorials

**Agents (Factual Accuracy)**:

- **content-checker** (🟩 Checker) - Validates factual accuracy of ayokoding-web content using WebSearch/WebFetch. Verifies command syntax, versions, code examples, external references with confidence classification
- **content-fixer** (🟨 Fixer) - Applies validated fixes from facts-checker audit reports

**Agents (Link Validation)**:

- **apps-ayokoding-web-link-checker** (🟩 Checker) - Validates links in ayokoding-web content following absolute path convention (/docs/path without .md). Checks internal and external links
- **apps-ayokoding-web-link-fixer** (🟨 Fixer) - Applies validated fixes from link-checker audit reports

**Use Case**: Creating and validating educational content for ayokoding-web

**Example (General Content)**:

```
1. apps-ayokoding-web-general-maker: Create TypeScript tutorial with bilingual content
2. content-checker: Validate frontmatter, links, navigation, weight ordering
3. content-fixer: Apply validated fixes from audit
```

**Example (By-Example Tutorial)**:

```
1. apps-ayokoding-web-by-example-maker: Create Golang by-example with 75-90 annotated examples
2. tutorial-by-example-checker: Validate 95% coverage, annotations, self-containment
3. tutorial-by-example-fixer: Apply validated fixes from audit
```
