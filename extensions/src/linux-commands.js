const COMMANDS = String.raw`Find files by name|search locate wildcard|find . -iname <pattern>
Find text in files|search recursive|grep -rn <text> .
Find files over 100 MB|large big|find . -type f -size +100M
Find files changed in the last day|recent modified|find . -type f -mtime -1
Replace text in a file|substitute|sed -i 's/old/new/g' <file>
Space used by each folder here|disk size largest|du -sh -- * | sort -h
Free space on disks|full|df -h
Free memory|ram|free -h
Processes using the most CPU|top slow|ps aux --sort=-%cpu | head
Processes using the most memory|ram|ps aux --sort=-%mem | head
What is using a port|listen address already in use lsof|sudo ss -tlnp 'sport = :<port>'
Find a process by name|pid|pgrep -af <name>
Stop a process|terminate end|kill <pid>
Stop a process that ignores you|force|kill -9 <pid>
Stop processes by name|kill end|pkill -f <name>
Keep a command running after logout|background|nohup ./job.sh > job.log 2>&1 &
Repeat a command every 2 seconds|monitor|watch -n 2 <command>
Follow a log as it grows|live|tail -F <file>
Logs of a service since an hour ago|systemd|journalctl -u <service> --since '1 hour ago'
Restart a service|systemd|sudo systemctl restart <service>
Start a service at every boot|systemd|sudo systemctl enable --now <service>
Make a file executable|permission denied script|chmod +x <file>
Change the owner of a folder|permission|sudo chown -R <user>: <folder>
Pack a folder|compress zip gzip|tar -czf <archive>.tar.gz <folder>
Unpack an archive|extract untar gz|tar -xf <archive>
List what is in an archive|show|tar -tf <archive>
Copy a folder to a server|upload sync deploy|rsync -avz <folder> <user>@<host>:<path>
Copy a file from a server|download ssh|scp <user>@<host>:<path> .
Create an SSH key|generate|ssh-keygen -t ed25519
Log in to a server without a password|key|ssh-copy-id <user>@<host>
Reach a port of a server from here|tunnel forward|ssh -N -L <port>:localhost:<port> <user>@<host>
Download a file|wget|curl -fLO <url>
Show only response headers|http|curl -sI <url>
Post JSON|http api request|curl --json <data> <url>
My public IP address|external|curl https://api.ipify.org
Addresses of this computer|local ifconfig|ip -br address
Look up a domain|dns nslookup|dig +short <domain>
Count lines in a file|number|wc -l <file>
Count repeated lines|duplicates frequency|sort <file> | uniq -c | sort -rn
Remove repeated lines, keep the order|duplicates dedupe unique|awk '!seen[$0]++' <file>
Show one column|field cut|awk '{print $1}' <file>
Compare two files|difference|diff -u <old> <new>
Checksum of a file|hash verify|sha256sum <file>
Link to a file or folder|symlink symbolic|ln -s <target> <link>
Create nested folders|directory|mkdir -p <path>
Version of this Linux|distribution ubuntu|cat /etc/os-release
How long it has been running|load boot|uptime
Edit scheduled jobs|cron|crontab -e`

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
  id: 'linux-commands',
  title: 'Linux Commands',
  about: 'Find the shell command for a task, fill it in and copy it.',
  icon: 'terminal',
  tags: ['Developer'],
  items: [{ title: 'Find Linux Command', keywords: ['shell', 'bash', 'terminal', 'unix', 'cheat sheet', 'find', 'grep', 'tar', 'ssh'], run: () => ({ title: 'Linux Commands', placeholder: 'What do you want to do?', empty: 'No command for that. Try file, disk or port.', list: COMMANDS.split('\n').map(row) }) }],
}

export const demo = 'linux command'
export const tests = [
  { item: 0, then: [{ type: 'by name' }, { pick: 'Find files by name', args: { pattern: '*.log' }, copies: "find . -iname '*.log'" }] },
  { item: 0, type: 'port already', rows: 1, then: { pick: 0, args: { port: '3000' }, copies: "sudo ss -tlnp 'sport = :3000'" } },
  { item: 0, then: { pick: 'Space used', copies: 'du -sh -- * | sort -h' } },
  { item: 0, then: { pick: 'Reach a port', args: { port: '5432', user: 'ada' }, copies: 'ssh -N -L 5432:localhost:5432 ada@<host>' } },
  { item: 0, type: 'photoshop', rows: 0, shows: 'No command for that' },
]
