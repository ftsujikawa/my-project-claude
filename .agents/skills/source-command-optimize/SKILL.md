---
name: "source-command-optimize"
description: "Analyze code for performance issues and suggest optimizations"
---

# source-command-optimize

Use this skill when the user asks to run the migrated source command `optimize`.

## Command Template

# Code Optimization

Review the provided code for the following issues in order of priority:

1. **Performance bottlenecks** - identify O(n²) operations, inefficient loops
2. **Memory leaks** - find unreleased resources, circular references
3. **Algorithm improvements** - suggest better algorithms or data structures
4. **Caching opportunities** - identify repeated computations
5. **Concurrency issues** - find race conditions or threading problems

Format your response with:
- Issue severity (Critical/High/Medium/Low)
- Location in code
- Explanation
- Recommended fix with code example

---
**Last Updated**: August 4, 2026
**Codex Version**: 2.1.220
**Sources**:
- https://code.Codex.com/docs/en/commands
**Compatible Models**: Codex Fable 5.2, Codex Fable 5.1, Codex Fable 5, Codex Opus 5.5, Codex Opus 5, Codex Sonnet 5.5, Codex Sonnet 5, Codex Sonnet 4.6, Codex Opus 4.8, Codex Haiku 5.5, Codex Haiku 4.5
