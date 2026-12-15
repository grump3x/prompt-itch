---
type: llm
---

The Answer section answers the question directly: it says how Airflow uses branches, tags and version numbers for releases. It says nothing that contradicts the reference below.

Reference, checked on 2026-12-15 in the apache/airflow repository:

- Versions follow strict SemVer since Airflow 2.0.0: MAJOR for breaking changes, MINOR for new features, PATCH for bug fixes and doc-only changes.
- Each MINOR line has two branches, `vX-Y-test` and `vX-Y-stable`. All `X.Y.*` releases come from that line.
- Before the first release candidate of a new MINOR, `vX-Y-test` follows `main`. From `X.Y.0rc1`, changes reach it only by cherry-pick.
- Tags are the plain version: `X.Y.ZbN` for a beta, `X.Y.ZrcN` for a release candidate, `X.Y.Z` for the final release.
- A release candidate goes to a PMC vote. The final release is the voted RC artifacts, renamed without the rc suffix.
- Providers, the Helm chart and Task SDK have their own versions and prefixed tags.
