# Amplify CI/CD Demo

A sample HTML, CSS, and JavaScript app for practicing pull request validation in GitHub and Azure DevOps.

1. [Module 1 — GitHub Actions and AWS Amplify](#module-1--github-actions-and-aws-amplify)
2. [Module 2 — Azure Repos and Azure Pipelines](#module-2--azure-repos-and-azure-pipelines)

---

## Module 1 — GitHub Actions and AWS Amplify

### What is the complete flow?

Edit locally → commit → push a feature branch → open a PR into `main` → pass CI → merge → Amplify deploys `main`.

| Tool | Role |
| --- | --- |
| Git | Tracks local changes in commits and branches. |
| GitHub | Hosts the repository, pull requests, and branch rules. |
| GitHub Actions | Runs the homepage check on pull requests. |
| AWS Amplify Hosting | Publishes the production site when the connected branch updates. |

### Setup order at a glance

1. Push the app to `main`.
2. Connect Amplify to `main`.
3. Add the CI workflow.
4. Open a PR into `main` and let the check pass once.
5. Create the ruleset that requires the check.
6. Test the required check with a failing PR.

### How do I push the app to GitHub for the first time?

Create an empty GitHub repository without starter files such as a README, license, or `.gitignore`. For a new local project, run the following from the app directory. Review `git status` before committing, and replace the example URL with your repository URL.

```bash
git init
git add .
git status
git commit -m "Add static sample app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

### How do I deploy this static app to Amplify?

In Amplify Hosting, connect your GitHub repository and select `main` as the production branch. Set the output directory (`baseDirectory`) to `/` if `index.html` is at the repo root. If it lives in a folder such as `public/`, select that folder instead. This demo uses plain HTML, CSS, and JavaScript, so it can publish those files directly without an `npm install` or build step. Start the first deployment and open the Amplify URL once it succeeds.

> Keep the paths consistent. If Amplify publishes from `public/`, set the CI command to `test -s public/index.html`.

### Why did pushing directly to main deploy immediately?

With automatic deployments enabled, Amplify watches the connected branch. A direct push and a PR merge each update `main`, so either can trigger a production deployment. A push to a feature branch leaves production on its current commit until the change reaches `main`.

### Do I need a GitHub Actions pipeline to deploy after merging a PR?

Amplify already handles continuous deployment (CD) from `main`. The GitHub Actions workflow adds continuous integration (CI) checks to the PR before you merge. The push and PR are GitHub events that can trigger checks, depending on the workflow configuration.

### Where does the CI workflow go, and what does it do?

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
- `uses: actions/checkout@v5` runs version 5 of GitHub's checkout action, which places the code in the runner's workspace.
- `run: test -s index.html` executes a shell command. A missing or empty file fails the step. A nonempty homepage passes, even if the HTML or JavaScript has a bug.

### How does the workflow get onto main?

For a new repo where direct pushes are allowed, save the YAML above at `.github/workflows/ci.yaml` and run:

```bash
git switch main
git pull --ff-only origin main
git add .github/workflows/ci.yaml
git commit -m "Add homepage CI check"
git push origin main
```

If your ruleset already requires a PR, add the workflow through a feature branch and PR. Open a small PR targeting `main` to get a passing run before requiring the check.

### Where do I make check-homepage mandatory?

1. Open the GitHub repo and go to **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.
2. Set enforcement to **Active**. Under **Target branches**, choose **Include default branch** if the default is `main`.
3. Turn on **Require a pull request before merging**. For solo practice, you can leave required approvals at zero.
4. Turn on **Require status checks to pass before merging**, select **Add checks**, and choose `check-homepage`. Save the ruleset.

If the check is missing from the list, let it pass on a PR targeting `main` first. GitHub's documentation says a check must have passed in the repository within the past seven days before you can require it. *(See: Troubleshooting required status checks.)*

### What do the target branch options mean?

| Option | What it selects |
| --- | --- |
| Include default branch | The branch GitHub currently uses as the repo default, typically `main`. |
| Include all branches | Every branch in the repo, including feature branches. |
| Include by pattern | Branches matching a name or pattern. Enter `main` to select that exact name. |
| Exclude by pattern | Removes matching branches from this ruleset's selected branches. For example, include all and exclude `develop` to apply the rule everywhere except `develop`. |

### What happens if index.html is missing, and how do I test it?

Git accepts the feature branch commit. GitHub Actions fails the homepage check on the PR. With the check required, an active ruleset, and no bypass in use, GitHub blocks the merge.

With the workflow already in place, simulate the failure on a feature branch.

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/test-homepage-rule
git mv index.html homepage.html
git commit -m "Test required homepage check"
git push -u origin feature/test-homepage-rule
```

Open a PR with base `main` and compare `feature/test-homepage-rule`. Wait for the red check and confirm that GitHub blocks the merge. Keep the PR open. Then restore the homepage on the same feature branch.

```bash
git mv homepage.html index.html
```

Edit the heading in `index.html` to read *My required check passed*, then save, commit, and push.

```bash
git add index.html
git commit -m "Restore homepage and update heading"
git push
```

GitHub reruns the check on the same PR. Once it passes, merge the PR, watch Amplify deploy `main`, and refresh the live URL to confirm the new heading.

> If the check is optional, a failed run can still leave the PR mergeable. If direct pushes are allowed, a push to `main` can trigger Amplify without running this PR-only workflow. In either case, a successful deployment can still leave a broken homepage.

### Why did checkout show a Node.js warning even though CI passed?

The original example used `actions/checkout@v4`, which targets Node.js 20. The runner warned that it ran the action on Node.js 24. The job still passed. Updating the workflow to `actions/checkout@v5` switches the action to its Node.js 24 runtime. The warning concerns the checkout action's runtime. *(See: Checkout release notes.)*

### What would production CI check?

| Step | Example | What it verifies |
| --- | --- | --- |
| Install dependencies | `npm ci` | Dependencies install from the lockfile. |
| Lint | `npm run lint` | Code follows the project's configured rules. |
| Run tests | `npm test` | The behaviors covered by tests pass. |
| Build | `npm run build` | The app can generate production files. |

Those commands apply when the project defines them. In this static demo, the homepage check verifies that one required file exists and has content. A browser test that loads the page, clicks a button, and verifies the result would check whether that interaction actually works.

---

## Module 2 — Azure Repos and Azure Pipelines

Push the same app to Azure Repos → create an Azure pipeline → require its build validation on `main` → test a failed PR → fix and complete the PR.

### Can I reuse the same local Git project?

Yes. Create an empty Azure Repos repository and add its HTTPS clone URL as a second remote. Run these commands from the existing project folder.

```bash
git switch main
git remote -v
git remote add azure "AZURE_REPOS_CLONE_URL"
git push azure main
```

Replace `AZURE_REPOS_CLONE_URL` with the URL from Azure Repos. If `azure` already appears in `git remote -v`, use that remote and skip the add command.

### What is a remote?

A remote is a short name for another copy of your repository, usually hosted on a service such as GitHub or Azure Repos. Git saves each remote's name and URL in your local repository's configuration. **One local repo can have many remotes**, and each push updates only the remote you name.

| Name | Meaning |
| --- | --- |
| `origin` | The remote pointing to GitHub in this project. Git conventionally names the source remote `origin` when you clone. |
| `azure` | The remote name you chose for Azure Repos. You could call it something else, such as `devops`. |
| `main` | Your local branch when used in `git switch main`. Each remote repository can also have its own `main`. |
| `origin/main` and `azure/main` | Your local Git's last known positions of the two remote branches. |

Read `git push azure main` as: *"Send my local `main` to the remote named `azure` and update its `main` branch."*

### How can the same project push to two places?

You keep editing the same files in the same folder. Each push sends your local commits to whichever remote you name:

```bash
git push origin main   # Send local main to GitHub
git push azure main    # Send local main to Azure Repos
```

### Do GitHub and Azure Repos stay in sync automatically?

No. GitHub and Azure Repos each maintain their own branches, and they move independently.

**Example:** Both remotes are at commit **A**. You edit the heading and create commit **B** locally. Then you run only `git push azure main`.

| Branch location | After the push |
| --- | --- |
| Your laptop's `main` | Commit B |
| Azure Repos' `main` | Commit B |
| GitHub's `main` | Commit A |

Amplify still watches GitHub's `main` in this exercise, so a push to Azure **does not** trigger a new Amplify deployment.

### What happens if I run a plain git push from main?

When you first ran `git push -u origin main`, the `-u` set `origin/main` as the upstream of your local `main`. With Git's usual push settings, a plain `git push` from `main` still goes to **GitHub**. Adding `azure` as a remote, or running `git push azure main` once, doesn't change that pairing.

### Where does the Azure pipeline YAML go?

Create `azure-pipelines.yml` next to `index.html`. The root filename is a convention. You select the path when creating the pipeline. Your GitHub Actions workflow can live alongside it at `.github/workflows/ci.yaml`.

```yaml
trigger: none

pool:
  vmImage: ubuntu-latest

steps:
  - checkout: self

  - bash: test -s index.html
    displayName: Check that index.html exists and has content
```

`checkout: self` fetches the repository files for the job. `trigger: none` disables ordinary push-triggered runs. For Azure Repos Git, the destination branch's **Build validation** policy queues the PR run. *(See: Microsoft Learn.)*

While direct pushes to Azure's `main` are allowed, commit the file and push it.

```bash
git switch main
git add azure-pipelines.yml
git commit -m "Add Azure DevOps homepage check"
git push azure main
```

In Azure DevOps, open **Pipelines → New pipeline → Azure Repos Git**, select your repo, choose **Existing Azure Pipelines YAML file**, and select `/azure-pipelines.yml` from `main`. Save the pipeline.

### How do I make the check mandatory in Azure Repos?

Open **Repos → Branches → main → Branch policies**. Under **Build validation**, add the pipeline, set **Trigger** to *Automatic* and **Policy requirement** to *Required*, and save. Azure DevOps queues the job for an open PR targeting `main` when you create it or update its source branch. The PR needs a successful run to complete under the policy. *(See: Microsoft Learn.)*

### How do I prove that the policy blocks a broken PR?

Create a feature branch from local `main` after adding the YAML, and rename the homepage on that branch.

```bash
git switch main
git switch -c feature/azure-homepage-check
git mv index.html homepage.html
git commit -m "Test failing Azure homepage check"
git push -u azure feature/azure-homepage-check
```

In Azure DevOps, open a PR from `feature/azure-homepage-check` into `main`. Use a regular PR so validation runs. Confirm the check fails and the PR is blocked. Then restore the file on the same branch.

```bash
git mv homepage.html index.html
# Make a visible text change in index.html so the PR still has a change to merge.
git add index.html
git commit -m "Restore homepage and update heading"
git push
```

The existing PR reruns validation. Once it passes, complete the PR in Azure DevOps.

### What do -c and -u mean, and why did plain git push work?

| Command | What it does |
| --- | --- |
| `git switch main` | Switches to the existing local `main` branch. |
| `git switch -c feature/azure-homepage-check` | Creates a local branch from the current commit and immediately switches to it. `-c` means `--create`. |
| `git push azure main` | Pushes local `main` to Azure for this operation. An existing upstream for local `main` stays in place. |
| `git push -u azure feature/azure-homepage-check` | Pushes the feature branch to Azure and sets its upstream to `azure/feature/azure-homepage-check`. `-u` means `--set-upstream`. |
| `git push` | With the usual Git push settings, uses the current feature branch's configured upstream to push the fix to Azure and update the same PR. |

Because you created the feature branch while on `main`, it started at the same commit as local `main`, including the commit that added `azure-pipelines.yml`. Your next commit, the one that renamed `index.html`, moved only the feature branch forward.

**Each branch remembers its own upstream:**

| Local branch | Upstream | Plain `git push` goes to |
| --- | --- | --- |
| `main` | `origin/main` | GitHub |
| `feature/azure-homepage-check` | `azure/feature/azure-homepage-check` | Azure Repos |

So where a plain `git push` goes depends on **which branch you're on**.

Run `git branch -vv` to inspect each local branch's upstream and `git remote -v` to inspect remote URLs. Example `git branch -vv` output:

```text
  main                          a1b2c3d [origin/main] Add Azure DevOps homepage check
* feature/azure-homepage-check  e4f5g6h [azure/feature/azure-homepage-check] Restore homepage and update heading
```

The `*` marks the current branch, and the name in `[ ]` is its upstream.

You can also explicitly run `git push azure feature/azure-homepage-check` for every update. The `-u` on the first push only saves you from repeating the remote and branch name.

### Simple way to remember it

| Git idea | Everyday picture |
| --- | --- |
| Local repo | Your notebook at home |
| Remotes (`origin`, `azure`) | Photocopies kept at two offices: GitHub and Azure |
| Branches | Bookmarks in the notebook |
| Upstream | The delivery address saved on each bookmark |
| `git push` | The courier, which uses the saved address unless you name one |

**`-c` makes the bookmark, `-u` saves where it gets delivered, and a plain `git push` uses that saved address.**

### Does the Azure pipeline deploy the site?

This Azure exercise ends at PR validation and merge. Hosting is a separate setup. Azure Static Web Apps is an option for adding Azure hosting later, with its own deployment step.