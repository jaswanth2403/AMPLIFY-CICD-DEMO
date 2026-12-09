# Amplify CI/CD Demo

A sample HTML, CSS, and JavaScript app for learning how to validate pull requests with GitHub Actions and deploy a static site with AWS Amplify Hosting.

## What is the complete flow?

Edit locally → commit → push a feature branch → open a PR into `main` → pass CI → merge → Amplify deploys `main`.

| Tool | Role |
| --- | --- |
| Git | Tracks local changes in commits and branches. |
| GitHub | Hosts the repository, pull requests, and branch rules. |
| GitHub Actions | Runs the homepage check on pull requests. |
| AWS Amplify Hosting | Publishes the production site when the connected branch updates. |

## Setup order at a glance

Do the setup in this order, so that no step blocks a later one:

1. Push the app to `main`.
2. Connect Amplify to `main`.
3. Add the CI workflow to `main` (by pushing it directly, before any rules exist).
4. Open a PR into `main` and let the check pass once.
5. Create the ruleset that requires the check.
6. Test the required check with a failing PR.

## How do I push the app to GitHub for the first time?

Create an empty GitHub repository (no README, `.gitignore`, or license, so the first push does not conflict). For a new local project, run the following from the app directory. Review `git status` before committing, and replace the example URL with your repository URL.

```bash
git init
git add .
git status
git commit -m "Add static sample app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

## How do I deploy this static app to Amplify?

In Amplify Hosting, connect your GitHub repository and select `main` as the production branch. In the build settings, set the output directory (`baseDirectory`) to `/` if `index.html` is at the repository root. If it lives in a folder such as `public/`, set `baseDirectory` to that folder instead. This demo uses plain HTML, CSS, and JavaScript, so Amplify can publish those files directly without an `npm install` or build step. Start the first deployment and open the Amplify URL once it succeeds.

> **Keep the paths consistent.** The CI check below looks for the homepage at the same path Amplify publishes from. If you move `index.html` into `public/`, update the check to `test -s public/index.html`.

## Why did pushing directly to main deploy immediately?

With automatic deployments enabled, Amplify watches the connected branch. A direct push and a PR merge each update `main`, so either one can trigger a production deployment. A push to a feature branch leaves production on its current commit until the change reaches `main`.

## Do I need a GitHub Actions pipeline to deploy after merging a PR?

No. Amplify already handles continuous deployment (CD) from `main`. The GitHub Actions workflow adds continuous integration (CI) checks to the PR before you merge. This workflow runs only on pull requests into `main`. Pushes, including direct pushes to `main`, do not trigger it.

## Where does the CI workflow go, and what does it do?

Put this file at `.github/workflows/ci.yaml` relative to the repository root. Both `.yaml` and `.yml` work.

```yaml
name: Website CI

on:
  pull_request:
    branches: [main]

jobs:
  check-homepage:
    runs-on: ubuntu-latest
    steps:
      - name: Get the code
        uses: actions/checkout@v5

      - name: Check that index.html exists and has content
        run: test -s index.html
```

- `pull_request.branches` filters by the PR's destination branch. Opening a PR into `main` or pushing another commit to that PR triggers the workflow.
- `ubuntu-latest` supplies the machine, called a runner, that executes the job.
- `uses: actions/checkout@v5` runs version 5 of GitHub's checkout action, which places the code in the runner's workspace. Check the [checkout releases](https://github.com/actions/checkout/releases) for a newer major version and use the current one.
- `run: test -s index.html` executes a shell command. A missing or empty file fails the step. A nonempty homepage passes, even if the HTML or JavaScript has a bug. If your homepage is in a subfolder, change the path to match (for example, `test -s public/index.html`).

### How does the workflow get onto main?

GitHub only runs the workflow on a PR once the workflow file exists. Add it **before** you create the ruleset, while direct pushes to `main` are still allowed:

```bash
git switch main
git pull --ff-only origin main
mkdir -p .github/workflows
# create .github/workflows/ci.yaml with the content above
git add .github/workflows/ci.yaml
git commit -m "Add homepage CI check"
git push origin main
```

Then open any small PR into `main` (for example, a one-line text change) and let `check-homepage` pass. That passing run is what lets you select the check in the next step.

If you have already created the ruleset, add the workflow through a PR instead. A direct push to `main` will be rejected.

## Where do I make check-homepage mandatory?

1. Open the GitHub repo and go to **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.
2. Set enforcement to **Active**. Under **Target branches**, choose **Include default branch** if the default is `main`.
3. Turn on **Require a pull request before merging**. For solo practice, you can leave required approvals at zero.
4. Turn on **Require status checks to pass before merging**, select **Add checks**, and choose `check-homepage`. Save the ruleset.

If the check is missing from the list, let it pass on a PR targeting `main` first. GitHub's documentation says a check must have passed in the repository within the past seven days before it appears in the list. See [Troubleshooting required status checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/troubleshooting-required-status-checks).

## What do the target branch options mean?

| Option | What it selects |
| --- | --- |
| Include default branch | The branch GitHub currently uses as the repo default, typically `main`. |
| Include all branches | Every branch in the repo, including feature branches. |
| Include by pattern | Branches matching a name or pattern. Enter `main` to select that exact name. |
| Exclude by pattern | Removes matching branches from this ruleset's selected branches. For example, include all and exclude `develop` to apply the rule everywhere except `develop`. |

## What happens if index.html is missing, and how do I test it?

Git accepts the feature branch commit. GitHub Actions fails the homepage check on the PR. With the check required, an active ruleset, and no bypass in use, GitHub blocks the merge.

With the workflow and ruleset already in place, simulate the failure on a feature branch:

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/test-homepage-rule
git mv index.html homepage.html
git commit -m "Test required homepage check"
git push -u origin feature/test-homepage-rule
```

Open a PR with base `main` and compare `feature/test-homepage-rule`. Wait for the red check and confirm that GitHub blocks the merge. Keep the PR open. Then restore the homepage on the same feature branch:

```bash
git mv homepage.html index.html
```

Edit the heading in `index.html` to read **My required check passed**, then save, commit, and push:

```bash
git add index.html
git commit -m "Restore homepage and update heading"
git push
```

GitHub reruns the check on the same PR. Once it passes, merge the PR, watch Amplify deploy `main`, and refresh the live URL to confirm the new heading.

If the check is optional, a failed run can still leave the PR mergeable. If direct pushes are allowed, a push to `main` can trigger Amplify without running this PR-only workflow. In either case, a successful deployment can still leave a broken homepage.

## Why did checkout show a Node.js warning even though CI passed?

The original example used `actions/checkout@v4`, which targets Node.js 20. The runner warned that it ran the action on Node.js 24. The job still passed. Updating the workflow to `actions/checkout@v5` switches the action to its Node.js 24 runtime. The warning concerns the checkout action's runtime, not your app. See the [checkout release notes](https://github.com/actions/checkout/releases).

## What would production CI check?

| Step | Example | What it verifies |
| --- | --- | --- |
| Install dependencies | `npm ci` | Dependencies install from the lockfile. |
| Lint | `npm run lint` | Code follows the project's configured rules. |
| Run tests | `npm test` | The behaviors covered by tests pass. |
| Build | `npm run build` | The app can generate production files. |

Those commands apply when the project defines them. In this static demo, the homepage check only verifies that one required file exists and has content. A browser test that loads the page, clicks a button, and checks the result would show whether that interaction actually works.
