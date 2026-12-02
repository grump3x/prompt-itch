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
