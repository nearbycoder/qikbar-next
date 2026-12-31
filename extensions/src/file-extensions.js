const EXTENSIONS = `Documents|pdf PDF document, any browser|docx doc Word document|odt LibreOffice Writer text|rtf Formatted text, any word processor|txt Plain text|log Messages of a program|md Markdown text|pages Apple Pages document|epub E-book|ics Calendar event|vcf Contact card|eml Saved email
Tables and data|xlsx xls Excel workbook|ods LibreOffice Calc sheet|numbers Apple Numbers sheet|csv Table, comma separated|tsv Table, tab separated|json Data for programs|jsonl One JSON value per line|xml Data with tags|yaml yml Settings|toml Settings|ini conf Settings|env Secrets and settings, keep it private|db sqlite SQLite database|sql Database commands|parquet Columns of data, for analysis tools
Slides|pptx ppt PowerPoint slides|odp LibreOffice Impress slides|key Apple Keynote slides, or a private key
Pictures|jpg jpeg Photo, compressed|png Picture without loss, can be transparent|gif Short animation|webp avif Smaller web picture|svg Vector graphic, a browser or Inkscape|heic iPhone photo, needs a codec on Windows|bmp Uncompressed picture|tif tiff Scan or print picture|ico Icon|raw dng cr2 nef arw Raw photo from a camera|psd Photoshop picture, also GIMP|ai Illustrator drawing|dwg AutoCAD drawing
Sound|mp3 Music, plays everywhere|m4a aac Music, Apple’s usual format|wav aiff Uncompressed sound|flac Music without loss|ogg opus Free compressed sound|mid midi Notes, not sound
Video|mp4 m4v Video, plays everywhere|mov QuickTime video|mkv Video with many tracks, VLC|webm Web video|avi wmv Old Windows video, VLC|srt vtt Subtitles
Archives|zip Archive, opens everywhere|rar Archive, 7-Zip or The Unarchiver|7z Archive, 7-Zip or The Unarchiver|tar Files in one, not compressed|gz tgz Compressed on Linux|xz zst Compressed on Linux, small|iso Disc image|dmg Mac installer|pkg Mac installer package
Programs|exe msi Windows program or installer, only run it if you trust it|app Mac program|deb Debian or Ubuntu package|AppImage Linux program, make it executable|apk aab Android app|ipa iPhone app|jar Java program|bat cmd ps1 Windows script|sh Shell script|dll so dylib Library that programs share
Code|html htm Web page|css scss Web page styles|js mjs JavaScript|ts TypeScript, or a video stream|jsx tsx React component|vue svelte astro Web component|py Python|ipynb Jupyter notebook|java class Java|kt Kotlin|swift Swift|c h C|cpp hpp C++|cs C#|go Go|rs Rust|rb Ruby|php PHP|wasm WebAssembly|lock Exact versions of packages|map Source map, from built code to source|patch diff Changes to source code
Fonts and 3D|ttf otf Font|woff woff2 Web font|stl 3D model to print|obj 3D model|glb gltf 3D model for the web|blend Blender scene|gcode Commands for a 3D printer
Other|pem crt cer Certificate|p12 pfx Certificate with its private key|bak old Backup copy|tmp Temporary, can usually go|part crdownload Unfinished download|torrent List of files to share|lnk Windows shortcut|gpx GPS track|geojson Map data`

const rows = () =>
  EXTENSIONS.split('\n').flatMap((line) => {
    const [section, ...types] = line.split('|')
    return types.map((type) => {
      const [, names, title] = type.match(/^((?:[a-z\d]+ |AppImage )+)(.+)$/)
      const dots = names.trim().split(' ').map((n) => '.' + n)
      return { id: names, title, subtitle: dots.join(' '), section, icon: 'file', copy: dots[0] }
    })
  })

export default {
  id: 'file-extensions',
  title: 'File Extensions',
  about: 'Find out what kind of file an extension stands for.',
  icon: 'file',
  tags: ['Developer'],
  items: [
    {
      title: 'File Extensions',
      keywords: ['file type', 'format', 'open', 'what is', 'suffix'],
      run: () => ({ title: 'File Extensions', placeholder: 'Extension or kind of file', empty: 'Not in this list', list: rows() }),
    },
  ],
  sources: [{ title: 'File Extension', match: /^\.[a-z\d]{1,10}$/i, top: true, search: (query) => rows().filter((r) => r.subtitle.toLowerCase().split(' ').includes(query.toLowerCase())) }],
}

export const demo = '.heic'
export const tests = [
  { query: '.heic', rows: 1, first: 'iPhone photo, needs a codec on Windows' },
  { query: '.CR2', first: 'Raw photo from a camera' },
  { query: '.zzz', rows: 0 },
  { query: 'heic', rows: 0 },
  { item: 0, min: 95, then: { type: 'subtitles', rows: 1, shows: '.srt .vtt' } },
  { item: 0, type: '.appimage', then: { pick: 0, copies: '.AppImage' } },
  { item: 0, type: 'c#', first: 'C#', shows: '.cs' },
  { item: 0, type: 'zzz', rows: 0, shows: 'Not in this list' },
]
