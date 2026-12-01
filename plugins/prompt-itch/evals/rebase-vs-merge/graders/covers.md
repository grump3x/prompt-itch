---
type: llm
---

Compared with the reference answer below, the answer keeps its main points about how rebase and merge differ and says nothing that contradicts it.

Reference answer:

## Both commands do the same job

`git merge` and `git rebase` both take the work from one branch and combine it with another. The difference is how the history looks afterward.

Starting point: you branched `feature` off `main`, and both branches have new commits since then.

```
          A---B---C  feature
         /
    D---E---F---G  main
```

## git merge

```bash
git checkout feature
git merge main
```

Merge makes a new **merge commit** (`M`) with two parents. It joins the two lines of history and leaves every existing commit as it was:

```
          A---B---C---M  feature
         /           /
    D---E---F---G----
```

- **Non-destructive:** commits A, B and C keep their hashes.
- **Keeps the real history:** you can see that work happened in parallel and when the branches were joined.
- **Conflicts are resolved once**, in the merge commit.
- **Drawback:** history can fill up with merge commits and become hard to read, especially if you merge `main` into your branch often.

(If `main` had no new commits, Git does a *fast-forward* and just moves the pointer. No merge commit is made unless you pass `--no-ff`.)

## git rebase

```bash
git checkout feature
git rebase main
```

Rebase **replays** your commits on top of the target branch. Step by step:

1. Find the common ancestor of the two branches (`E`).
2. Save the changes each of your commits made (A, B, C) as patches.
3. Move `feature` to point at the tip of `main` (`G`).
4. Apply each patch in order, making **new commits** A′, B′ and C′.

```
                  A'--B'--C'  feature
                 /
    D---E---F---G  main
```

- **Linear history:** it looks as if you started your work from the latest `main`.
- **Rewrites history:** A′, B′ and C′ have different hashes from A, B and C, even when the content is the same. The originals stay reachable through `git reflog` for a while.
- **Conflicts are resolved commit by commit.** You fix a conflict, then run `git rebase --continue`. You can also use `--skip` to drop a commit or `--abort` to cancel the whole rebase.
- After a rebase, merging `feature` into `main` is a clean fast-forward.

### Interactive rebase

`git rebase -i <base>` lets you edit commits while they're being replayed. You can reorder them, `squash` or `fixup` several into one, `reword` messages, `edit` a commit's contents, or `drop` commits. It's the usual way to tidy a branch before opening a PR.

## The golden rule

**Don't rebase commits that other people have already pulled.** Rebase replaces commits with new ones. Anyone who based work on the old commits will end up with duplicate or diverged history. Rebasing your own unpushed or private branch is fine. If you must rewrite a branch you've already pushed, use `git push --force-with-lease` rather than `--force`. It refuses to push if someone else has pushed to that branch in the meantime.

## Side-by-side

| | `merge` | `rebase` |
|---|---|---|
| History shape | Branching, with merge commits | Linear |
| Changes existing commits? | No | Yes (new hashes) |
| Safe on shared branches? | Yes | Only if nobody else has the commits |
| Conflict resolution | Once | Once per replayed commit |
| Shows when branches joined | Yes | No |
| Cleans up commits | No | Yes, with `-i` |

## A common workflow

- **Rebase locally** to keep your feature branch current and tidy: `git pull --rebase`, or `git rebase main`, then `git rebase -i` to squash fixup commits.
- **Merge when integrating** the finished branch into `main`. Teams choose a merge commit, squash-merge, or rebase-merge depending on how they want `main`'s history to look.

In short, merge keeps history exactly as it happened, and rebase rewrites it to look cleaner.
