// Pattern of the message|title|what happened|commands
const HELP = `non-fast-forward|fetch first|tip of your current branch is behind|^(?!.*(src refspec|remote rej|size limit)).*failed to push
Push rejected: the remote has newer commits
Someone pushed first, or you rebased. Get their commits and push again. After your own rebase, push with --force-with-lease.
git pull --rebase
git push
~remote rejected|protected branch|hook declined
Push refused by the server
The branch is protected, or a check said no. Push another branch and open a pull request.
git switch -c <branch>
git push -u origin HEAD
~no upstream branch|has no upstream
The branch has no upstream
Git doesn’t know where to push it.
git push -u origin HEAD
~permission denied \\(publickey|^(?!.*not found).*could not read from remote
Permission denied (publickey)
Load your SSH key, add the .pub file to your account, then test.
ssh-add ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub
ssh -T git@github.com
~repository .*not found|permission to .* denied|error: 403
Repository not found, or no access
The address is wrong, or your account may not use it.
git remote -v
ssh -T git@github.com
~authentication failed|password authentication|could not read username
Authentication failed over HTTPS
Passwords don’t work here. Use an access token, the GitHub CLI, or SSH.
gh auth login
git remote set-url origin git@github.com:<owner>/<repo>.git
~automatic merge failed|merge conflict|unmerged|fix conflicts|could not apply
Merge conflict
Both sides changed the same lines. Edit them between the conflict marks, then go on. In a rebase, end with “git rebase --continue”.
git status
git add <file>
git commit
~would be overwritten
Local changes would be overwritten
Put your changes aside, run it again, then bring them back.
git stash -u
git stash pop
~unrelated histories
Refusing to merge unrelated histories
They share no commit, often because the remote began with a README.
git pull --no-rebase origin main --allow-unrelated-histories
~detached head|not currently on a branch
Detached HEAD
You are not on a branch. Give new commits one, or they get lost.
git switch -c <branch>
~divergent branches|have diverged|not possible to fast-forward
Branches have diverged
Both sides have new commits. Put yours on top, or merge with --no-rebase.
git pull --rebase
~not a git repository
Not a git repository
Go to the folder of your project, or start one here.
git init
~pathspec
Pathspec did not match
No file or branch here has that name. New ones on the remote must be fetched.
git fetch
git branch -a
~index\\.lock
index.lock: File exists
Git is running, perhaps in your editor, or crashed. Close it, then delete the lock.
rm -f .git/index.lock
~src refspec|does not match any
Src refspec doesn’t match any
That branch doesn’t exist here. Perhaps it is master and not main, or has no commit yet.
git branch
git push -u origin HEAD
~exceeds .*file size limit|large files
File is over GitHub’s 100 MB limit
It must leave the commits, not only the folder. If it is in the last one:
git rm --cached <file>
git commit --amend --no-edit`

const rows = () =>
  HELP.split('\n~').map((entry) => {
    const [pattern, title, ...rest] = entry.split('\n')
    const commands = rest.slice(1).join('\n')
    return { pattern, title, icon: 'git', copy: commands, detail: rest[0] + '\n\n```sh\n' + commands + '\n```' }
  })

function find(query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const all = rows()
  const exact = all.filter((r) => new RegExp(r.pattern, 'i').test(query))
  const found = exact[0] ? exact : all.filter((r) => words.every((w) => `${r.title} ${r.detail} ${r.pattern}`.toLowerCase().includes(w)))
  return found.map(({ pattern, ...r }) => r)
}

export default {
  id: 'git-error-help',
  title: 'Git Error Help',
  about: 'Paste a git error and get what it means and the commands that fix it.',
  icon: 'git',
  tags: ['Developer'],
  items: [
    {
      title: 'Fix Git Error',
      keywords: ['rejected', 'conflict', 'publickey', 'fatal'],
      run: () => ({ title: 'Git Error Help', placeholder: 'Paste the error message', empty: 'Not in the list. Try a few words of it.', split: true, wait: 0, list: find }),
    },
  ],
  sources: [{ title: 'Git Error', match: /^(fatal: |! \[(remote )?rejected]|error: (failed to push|pathspec|your local changes|src refspec|could not apply))/i, top: true, search: (query) => find(query).map((r) => ({ ...r, subtitle: r.copy.replaceAll('\n', ' · ') })) }],
}

export const demo = 'fatal: not a git repository'
export const tests = [
  { query: 'fatal: not a git repository (or any of the parent directories): .git', rows: 1, first: 'Not a git repository' },
  { query: "error: failed to push some refs to 'github.com:a/b.git'", first: 'Push rejected: the remote has newer commits', then: { pick: 0, copies: 'git pull --rebase\ngit push' } },
  { query: 'fatal: the oven is on fire', rows: 0 },
  { query: 'fatal attraction', rows: 0 },
  { item: 0, rows: 16, shows: 'git pull --rebase' },
  { item: 0, type: 'git@github.com: Permission denied (publickey). fatal: Could not read from remote repository.', rows: 1, shows: 'ssh -T git@github.com' },
  { item: 0, type: 'CONFLICT (content): Merge conflict in a.txt Automatic merge failed; fix conflicts and then commit the result.', rows: 1, first: 'Merge conflict' },
  { item: 0, type: "fatal: The current branch x has no upstream branch.", rows: 1, first: 'The branch has no upstream' },
  { item: 0, type: "error: src refspec main does not match any error: failed to push some refs to 'origin'", rows: 1, shows: 'master and not main' },
  { item: 0, type: 'ERROR: Repository not found. fatal: Could not read from remote repository.', rows: 1, first: 'Repository not found, or no access' },
  { item: 0, type: "! [remote rejected] main -> main (protected branch hook declined) error: failed to push some refs to 'a'", rows: 1, first: 'Push refused by the server' },
  { query: "error: pathspec 'nope' did not match any file(s) known to git", rows: 1, shows: 'git branch -a' },
  { query: 'fatal: You are not currently on a branch.', first: 'Detached HEAD' },
  { item: 0, type: 'stash', rows: 1, first: 'Local changes would be overwritten' },
  { item: 0, type: 'zzz', rows: 0, shows: 'Not in the list' },
]
