const COMMANDS = String.raw`Undo the last commit, keep the changes|uncommit|git reset --soft HEAD~1
Undo the last commit and lose the changes|delete|git reset --hard HEAD~1
Undo a commit that is already pushed|safe|git revert <commit>
Change the last commit message|edit rename|git commit --amend -m <message>
Add forgotten changes to the last commit||git commit --amend --no-edit
Edit, join or reorder recent commits|squash interactive fixup|git rebase -i HEAD~<number>
Copy a commit from another branch||git cherry-pick <commit>
Stage parts of files|hunk patch|git add -p
Unstage a file|reset|git restore --staged <file>
Discard changes in a file|checkout undo revert|git restore <file>
Discard all changes in tracked files|undo|git reset --hard
Show which untracked files would be deleted|dry run|git clean -nd
Delete untracked files and folders|remove|git clean -fd
Stop tracking a file but keep it|gitignore untrack|git rm --cached <file>
Get a file from another branch or commit|checkout old version|git restore --source <commit> <file>
Create a branch and switch to it|new checkout -b|git switch -c <branch>
Switch to a branch|checkout|git switch <branch>
Switch to the previous branch|back|git switch -
Rename this branch|move|git branch -m <name>
Delete a merged branch|remove|git branch -d <branch>
Delete a branch even if it is not merged|force remove|git branch -D <branch>
Delete a branch on the remote|remove|git push origin --delete <branch>
Branches, newest first|list recent|git branch --sort=-committerdate
Push a new branch|upstream publish|git push -u origin HEAD
Push after a rebase|force|git push --force-with-lease
Pull without a merge commit|update|git pull --rebase
Forget branches deleted on the remote|clean stale|git fetch --prune
Stash changes, new files too|save shelve|git stash -u
Bring back the last stash|restore unstash|git stash pop
List stashes||git stash list
Stop a merge|cancel conflict|git merge --abort
Stop a rebase|cancel conflict|git rebase --abort
Continue after solving conflicts|resolve|git rebase --continue
Keep their side of a file in a merge|conflict|git checkout --theirs <file>
Keep our side of a file in a merge|conflict|git checkout --ours <file>
Find lost commits|recover restore deleted branch|git reflog
Log as a graph|history tree|git log --oneline --graph --all
Commits that changed a file|history|git log --follow -p -- <file>
Commits that added or removed some text|search pickaxe|git log -S <text>
Commits whose message has some text|search|git log --grep <text>
Who changed each line|annotate author|git blame <file>
Changes that are staged|cached|git diff --staged
Changes of this branch since main|compare pull request|git diff main...HEAD
Files changed in a commit||git show --stat <commit>
Find the commit that broke something|debug|git bisect start
Tag a release|version annotated|git tag -a <tag> -m <message>
Push tags|version|git push --tags
Work on two branches at once|checkout|git worktree add <folder> <branch>
Change the address of the remote|move origin|git remote set-url origin <url>
Clone only the latest version|shallow fast|git clone --depth 1 <url>
Set your name|author identity|git config --global user.name <name>
Set your email|author identity|git config --global user.email <email>`

const quote = (v) => (/^[\w@%+=:,./~^-]+$/.test(v) ? v : `'${v.replaceAll("'", `'\\''`)}'`)

/** A command with <names> asks for them first. What is left empty stays as it is. */
const row = (line) => {
  const [, title, words, subtitle] = line.match(/^(.+?)\|(.*?)\|(.+)$/)
  const names = [...new Set(subtitle.match(/(?<=<)[a-z ]+(?=>)/g))]
  return {
    title,
    subtitle,
    keywords: [words],
    copy: subtitle,
    ...(names[0] && {
      args: names.map((name) => ({ name, placeholder: name, optional: true })),
      run: ({ args }) => ({ copy: subtitle.replace(/<([a-z ]+)>/g, (all, name) => (args[name] ? quote(args[name]) : all)) }),
    }),
  }
}

export default {
  id: 'git-cheatsheet',
  title: 'Git Cheat Sheet',
  about: 'Find the git command for what you want to do, fill it in and copy it.',
  icon: 'git',
  tags: ['Developer'],
  items: [{ title: 'Find Git Command', keywords: ['cheat sheet', 'cheatsheet', 'undo commit', 'branch', 'rebase', 'stash'], run: () => ({ title: 'Git Cheat Sheet', placeholder: 'What do you want to do?', empty: 'No command for that. Try undo, branch or stash.', list: COMMANDS.split('\n').map(row) }) }],
}

export const demo = 'git command'
export const tests = [
  { item: 0, min: 45 },
  { item: 0, type: 'undo last', first: 'Undo the last commit, keep the changes', then: { pick: 0, copies: 'git reset --soft HEAD~1' } },
  { item: 0, then: [{ type: 'message' }, { pick: 'Change the last', args: { message: "It's done" }, copies: "git commit --amend -m 'It'\\''s done'" }] },
  { item: 0, then: { pick: 'Tag a release', args: { tag: 'v1.2' }, copies: 'git tag -a v1.2 -m <message>' } },
  { item: 0, type: 'squash', rows: 1, first: 'Edit, join or reorder recent commits', then: { pick: 0, args: { number: '3' }, copies: 'git rebase -i HEAD~3' } },
  { item: 0, type: 'kubernetes', rows: 0, shows: 'No command for that' },
]
