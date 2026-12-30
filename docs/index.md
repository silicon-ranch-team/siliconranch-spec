# Silicon Ranch Spec Driven Development Framework

A spec-driven development framework for Claude Code projects. Every change starts as a spec and follows the same rules, from idea to pull request. You use it through the `/srsp-*` commands in Claude Code and the `srsp` command-line tool, and you deliver a spec as one pull request or as a series of partial pull requests.

## What It Does

This framework guides a software development spec through its entire lifecycle:

```text
Spec → Explore → Propose → Apply → Archive/Done
```

At every stage, Claude presents the generated artifact and asks for explicit engineer approval. If the output is not good enough, the engineer can refine it in a loop until it meets the acceptance criteria.

## Get Started

1. Install the CLI: `npm install -g silicon-ranch-spec`
2. Initialize a project: `srsp init`
3. Create a spec: `srsp start my-feature`
4. Run `/srsp-explore` in Claude Code to clarify the spec.

- [Tutorial](tutorial.md)
- [Framework Guide](spec-driven-framework.md)
- [State Machine](state-machine.md)
- [Maturity Model](maturity.md)
- [Drift Detection](sync.md)
- [Traceability](coverage.md)
- [Reopening Specs](reopen.md)
- [Spec Reports](report.md)
- [CLI Reference](cli.md)
