// Signals 1 to 31 on Linux. macOS and BSD number some of them differently.
const SIGNALS = `HUP The terminal closed; many servers reload|INT Ctrl+C|QUIT Ctrl+\\, with a core dump|ILL Illegal instruction|TRAP Breakpoint for a debugger|ABRT The program gave up, such as a failed assertion|BUS Bad memory access|FPE Arithmetic error, such as dividing by zero|KILL Forced end, often out of memory; can’t be caught|USR1 Free for programs to use|SEGV Segmentation fault, access to memory it doesn’t own|USR2 Free for programs to use|PIPE Wrote to a pipe nobody reads|ALRM A timer ran out|TERM Polite request to end; the default of kill|STKFLT Not used|CHLD A child process ended|CONT Go on after a stop|STOP Pause; can’t be caught|TSTP Ctrl+Z|TTIN Read the terminal from the background|TTOU Wrote to the terminal from the background|URG Urgent data on a socket|XCPU CPU time limit reached|XFSZ File size limit reached|VTALRM A virtual timer ran out|PROF A profiling timer ran out|WINCH The terminal changed size|IO Input or output is ready|PWR Power failure|SYS Unknown system call`
  .split('|')
  .map((s) => s.match(/^(\w+) (.+)$/).slice(1))

const CODES = {
  0: 'Success',
  1: 'General error',
  2: 'Wrong use of a command or option',
  64: 'EX_USAGE: wrong use of the command',
  65: 'EX_DATAERR: the input is wrong',
  66: 'EX_NOINPUT: can’t read the input file',
  67: 'EX_NOUSER: no such user',
  68: 'EX_NOHOST: no such host',
  69: 'EX_UNAVAILABLE: a service is missing',
  70: 'EX_SOFTWARE: internal error',
  71: 'EX_OSERR: the system could not do it',
  72: 'EX_OSFILE: a system file is missing',
  73: 'EX_CANTCREAT: can’t create the output file',
  74: 'EX_IOERR: input or output failed',
  75: 'EX_TEMPFAIL: try again later',
  76: 'EX_PROTOCOL: the other side gave a wrong answer',
  77: 'EX_NOPERM: not allowed',
  78: 'EX_CONFIG: the settings are wrong',
  124: 'The timeout command stopped it',
  125: 'docker run itself failed',
  126: 'Found, but can’t be run: not executable',
  127: 'Command not found',
  128: 'Fatal error in git, or a wrong exit code',
  255: 'Error; ssh could not connect, or exit -1',
}

const row = (code, title, subtitle, words) => ({ id: `${code}`, title, subtitle, hint: `${code}`, keywords: [`${code}`, words ?? ''], copy: `${code}` })
const exits = () => [
  ...Object.entries(CODES).map(([code, text]) => row(code, text)),
  ...SIGNALS.map(([name, text], i) => row(129 + i, `Ended by SIG${name}`, text, `kill -${i + 1}`)),
].sort((a, b) => a.id - b.id)

export default {
  id: 'exit-codes',
  title: 'Exit Codes and Signals',
  about: 'What a program’s exit code means, such as 127 or 137, and the signals behind it.',
  icon: 'terminal',
  tags: ['Developer'],
  items: [
    { title: 'Exit Codes', keywords: ['status', 'return code', 'bash', 'unix', 'linux', '137', '127'], run: () => ({ title: 'Exit Codes', placeholder: 'Code or signal', empty: 'No common meaning. Each program can choose its own codes.', list: exits() }) },
    {
      title: 'Unix Signals',
      keywords: ['kill', 'sigterm', 'sigkill', 'sigint', 'linux'],
      quiet: true,
      run: () => ({
        title: 'Signals on Linux',
        placeholder: 'Name or number',
        empty: 'No such signal',
        list: SIGNALS.map(([name, subtitle], i) => ({ title: `SIG${name}`, subtitle, hint: `${i + 1}`, keywords: [`${i + 1}`], copy: `kill -${name}` })),
      }),
    },
  ],
  sources: [{ title: 'Exit Code', match: /^(exit|exit code|exited with code) \d{1,3}$/i, top: true, search: (query) => exits().filter((r) => r.id === query.match(/\d+/)[0]).map((r) => ({ ...r, icon: 'terminal' })) }],
}

export const demo = 'exit code 137'
export const tests = [
  { query: 'exit code 137', rows: 1, first: 'Ended by SIGKILL', shows: 'out of memory', then: { pick: 0, copies: '137' } },
  { query: 'exit 127', first: 'Command not found' },
  { query: 'exit 128', first: /git/ },
  { query: 'exit 143', first: 'Ended by SIGTERM' },
  { query: 'exit 139', first: 'Ended by SIGSEGV' },
  { query: 'exit 130', shows: ['SIGINT', 'Ctrl+C'] },
  { query: 'exit 99', rows: 0 },
  { query: 'exit survey', rows: 0 },
  { item: 'Exit', type: '126', first: 'Found, but can’t be run: not executable' },
  { item: 'Signals', rows: 31, then: { type: 'ctrl+z', rows: 1, shows: 'SIGTSTP' } },
  { item: 'Signals', then: [{ type: 'SIGTERM', shows: '15' }, { pick: 0, copies: 'kill -TERM' }] },
]
