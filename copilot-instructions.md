# toil — The Paperwork Nightmare CLI

> One command does what three meetings couldn't.

## What is toil?

toil is a CLI tool that provides structured JSON access to Jira, Bitbucket, Confluence, SonarQube, SDElements, and local git state. Use it for all interactions with these services. It exists because MCP servers aren't available in this environment — toil is your agent-friendly shim layer.

## Important

- All commands return JSON to stdout. Parse the JSON to get results.
- Errors are also JSON with `"ok": false`. Always check the `ok` field.
- Run all commands from the repository root.
- Project and repo are auto-detected from git remotes. You rarely need `--project` or `--repo` flags.

## Provider Detection

Before running provider-specific commands, ask the user which tools this repository uses:

1. **Work item tracking:** "Does this repo use **Jira** or **Azure DevOps** for work items and tickets?" — this determines whether to use `toil jira ...` or `toil ado work ...` commands.
2. **Source control:** "Does this repo use **Bitbucket** or **Azure DevOps** for pull requests and code review?" — this determines whether to use `toil bitbucket ...` or `toil ado repo ...` commands.

Cache the answers for the session. If the user doesn't know, run `git remote -v` — if a URL contains `/_git/` it's Azure DevOps; if it contains `/scm/` it's Bitbucket.

## Installing Skills

toil ships with Claude Code skills — step-by-step workflow guides that agents can follow. To install them into your repo:

```
toil skills install
```

This downloads the latest toil skills from GitHub. Default installs to `.agents/skills/` (GitHub Copilot). For Claude Code, add `--agent claude-code`. For user-scope, add `--scope user`. Only toil-managed skills are replaced — any custom skills you've added are left untouched.

To see what's installed locally:

```
toil skills list
```

## Common Workflows

> These workflows are also available as skills — run `toil skills install` (Copilot default) or `toil skills install --agent claude-code` (Claude Code) to download them into your repo. Add `--scope user` for global access.

### Review a Pull Request

1. Find the PR for the current branch:
   `toil git current-pr`
2. Get the full diff:
   `toil bitbucket diff --pr <id>`
3. List existing comments:
   `toil bitbucket list-comments --pr <id>`
4. Add review comments:
   `toil bitbucket add-inline-comment --pr <id> --file <path> --line <n> --body "..."`
5. Approve or request changes:
   `toil bitbucket approve --pr <id>` or `toil bitbucket needs-work --pr <id>`

### Address PR Feedback

1. Get the PR and its comments:
   `toil bitbucket get-pr --id <id>`
   `toil bitbucket list-comments --pr <id>`
2. Check which comments are unresolved (filter JSON where `resolved: false`)
3. After making code changes, check local state:
   `toil git status`
   `toil git diff --staged`
4. Reply to resolved comments:
   `toil bitbucket reply-comment --pr <id> --comment-id <cid> --body "Fixed in <commit>"`
5. Resolve the comment:
   `toil bitbucket resolve-comment --pr <id> --comment-id <cid>`

### Create a Bug from a PR Review Finding

1. Create the Jira issue:
   `toil jira create-issue --project <key> --type Bug --summary "..." --description "Found during PR review of PR-<id>"`
2. Link it to the original story if applicable:
   `toil jira link-issue --key <new-key> --link-type "is caused by" --target <original-key>`
3. Add a PR comment referencing the issue:
   `toil bitbucket add-comment --pr <id> --body "Created <new-key> to track this separately"`

### Pre-Merge Quality Check

1. Check quality gate status for the current branch:
   `toil sonar quality-gate --branch <branch-name>`
2. If gate fails, inspect which issues are blocking:
   `toil sonar issues --types BUG,VULNERABILITY --statuses OPEN --branch <branch-name>`
3. Check coverage and key metrics:
   `toil sonar measures --branch <branch-name>`
4. Review security hotspots that need attention:
   `toil sonar hotspots --status TO_REVIEW --branch <branch-name>`

### Check Build Status Before Merging

1. Get PR build status:
   `toil bitbucket list-builds --pr <id>`
2. If all green, merge:
   `toil bitbucket merge-pr --id <id> --strategy squash --delete-branch`

### Daily Standup Prep

1. Get your open PRs:
   `toil bitbucket list-prs --state OPEN --author <your-username>`
2. Get your assigned Jira issues:
   `toil jira search --jql "assignee = currentUser() AND status != Done ORDER BY priority DESC"`
3. Check recent commits:
   `toil git log --count 5`

<!-- COMMAND-REFERENCE:START -->
## Command Reference

### Git

```
toil git status

toil git diff
  --staged       Show staged changes only
  --file <path>  Limit diff to a specific file

toil git log
  --count <n>     Number of commits to show (default: "10")
  --since <date>  Show commits since date (e.g. "2 weeks ago")

toil git branch

toil git current-pr
```

### Jira

```
toil jira get-issue
  --key <issue-key>  Issue key (e.g. PROJ-123)

toil jira create-issue
  --project <key>         Project key
  --type <type>           Issue type (Bug, Story, Task, ...)
  --summary <text>        Issue summary
  --description <text>    Issue description
  --priority <name>       Priority name
  --assignee <accountId>  Assignee account ID
  --labels <labels>       Comma-separated labels
  --field <Name=value>    Custom field value (repeatable) (default: [])

toil jira update-issue
  --key <issue-key>       Issue key
  --summary <text>        New summary
  --description <text>    New description
  --priority <name>       New priority
  --assignee <accountId>  New assignee account ID
  --labels <labels>       Comma-separated labels
  --field <Name=value>    Custom field value (repeatable) (default: [])

toil jira transition-issue
  --key <issue-key>          Issue key
  --transition <name-or-id>  Transition name or ID

toil jira list-transitions
  --key <issue-key>  Issue key

toil jira add-comment
  --key <issue-key>  Issue key
  --body <text>      Comment text

toil jira list-comments
  --key <issue-key>  Issue key

toil jira search
  --jql <query>      JQL query string
  --max-results <n>  Maximum number of results

toil jira assign
  --key <issue-key>       Issue key
  --assignee <accountId>  Assignee account ID

toil jira link-issue
  --key <issue-key>     Source issue key
  --link-type <type>    Link type name or ID
  --target <issue-key>  Target issue key

toil jira fields
  --discover     Fetch field metadata from Jira API
  --custom-only  Show only custom fields (requires --discover)
```

### Bitbucket

```
toil bitbucket list-prs
  --state <state>        PR state: OPEN|MERGED|DECLINED|ALL (default: "OPEN")
  --author <username>    Filter by author username
  --reviewer <username>  Filter by reviewer username

toil bitbucket get-pr
  --id <pr-id>  Pull request ID

toil bitbucket create-pr
  --title <title>       PR title
  --source <branch>     Source branch
  --target <branch>     Target branch (defaults to config)
  --description <desc>  PR description
  --reviewers <users>   Comma-separated reviewer usernames

toil bitbucket update-pr
  --id <pr-id>          Pull request ID
  --title <title>       New title
  --description <desc>  New description
  --reviewers <users>   Comma-separated reviewer usernames

toil bitbucket merge-pr
  --id <pr-id>           Pull request ID
  --strategy <strategy>  Merge strategy: merge|squash|ff
  --delete-branch        Delete source branch after merge

toil bitbucket decline-pr
  --id <pr-id>  Pull request ID

toil bitbucket list-comments
  --pr <pr-id>       Pull request ID
  --no-with-replies  Exclude replies; return top-level comments only
  --inline-only      Return only inline file comments
  --general-only     Return only general (non-inline) PR comments

toil bitbucket add-comment
  --pr <pr-id>   Pull request ID
  --body <text>  Comment text

toil bitbucket add-inline-comment
  --pr <pr-id>        Pull request ID
  --file <path>       File path
  --line <n>          Line number
  --body <text>       Comment text
  --line-type <type>  Line type: ADDED|REMOVED|CONTEXT (default: "ADDED")

toil bitbucket reply-comment
  --pr <pr-id>       Pull request ID
  --comment-id <id>  Comment ID to reply to
  --body <text>      Reply text

toil bitbucket resolve-comment
  --pr <pr-id>       Pull request ID
  --comment-id <id>  Comment ID
  --version <n>      Comment version (default: "0")

toil bitbucket delete-comment
  --pr <pr-id>       Pull request ID
  --comment-id <id>  Comment ID
  --version <n>      Comment version (default: "0")

toil bitbucket diff
  --pr <pr-id>         Pull request ID
  --file <path>        Limit diff to a specific file
  --context-lines <n>  Lines of context around changes

toil bitbucket list-files
  --pr <pr-id>  Pull request ID

toil bitbucket approve
  --pr <pr-id>  Pull request ID

toil bitbucket unapprove
  --pr <pr-id>  Pull request ID

toil bitbucket needs-work
  --pr <pr-id>  Pull request ID

toil bitbucket list-reviewers
  --pr <pr-id>  Pull request ID

toil bitbucket list-builds
  --pr <pr-id>  Pull request ID

toil bitbucket get-build-status
  --commit <sha>  Commit SHA
```

### Confluence

```
toil confluence get-page
  --id <page-id>     Page ID
  --expand <fields>  Comma-separated fields to expand (default:
  "body.storage,version,space,ancestors")

toil confluence get-page-by-title
  --space <key>    Space key
  --title <title>  Page title

toil confluence list-pages
  --space <key>  Space key
  --limit <n>    Max results per page (default: all)
  --start <n>    Offset for first result

toil confluence get-page-children
  --id <page-id>  Parent page ID

toil confluence get-labels
  --id <page-id>  Page ID

toil confluence search
  --cql <query>      CQL query string (e.g. "space=PROJ AND type=page")
  --limit <n>        Maximum number of results (default: "25")
  --start <n>        Offset for first result (default: "0")
  --expand <fields>  Comma-separated fields to expand

toil confluence create-page
  --space <key>              Space key
  --title <title>            Page title
  --body <html>              Page body (storage format HTML)
  --parent-id <id>           Parent page ID (to nest under a page)
  --representation <format>  Body format: storage (default) or wiki (default:
  "storage")

toil confluence update-page
  --id <page-id>             Page ID
  --title <title>            New page title
  --body <html>              New page body (storage format HTML)
  --status <status>          Page status: current (default) or draft (default:
  "current")
  --representation <format>  Body format: storage (default) or wiki (default:
  "storage")

toil confluence delete-page
  --id <page-id>  Page ID

toil confluence list-comments
  --id <page-id>  Page ID

toil confluence add-comment
  --id <page-id>             Page ID
  --body <text>              Comment body (storage format HTML)
  --representation <format>  Body format: storage (default) or wiki (default:
  "storage")

toil confluence add-label
  --id <page-id>    Page ID
  --labels <names>  Comma-separated label names

toil confluence remove-label
  --id <page-id>  Page ID
  --label <name>  Label name to remove

toil confluence list-spaces
  --type <type>  Space type: global or personal
  --limit <n>    Max results (default: all)

toil confluence get-space
  --key <space-key>  Space key

toil confluence list-attachments
  --id <page-id>  Page ID
```

### Sonar

```
toil sonar quality-gate
  --project <key>  SonarQube project key (or set defaults.sonar.project in
  config)
  --branch <name>  Branch name

toil sonar issues
  --project <key>      SonarQube project key (or set defaults.sonar.project in
  config)
  --severities <list>  Filter by severity: BLOCKER,CRITICAL,MAJOR,MINOR,INFO
  (comma-separated)
  --types <list>       Filter by type: BUG,VULNERABILITY,CODE_SMELL
  (comma-separated)
  --statuses <list>    Filter by status: OPEN,CONFIRMED,REOPENED,RESOLVED,CLOSED
  (comma-separated)
  --branch <name>      Branch name
  --resolved <bool>    Filter resolved issues: true or false
  --page <n>           Page number (1-based) (default: "1")
  --page-size <n>      Results per page (max 500) (default: "100")
  --all                Fetch all pages (ignores --page/--page-size)

toil sonar measures
  --project <key>   SonarQube project key (or set defaults.sonar.project in
  config)
  --metrics <list>  Comma-separated metric keys (default:
  "coverage,duplicated_lines_density,bugs,vulnerabilities,code_smells,sqale_rating,reliability_rating,security_rating,ncloc")
  --branch <name>   Branch name

toil sonar projects
  --query <text>   Search query
  --page <n>       Page number (1-based) (default: "1")
  --page-size <n>  Results per page (default: "100")
  --all            Fetch all pages

toil sonar hotspots
  --project <key>      SonarQube project key (or set defaults.sonar.project in
  config)
  --status <status>    Filter: TO_REVIEW or REVIEWED
  --resolution <list>  Filter: FIXED,SAFE,ACKNOWLEDGED (comma-separated)
  --branch <name>      Branch name
  --page <n>           Page number (1-based) (default: "1")
  --page-size <n>      Results per page (default: "100")
  --all                Fetch all pages
```

### Sde

```
toil sde server-info

toil sde whoami

toil sde users
  --email <email>      Filter by email address
  --first-name <name>  Filter by first name
  --last-name <name>   Filter by last name
  --active <bool>      Filter by active status: true or false
  --page <n>           Page number (1-based) (default: "1")
  --page-size <n>      Results per page (default: "100")
  --all                Fetch all pages

toil sde projects
  --name <name>       Filter by project name
  --search <text>     Text search on name and profile
  --active <val>      Filter by active status: true, false, or all
  --ordering <field>  Sort by: name, created, updated (prefix with - for
  descending)
  --expand <fields>   Expand nested fields (comma-separated):
  application,business_unit,creator
  --include <fields>  Include extra fields (comma-separated):
  task_counts,permissions
  --page <n>          Page number (1-based) (default: "1")
  --page-size <n>     Results per page (default: "100")
  --all               Fetch all pages

toil sde project
  --id <id>           Project ID (or set defaults.sde.project in config)
  --expand <fields>   Expand nested fields (comma-separated):
  application,business_unit,creator
  --include <fields>  Include extra fields (comma-separated):
  task_counts,permissions

toil sde tasks
  --project <id>         Project ID (or set defaults.sde.project in config)
  --phase <slug>         Filter by phase slug (e.g. development,
  architecture-design)
  --priority <n>         Filter by priority (1-10)
  --status <id>          Filter by status ID (e.g. TS1, TS2)
  --assigned-to <email>  Filter by assignee email
  --source <val>         Filter by source: default, custom, manual, project
  --verification <val>   Filter by verification: pass, fail, partial, none
  --tag <name>           Filter by tag name
  --accepted <bool>      Filter by accepted status: true or false
  --relevant <bool>      Filter by relevant status: true or false
  --expand <fields>      Expand nested fields (comma-separated):
  status,phase,problem,text
  --include <fields>     Include extra fields (comma-separated):
  how_tos,last_note,references,regulation_sections
  --page <n>             Page number (1-based) (default: "1")
  --page-size <n>        Results per page (default: "100")
  --all                  Fetch all pages

toil sde task
  --project <id>      Project ID (or set defaults.sde.project in config)
  --task <id>         Task ID (e.g. T21)
  --expand <fields>   Expand nested fields (comma-separated):
  status,phase,problem,text
  --include <fields>  Include extra fields (comma-separated):
  how_tos,last_note,references

toil sde threats
  --project <id>       Project ID (or set defaults.sde.project in config)
  --severity <n>       Filter by severity (1-10)
  --search <text>      Full-text search on title and threat ID
  --ordering <field>   Sort by: threat__severity, threat_id, status (prefix -
  for descending)
  --capec-id <id>      Filter by CAPEC attack pattern ID
  --component-id <id>  Filter by component ID
  --page <n>           Page number (1-based) (default: "1")
  --page-size <n>      Results per page (default: "100")
  --all                Fetch all pages
```

### Deps

```
toil deps frisk
  --ecosystem <ecosystem>  Filter to one ecosystem: npm, nuget, maven, all
  (default: "all")
  --direct-only            Only scan direct dependencies (default: include
  transitive) (default: false)
  --include-dev            Include dev/test dependencies (default: false)

toil deps scan
  --ecosystem <ecosystem>  Filter to one ecosystem: npm, nuget, maven, all
  (default: "all")
  --include-transitive     Include transitive dependencies (default: false)
  --include-dev            Include dev/test dependencies (default: false)

toil deps diff
  --from <ref>             Base git ref (commit, tag, or branch)
  --to <ref>               Target git ref (default: working tree)
  --ecosystem <ecosystem>  Filter to one ecosystem: npm, nuget, maven, all
  (default: "all")
  --include-dev            Include dev/test dependencies (default: false)

toil deps outdated
  --ecosystem <ecosystem>  Filter to one ecosystem: npm, nuget, maven, all
  (default: "all")
  --major                  Only show major version bumps
  --minor                  Only show minor version bumps or higher
  --patch                  Only show patch version bumps or higher

toil deps license-check
  --ecosystem <ecosystem>  Filter to one ecosystem: npm, nuget, maven, all
  (default: "all")
  --include-dev            Include dev/test dependencies (default: false)

toil deps connectivity
```

### Config

```
toil config init
  --repo      Write repo config (.pncli.json) instead of global config

toil config show

toil config set
  --repo      Write to repo config (.pncli.json) instead of global config

toil config test

toil config check
```

### Ado

```
toil ado whoami

toil ado connection-data

toil ado project

toil ado work

toil ado repo

toil ado pipeline
```

### Jenkins

```
toil jenkins pipeline list

toil jenkins pipeline get
  --name <job>         (required) Job name

toil jenkins pipeline run
  --name <job>         (required) Job name
  --parameter <k=v>    Build parameter in key=value format (repeatable)
  --wait               Wait for the build to complete before returning
  --timeout <s>        Max wait time in seconds (default: "600")
  --poll <s>           Poll interval in seconds (default: "10")

toil jenkins pipeline list-runs
  --name <job>         (required) Job name
  --top <n>            Maximum number of builds to return (default: "25")

toil jenkins pipeline get-run
  --name <job>         (required) Job name
  --number <n>         (required) Build number

toil jenkins pipeline logs
  --name <job>         (required) Job name
  --number <n>         (required) Build number
```

### Udeploy

```
toil udeploy
  --application <name>  Application name or ID (or set defaults.udeploy.application in config)
  --environment <name>  Environment name or ID (or set defaults.udeploy.environment in config)

toil udeploy apps

toil udeploy environments

toil udeploy components

toil udeploy versions
  --component <name>  Component name or ID [required]

toil udeploy import-version
  --component <name>  Component name or ID [required]
  --version <name>    Version name [required]
  --no-finish         Skip marking the version as finished importing

toil udeploy run
  --process <name>    Application process name or ID [required]
  --component <name>  Component name (repeatable)
  --version <name>    Component version (repeatable; positionally paired with --component)
  --snapshot <name>   Snapshot name or ID (alternative to --component/--version)
  --only-changed      Deploy only changed components
  --wait              Poll until the process completes
  --timeout <ms>      Max wait time in milliseconds (default: 600000)

toil udeploy request-status
  --request-id <id>   Request ID returned by udeploy run [required]

toil udeploy request-info
  --request-id <id>   Request ID returned by udeploy run [required]
```

### Skills

```
toil skills install
  --agent <agent>  Target agent host: github-copilot | claude-code (default: "github-copilot")
  --scope <scope>  Installation scope: project | user (default: "project")
  --target <dir>   Override install directory (ignores --agent and --scope)

toil skills list
  --agent <agent>  Target agent host: github-copilot | claude-code (default: "github-copilot")
  --scope <scope>  Installation scope: project | user (default: "project")
  --target <dir>   Override skills directory to scan
```

<!-- COMMAND-REFERENCE:END -->

## Output Format

All commands return:
- Success: `{ "ok": true, "data": { ... }, "meta": { "service": "...", "action": "...", "timestamp": "...", "duration_ms": N } }`
- Error: `{ "ok": false, "error": { "status": N, "message": "..." }, "meta": { ... } }`

Always check `ok` before accessing `data`.

## Tips

- Use `--dry-run` to preview API calls without executing
- Use `--verbose` to see full response metadata for debugging
- Use `--pretty` when running manually for readable output
- Use `--output-file <path>` to write JSON output to a file instead of stdout — recommended for commands that produce large payloads (search, logs, `--all` pagination) to avoid flooding agent context
- Pipe output through `jq` for ad-hoc filtering (if available)
- Defaults from `.pncli.json` are applied automatically — you rarely need to pass `--project`, `--type`, or `--priority` flags for Jira
