# Publishing Gridster

Merge feature PRs into `main` after the `verify` and `browser` checks pass.
Run `pnpm check`, `pnpm build`, and `pnpm pack:check` locally to check the
source and test both entry points in the packed archive.

## Prepare a stable version

From a clean, up-to-date checkout of `main`, run `pnpm release` and choose a
stable version. Use `pnpm release --release patch` for a patch increment.

Bumpp updates only `packages/gridster/package.json` and pushes a
`release/vX.Y.Z` branch. Open the PR with GitHub CLI or follow the link printed
by bumpp. Review the version and the changes since the last tag before merging.

## Publish and verify

When a release PR from this repository merges into `main`,
[the publish workflow](../.github/workflows/publish.yml) checks the branch name
against the package version. It tags the merge commit, attaches the verified
tarball to the GitHub Release, and publishes the same tarball to npm with
provenance. Ordinary PRs do not publish packages.

Configure [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
for `@wry-smile/gridster` with the GitHub repository `wry-smile/gridster` and
workflow filename `publish.yml`. Leave the environment blank and allow publishing.

Check the GitHub Release attachment and run `npm view @wry-smile/gridster version`.
If npm authentication fails, fix the trust configuration and select
**Re-run failed jobs** on the original Publish run to reuse its artifact.
