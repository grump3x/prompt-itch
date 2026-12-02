"""Hermes Agent adapter for prompt-itch.

Hermes does not read `.claude-plugin/`. This module gives Hermes the same plugin: every skill
in `skills/<skill>/SKILL.md` as `prompt-itch:<skill>`.
"""

from __future__ import annotations

import logging
import re
from pathlib import Path

from hermes_yaml import safe_load

ROOT = Path(__file__).resolve().parent
PLUGIN = "prompt-itch"
logger = logging.getLogger(__name__)

_FRONTMATTER = re.compile(r"\A---\r?\n(.*?)\r?\n---\r?\n", re.DOTALL)


def _frontmatter(skill_md: Path) -> dict:
    match = _FRONTMATTER.match(skill_md.read_text(encoding="utf-8"))
    meta = safe_load(match.group(1)) if match else None
    return meta if isinstance(meta, dict) else {}


def register(ctx) -> None:
    for skill_md in sorted((ROOT / "skills").glob("*/SKILL.md")):
        try:
            meta = _frontmatter(skill_md)
            name = meta.get("name") or skill_md.parent.name
            ctx.register_skill(name, skill_md, meta.get("description", ""), meta)
        except Exception as exc:  # one bad skill must not drop the others
            logger.warning("%s: skill %s not registered: %s", PLUGIN, skill_md, exc)
