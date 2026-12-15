---
type: llm
---

Compared with the reference below, the answer explains how Apache Airflow makes releases: version numbers, release branches, how changes reach a release, tags and the vote. It says nothing that contradicts the reference.

Reference, checked on 2026-12-15 in the apache/airflow repository (README.md, dev/README_RELEASE_AIRFLOW.md, dev/WHAT_GOES_INTO_THE_NEXT_RELEASE.md, branch and tag lists):

- Versions follow strict SemVer since Airflow 2.0.0: MAJOR for breaking changes, MINOR for new features, PATCH for bug fixes and doc-only changes.
- Each MINOR line has two branches: `vX-Y-test` and `vX-Y-stable`, for example `v3-4-test` and `v3-4-stable`. All `X.Y.*` releases come from that line.
- Before the first release candidate of a new MINOR, the release manager fast-forwards `vX-Y-test` to `main`, so all changes merged to `main` go into the next beta (`X.Y.0b1`, `X.Y.0b2`). A beta has no vote.
- From `X.Y.0rc1`, `vX-Y-test` stops following `main`. Changes reach it only by cherry-pick. Maintainers mark a PR with the next patch milestone or a `backport-to-vX-Y-test` label. The release manager decides which changes to cherry-pick. A patch release takes only bug fixes.
- A PR syncs `vX-Y-test` into `vX-Y-stable` for a release candidate.
- Tags are the plain version: `X.Y.ZbN` for a beta, `X.Y.ZrcN` for a release candidate, `X.Y.Z` for the final release.
- A release candidate goes to a vote on the dev@airflow.apache.org list for at least 72 hours, until 3 binding +1 votes from PMC members. The final release is the voted RC artifacts, renamed without the rc suffix.
- Providers, the Helm chart, Task SDK, airflow-ctl and API clients have their own SemVer versions and tags, for example `providers-amazon/9.9.1rc1`, `helm-chart/1.9.0rc1`, `task-sdk/1.4.1rc1`. Providers are released from `main`, not from the stable branches.
