---
name: local-setup
description: Use when asked to set up toil for the first time, configure services, or initialize a repo. Walks through identity, work item tracking, source control, and optional services using non-interactive toil config commands.
compatibility: Designed for Claude Code. Requires toil installed and accessible in PATH.
user-invocable: true
metadata:
  category: setup
  providers: both
  services: config
---

Walk the user through a complete toil setup — global config and repo-level defaults — using non-interactive commands. Ask the user questions and use their answers to run `toil config set` commands.

**Step 1 — Ask about identity.**

Ask the user:
- "What is your email address? (used across Jira, Bitbucket, etc.)"
- "What is your username or user ID?"

Then set the values:

```
toil config set user.email <their-email>
toil config set user.userId <their-username>
```

**Step 2 — Ask about work item tracking.**

Ask the user: "Does this organization use **Jira** or **Azure DevOps** for work items and tickets?"

If **Jira**:
- Ask for their Jira base URL (e.g. `https://jira.company.com`)
- Ask for their Jira personal access token

```
toil config set jira.baseUrl <url>
toil config set jira.apiToken <token>
```

If **Azure DevOps**:
- Ask for their Azure DevOps Server base URL (e.g. `https://tfs.company.com`)
- Ask for their ADO personal access token
- Ask for their default collection name (e.g. `DefaultCollection`)
- Ask for their default project name

```
toil config set ado.baseUrl <url>
toil config set ado.pat <token>
toil config set defaults.ado.collection <collection>
toil config set defaults.ado.project <project>
```

**Step 3 — Ask about source control.**

Ask the user: "Does this organization use **Bitbucket** or **Azure DevOps** for pull requests and code review?"

If **Bitbucket**:
- Ask for their Bitbucket Server base URL
- Ask for their Bitbucket personal access token

```
toil config set bitbucket.baseUrl <url>
toil config set bitbucket.pat <token>
```

If **Azure DevOps** and not already configured in step 2, ask for the ADO credentials now.

**Step 4 — Ask about optional services.**

Ask the user about each of these. Skip any they don't use:

**Confluence** — "Do you use Confluence for documentation?"

```
toil config set confluence.baseUrl <url>
toil config set confluence.apiToken <token>
```

**SonarQube** — "Do you use SonarQube for code quality and security scanning?"

```
toil config set sonar.baseUrl <url>
toil config set sonar.token <token>
```

**SDElements** — "Do you use SDElements for threat modeling?" If yes, ask for their connection string (format: `token@hostname`):

```
toil config set sde.connection <token@hostname>
```

**IBM UrbanCode Deploy** — "Do you use IBM UrbanCode Deploy for component imports or deployment processes?"

```
toil config set udeploy.baseUrl <url>
```

Ask whether they authenticate with a PAT or username/password:

- If **PAT**: `toil config set udeploy.pat <token>`
- If **username/password**:
  ```
  toil config set udeploy.username <username>
  toil config set udeploy.password <password>
  ```

Optionally set defaults to avoid repeating flags on every command:

```
toil config set defaults.udeploy.application <app-name>
toil config set defaults.udeploy.environment <env-name>
```

**Artifactory** — "Do you use Artifactory for package management?"

```
toil config set artifactory.baseUrl <url>
toil config set artifactory.token <token>
```

Then ask which package ecosystems they proxy through Artifactory (npm, NuGet, Maven). Set whichever apply:

```
toil config set artifactory.npmRepo <virtual-repo-name>
toil config set artifactory.nugetRepo <virtual-repo-name>
toil config set artifactory.mavenRepo <virtual-repo-name>
```

**Step 5 — Set repo-level defaults.**

Ask the user for project-specific defaults:
- "What is the default Jira project key for this repo?" (e.g. `ACME`)
- "What is the default target branch for PRs?" (e.g. `main`)
- If SonarQube is configured: "What is the SonarQube project key?"
- If SDElements is configured: "What is the SDElements project ID?"

```
toil config set --repo defaults.jira.project <key>
toil config set --repo defaults.bitbucket.targetBranch <branch>
toil config set --repo defaults.sonar.project <key>
toil config set --repo defaults.sde.project <id>
```

The `--repo` flag writes to `.pncli.json` in the repo root, keeping project-specific defaults scoped to the repo and shareable via version control.

**Step 6 — Test connectivity.**

```
toil config test
```

Review the results. If any service shows `ok: false`, help the user troubleshoot the URL or credentials.

Run `toil config show` to confirm the final configuration.
