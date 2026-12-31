// Group, then type:extensions. Without a colon, the type is the extension.
const TYPES = `text html:html,htm css csv calendar:ics markdown:md,markdown javascript:js,mjs plain:txt,log vcard:vcf vtt
image jpeg:jpg,jpeg png gif webp avif svg+xml:svg x-icon:ico bmp tiff:tiff,tif heic heif jxl apng
audio mpeg:mp3 mp4:m4a wav ogg:oga,ogg,opus flac aac midi:mid,midi
video mp4 webm quicktime:mov ogg:ogv mpeg:mpeg,mpg x-msvideo:avi x-matroska:mkv mp2t:ts 3gpp:3gp
font woff woff2 ttf otf
model gltf+json:gltf gltf-binary:glb obj stl vnd.usdz+zip:usdz
application json ld+json:jsonld geo+json:geojson manifest+json:webmanifest xml yaml:yaml,yml toml pdf zip gzip:gz x-tar:tar x-7z-compressed:7z vnd.rar:rar x-bzip2:bz2 wasm rtf sql epub+zip:epub java-archive:jar x-sh:sh atom+xml:atom rss+xml:rss vnd.apple.mpegurl:m3u8 dash+xml:mpd octet-stream:bin,exe,dmg,iso vnd.android.package-archive:apk msword:doc vnd.openxmlformats-officedocument.wordprocessingml.document:docx vnd.ms-excel:xls vnd.openxmlformats-officedocument.spreadsheetml.sheet:xlsx vnd.ms-powerpoint:ppt vnd.openxmlformats-officedocument.presentationml.presentation:pptx vnd.oasis.opendocument.text:odt vnd.oasis.opendocument.spreadsheet:ods vnd.oasis.opendocument.presentation:odp x-www-form-urlencoded:`
const EXTRA = { 'x-www-form-urlencoded': 'HTML forms' }

const rows = () =>
  TYPES.split('\n').flatMap((line) => {
    const [group, ...types] = line.split(' ')
    return types.map((spec) => {
      const [type, names = type] = spec.split(':')
      const copy = `${group}/${type}`
      return { title: names ? '.' + names.replaceAll(',', ', .') : EXTRA[type], subtitle: copy, section: group, copy, icon: 'file' }
    })
  })

export default {
  id: 'mime-types',
  title: 'MIME Types',
  about: 'Find the MIME type of a file extension, or the extension of a type.',
  icon: 'file',
  tags: ['Developer'],
  items: [
    {
      title: 'MIME Types',
      keywords: ['content-type', 'media type', 'file extension', 'mimetype'],
      run: () => ({ title: 'MIME Types', placeholder: 'Extension or type', empty: 'Not in this list. Unknown files are sent as application/octet-stream.', list: rows() }),
    },
  ],
  sources: [
    {
      title: 'MIME Type',
      match: /^(mime|mime type|content-type) \.?[a-z\d]{1,12}$/i,
      top: true,
      search(query) {
        const name = '.' + query.toLowerCase().split(/[ .]+/).pop()
        return rows().filter((r) => r.title.split(', ').includes(name)).map((r) => ({ ...r, title: r.copy, subtitle: r.title, section: undefined }))
      },
    },
  ],
}

export const demo = 'mime webp'
export const tests = [
  { item: 0, type: 'image', preview: true, rows: 13, first: '.jpg, .jpeg', shows: 'image/png' },
  { query: 'mime webp', rows: 1, first: 'image/webp', then: { pick: 0, copies: 'image/webp' } },
  { query: 'content-type .JS', first: 'text/javascript' },
  { query: 'mime type ogg', first: 'audio/ogg' },
  { query: 'mime artist', rows: 0 },
  { item: 0, type: 'docx', rows: 1, then: { pick: 0, copies: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' } },
  { item: 0, type: 'urlencoded', first: 'HTML forms' },
  { item: 0, type: 'psd', rows: 0, shows: 'application/octet-stream' },
]
