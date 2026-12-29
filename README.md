# prompt-itch

A Claude Code plugin marketplace.

## Install

In Claude Code:

```
/plugin marketplace add grump3x/prompt-itch
/plugin install prompt-itch@prompt-itch
```

From the terminal:

```
claude plugin marketplace add grump3x/prompt-itch
claude plugin install prompt-itch@prompt-itch
```

In Hermes Agent:

```
hermes plugins install "grump3x/prompt-itch#plugins/prompt-itch" --enable
```

Hermes reads `plugins/prompt-itch/plugin.yaml` and `__init__.py`, and Claude Code ignores them. The
adapter registers the same skills as `prompt-itch:<skill>`. An output style with
`force-for-plugin: true` becomes plugin context in each new Hermes session, because Hermes has no
output styles.

## Calls to user-invoked skills

The Skill tool refuses a skill that sets `disable-model-invocation: true`, so one skill cannot call
such a skill. The hooks module `plugins/prompt-itch/hooks/skill-gate.ts` removes that limit. When the
Skill tool refuses such a skill, the module loads the skill's `SKILL.md` and gives its text to the
model. It acts only when the skill is in the command list and its own frontmatter sets
`disable-model-invocation: true`. All other calls go on unchanged. The skill can come from any
installed plugin, from a `CLAUDE_CODE_PLUGIN_DIRS` folder, or from `.claude/skills` and
`~/.claude/skills`.

The list of available skills does not show these skills to the model. A `SessionStart` hook tells the
model that it can call them with the Skill tool when a prompt or a skill asks for one. A `SubagentStart`
hook tells each sub-agent the same. The text is in `plugins/prompt-itch/hooks/session-start.md`.

As the Skill tool does, the module removes the frontmatter, replaces `$ARGUMENTS`, `$ARGUMENTS[N]`,
`$N`, `${CLAUDE_PLUGIN_ROOT}` and `${CLAUDE_SKILL_DIR}`, and puts the output of each `` !`command` ``
in its place.

Limits:

- The module runs `` !`command` `` with `bash -c`, without the permission check of Claude Code. It
  does not run `` ```! `` blocks.
- It ignores `allowed-tools`, `model`, `context: fork` and `${CLAUDE_SESSION_ID}` of the loaded
  skill.
- It finds a `--plugin-dir` plugin only after the session expanded one of its skills. Use
  `CLAUDE_CODE_PLUGIN_DIRS` for such a plugin.
- Hermes does not load the module. It does not need it: Hermes does not block these skills.
