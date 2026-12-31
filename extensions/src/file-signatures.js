// Name|bytes in hex, ?? is any byte|offset. The more exact one comes first.
const SIGNATURES = `PNG image .png|89504E470D0A1A0A
JPEG image .jpg|FFD8FF
GIF image .gif|47494638
WebP image .webp|52494646????????57454250
WAV audio .wav|52494646????????57415645
AVI video .avi|52494646????????41564920
AVIF image .avif|????????6674797061766966
HEIC photo .heic|????????6674797068656963
HEIC photo, 10-bit .heic|????????6674797068656978
HEIC or AVIF image .heic .avif|????????667479706D696631
QuickTime video .mov|????????667479707174
M4A audio .m4a|????????667479704D3441
3GP video .3gp|????????66747970336770
MP4 video .mp4|????????66747970
TIFF image, little-endian .tif|49492A00
TIFF image, big-endian .tif|4D4D002A
BMP image .bmp|424D
Icon .ico|00000100
Photoshop file .psd|38425053
JPEG XL image .jxl|FF0A
JPEG XL image, container .jxl|0000000C4A584C20
PDF document .pdf|255044462D
ZIP archive, also .docx .xlsx .jar .apk .epub|504B0304
Empty ZIP archive .zip|504B0506
RAR archive .rar|526172211A07
7-Zip archive .7z|377ABCAF271C
GZIP archive .gz|1F8B
BZIP2 archive .bz2|425A68
XZ archive .xz|FD377A585A00
Zstandard archive .zst|28B52FFD
Old Office document .doc .xls .ppt, also .msi|D0CF11E0A1B11AE1
RTF document .rtf|7B5C727466
MP3 audio with tags .mp3|494433
MP3 audio .mp3|FFFB
MP3 audio, low sample rate .mp3|FFF3
FLAC audio .flac|664C6143
Ogg audio or video .ogg|4F676753
MIDI music .mid|4D546864
Matroska or WebM video .mkv .webm|1A45DFA3
SQLite database .sqlite|53514C69746520666F726D6174203300
WebAssembly .wasm|0061736D
Linux program (ELF)|7F454C46
Windows program .exe .dll|4D5A
macOS program, universal; or Java .class|CAFEBABE
macOS program, 64-bit|CFFAEDFE
WOFF2 font .woff2|774F4632
WOFF font .woff|774F4646
TrueType font .ttf|0001000000
OpenType font .otf|4F54544F
Script with a shebang|2321
XML text .xml|3C3F786D6C
UTF-8 text with a byte order mark|EFBBBF`
  .split('\n')
  .map((line) => line.split('|'))

const spaced = (hex) => hex.match(/../g).join(' ')
/** As far as both go. What is only ?? so far says nothing. */
const fits = (hex, sign) => {
  const start = sign.slice(0, hex.length)
  return /\d|[A-F]/.test(start) && new RegExp('^' + start.replaceAll('?', '.')).test(hex)
}
const row = ([title, sign]) => ({ id: sign, title, subtitle: spaced(sign), copy: spaced(sign), icon: 'file' })

async function pick(ctx) {
  const input = Object.assign(document.createElement('input'), { type: 'file' })
  const file = await new Promise((done) => {
    input.onchange = () => done(input.files[0])
    input.oncancel = () => done()
    input.click()
  })
  if (!file) return false
  const bytes = new Uint8Array(await file.slice(0, 32).arrayBuffer())
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()
  if (!hex) throw new Error('The file is empty')
  ctx.setQuery(spaced(hex))
  return false
}

export default {
  id: 'file-signatures',
  title: 'File Signatures',
  about: 'Tell what a file really is from its first bytes. Files stay on your device.',
  icon: 'file',
  tags: ['Developer'],
  items: [
    {
      title: 'Identify File by Magic Bytes',
      keywords: ['signature', 'header', 'hex', 'file type', 'format', 'unknown file'],
      run: () => ({
        title: 'File Signatures',
        placeholder: 'First bytes in hex, or a format',
        empty: 'No known signature. Text files have none.',
        wait: 0,
        actions: [{ title: 'Read Bytes From a File', icon: 'upload', run: pick }],
        list(query) {
          const hex = query.replace(/0x|[\s,:]/gi, '').toUpperCase()
          // “face” may be a word.
          const isHex = /^([\dA-F]{2}){2,}$/.test(hex) && (/\d/.test(hex) || !!hex[7])
          const found = SIGNATURES.filter(([name, sign]) => (isHex ? fits(hex, sign) : name.toLowerCase().includes(query.trim().toLowerCase())))
          // HEIC and AVIF files start like MP4, which is then no answer.
          return found.filter(([, a]) => !isHex || !found.some(([, b]) => b !== a && b.startsWith(a) && b.length <= hex.length)).map(row)
        },
      }),
    },
  ],
}

export const demo = 'magic bytes'
export const tests = [
  { item: 0, rows: 52, first: 'PNG image .png' },
  { item: 0, type: '89 50 4e 47 0d 0a 1a 0a 00 00', rows: 1, first: 'PNG image .png', then: { pick: 0, copies: '89 50 4E 47 0D 0A 1A 0A' } },
  { item: 0, type: '0x25, 0x50, 0x44', rows: 1, first: 'PDF document .pdf' },
  { item: 0, type: '52 49 46 46 24 08 00 00 57 41 56 45', rows: 1, first: 'WAV audio .wav' },
  { item: 0, type: '00000020667479706d703432', rows: 1, first: 'MP4 video .mp4' },
  { item: 0, type: '00 00 00 18 66 74 79 70 6d 69 66 31', rows: 1, first: 'HEIC or AVIF image .heic .avif' },
  { item: 0, type: 'ff f3 40 c4', rows: 1, first: /^MP3/ },
  { item: 0, type: 'cafebabe', rows: 1 },
  { item: 0, type: 'docx', rows: 1, shows: '50 4B 03 04' },
  { item: 0, type: '12345678', rows: 0, shows: 'No known signature' },
  {
    before({ window }) {
      window.HTMLInputElement.prototype.click = function () {
        Object.defineProperty(this, 'files', { value: [new Blob([new Uint8Array([0x1f, 0x8b, 8, 0])])] })
        this.onchange()
      }
    },
    item: 0,
    then: { action: 'Read Bytes', rows: 1, first: 'GZIP archive .gz' },
  },
  {
    before({ window }) {
      window.HTMLInputElement.prototype.click = function () {
        this.oncancel()
      }
    },
    item: 0,
    then: { action: 'Read Bytes', rows: 52 },
  },
]
