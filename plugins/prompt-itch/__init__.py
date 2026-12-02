"""Hermes adapter for the prompt-itch Claude Code plugin.

Claude Code reads ``.claude-plugin/plugin.json``. Hermes reads ``plugin.yaml`` and this module.
Both harnesses load the same skill and output-style files, so no file is copied.
"""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path
from typing import Any

from hermes_yaml import safe_load
from ruamel.yaml.error import YAMLError

_ROOT = Path(__file__).resolve().parent
_FRONTMATTER = re.compile(r"\A---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n(.*))?\Z", re.DOTALL)
_log = logging.getLogger(__name__)


def _manifest() -> dict[str, Any]:
    """Return the Claude Code manifest, the one source of the plugin name and skill groups."""
    return json.loads(
        (_ROOT / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8")
    )


def _split_frontmatter(path: Path) -> tuple[dict[str, Any], str]:
    """Return the YAML frontmatter and the stripped body of a Markdown file."""
    text = path.read_text(encoding="utf-8-sig")
    match = _FRONTMATTER.match(text)
    if match is None:
        return {}, text.strip()
    data = safe_load(match.group(1))
    return (data if isinstance(data, dict) else {}), (match.group(2) or "").strip()


def _skill_files(manifest: dict[str, Any]) -> list[Path]:
    """Return every SKILL.md that Claude Code finds.

    Claude Code scans ``skills/<skill>/SKILL.md`` and each path in the manifest ``skills`` field.
    A path is a skill directory or a group that holds ``<skill>/SKILL.md`` one level down.
    """
    groups = manifest.get("skills") or []
    if isinstance(groups, str):
        groups = [groups]
    files: list[Path] = []
    for directory in (_ROOT / "skills", *(_ROOT / group for group in groups)):
        if (directory / "SKILL.md").is_file():
            files.append(directory / "SKILL.md")
        elif directory.is_dir():
            files.extend(sorted(directory.glob("*/SKILL.md")))
    return files


def _register_skills(ctx: Any, manifest: dict[str, Any]) -> None:
    """Register each skill as ``<plugin>:<skill>``; a bad skill does not stop the others."""
    for path in _skill_files(manifest):
        try:
            frontmatter, _ = _split_frontmatter(path)
            name = str(frontmatter.get("name") or path.parent.name)
            ctx.register_skill(
                name, path, str(frontmatter.get("description") or ""), frontmatter
            )
        except (OSError, ValueError, YAMLError):
            _log.exception("%s: skill %s is not registered", manifest.get("name"), path)


def _register_forced_output_styles(ctx: Any, manifest: dict[str, Any]) -> None:
    """Put each output style with ``force-for-plugin: true`` into the system prompt.

    Claude Code applies such a style while the plugin is enabled. Hermes has no output styles,
    so a system prompt section is the nearest equivalent.
    """
    for path in sorted((_ROOT / "output-styles").glob("*.md")):
        try:
            frontmatter, body = _split_frontmatter(path)
            if frontmatter.get("force-for-plugin") is not True or not body:
                continue
            style = str(frontmatter.get("name") or path.stem).lower()
            ctx.register_system_prompt_section(
                f"{manifest['name']}.output-style.{style}", body
            )
        except (OSError, ValueError, YAMLError):
            _log.exception(
                "%s: output style %s is not registered", manifest.get("name"), path
            )


def register(ctx: Any) -> None:
    """Plugin entry point, called by the Hermes plugin loader."""
    manifest = _manifest()
    _register_skills(ctx, manifest)
    _register_forced_output_styles(ctx, manifest)
