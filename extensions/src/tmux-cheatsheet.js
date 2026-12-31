// Case matters: d detaches, D does not.
// Title|key after the prefix|the same as a command|other words
const KEYS = `Split left and right|%|split-window -h|vertical pane side by side
Split top and bottom|"|split-window -v|horizontal pane
Go to the next pane|o|select-pane -t :.+|switch focus arrow
Go to the previous pane|;|last-pane|switch back
Zoom a pane|z|resize-pane -Z|maximize fullscreen toggle
Close a pane|x|kill-pane|remove
Move a pane to its own window|!|break-pane|tab
Change the layout|Space|next-layout|arrange tiled even
Swap with the next pane|}|swap-pane -D|move
Show pane numbers|q|display-panes|jump
New window|c|new-window|tab create
Next window|n|next-window|tab
Previous window|p|previous-window|tab
Last used window|l|last-window|tab back
Rename a window|,|rename-window name|tab title
Close a window|&|kill-window|tab remove
Choose a window from a list|w|choose-tree -Zw|tab switch
Detach|d|detach-client|leave background exit
Choose a session from a list|s|choose-tree -Zs|switch
Rename a session|$|rename-session name|title
Scroll and copy|[|copy-mode|history select
Paste|]|paste-buffer|
Show all keys|?|list-keys|help shortcuts
Enter a command|:|command-prompt|
Start a session with a name||new -s work|create
List sessions||ls|running
Go back to a session||attach -t work|resume reattach
Go to a session, or start it||new -A -s work|attach create
End a session||kill-session -t work|close
End everything||kill-server|close all quit
Use the mouse||set -g mouse on|scroll config
Reload the settings||source-file ~/.tmux.conf|config refresh
Use Ctrl+A as the prefix||set -g prefix C-a|screen change config
Type in all panes at once||set -w synchronize-panes|broadcast servers toggle`

export default {
  id: 'tmux-cheatsheet',
  title: 'Tmux Cheat Sheet',
  about: 'Look up tmux keys, and copy the command that does the same.',
  icon: 'terminal',
  tags: ['Developer'],
  items: [
    {
      title: 'Find Tmux Key',
      keywords: ['terminal multiplexer', 'pane', 'split', 'session', 'cheat sheet', 'shortcut'],
      run: () => ({
        title: 'Tmux',
        placeholder: 'What do you want to do?',
        empty: 'No key for that. Try pane, window or session.',
        list: KEYS.split('\n').map((line) => {
          const [title, key, command, words] = line.split('|')
          return { title, subtitle: `tmux ${command}`, hint: key && `Ctrl+B ${key}`, keywords: [words], copy: `tmux ${command}` }
        }),
      }),
    },
  ],
}

export const demo = 'tmux'
export const tests = [
  { item: 0, rows: 34, first: 'Split left and right', shows: 'Ctrl+B %', then: { pick: 0, copies: 'tmux split-window -h' } },
  { item: 0, type: 'reattach', rows: 1, then: { pick: 0, copies: 'tmux attach -t work' } },
  { item: 0, type: 'detach', shows: 'Ctrl+B d' },
  { item: 0, type: 'emacs', rows: 0, shows: 'No key for that' },
]
