// Platform, then use|size
const SIZES = `Instagram|post, portrait|1080 1350|post, square|1080 1080|post, tall|1080 1440|post, landscape|1080 566|story or reel|1080 1920|profile picture|320 320
Facebook|post, portrait|1080 1350|post, square|1080 1080|link preview|1200 630|cover photo|851 315|group cover|1640 856|event cover|1920 1005|story or reel|1080 1920|profile picture|320 320
X (Twitter)|post|1600 900|header|1500 500|link preview|1200 630|profile picture|400 400
LinkedIn|post, square|1080 1080|post, portrait|1080 1350|link preview|1200 627|personal banner|1584 396|company cover|1512 256|profile picture|400 400
YouTube|thumbnail|3840 2160|thumbnail, small file|1280 720|channel banner|2560 1440|Short|1080 1920|profile picture|800 800
TikTok|video or photo|1080 1920|profile picture|200 200
Pinterest|pin|1000 1500|cover|800 450
Bluesky|banner|1500 500|link preview|1200 630|profile picture|400 400
Websites|Open Graph image|1200 630|Apple touch icon|180 180|favicon|32 32|app icon in a web manifest|512 512
GitHub|social preview of a repository|1280 640
App stores|App Store icon|1024 1024|Google Play icon|512 512|Google Play feature graphic|1024 500`
const gcd = (a, b) => (b ? gcd(b, a % b) : a)

export default {
  id: 'social-image-sizes',
  title: 'Social Image Sizes',
  about: 'Recommended pixel sizes for posts, covers, stories and link previews.',
  icon: 'image',
  tags: ['Design'],
  items: [
    {
      title: 'Social Image Sizes',
      keywords: ['instagram', 'facebook', 'linkedin', 'youtube thumbnail', 'twitter', 'tiktok', 'banner', 'open graph', 'cover photo'],
      run: () => ({
        title: 'Social Image Sizes',
        placeholder: 'Platform or use',
        empty: 'Not in this list. 1080 × 1080 is safe for posts nearly everywhere.',
        list: SIZES.split('\n').flatMap((line) => {
          const [name, ...cells] = line.split('|')
          return cells.flatMap((use, i) => {
            if (i % 2) return []
            const [w, h] = cells[i + 1].split(' ')
            const d = gcd(+w, +h)
            return [{ title: `${name.replace(/^(Websites|App stores)$/, '')} ${use}`.trim(), section: name, hint: `${w} × ${h}`, subtitle: h / d > 20 || w / d > 20 ? `${(w / h).toFixed(2)}:1` : `${w / d}:${h / d}`, copy: `${w}x${h}`, icon: 'image' }]
          })
        }),
      }),
    },
  ],
}

export const demo = 'social image sizes'
export const tests = [
  { item: 0, min: 39, first: 'Instagram post, portrait', shows: ['4:5', '1080 × 1350'] },
  { item: 0, type: 'youtube thumb', rows: 2, shows: ['16:9', '1280 × 720'], then: { pick: 0, copies: '3840x2160' } },
  { item: 0, type: 'company cover', rows: 1, shows: '1512 × 256' },
  { item: 0, type: 'open graph', first: 'Open Graph image', shows: '1.90:1' },
  { item: 0, type: 'myspace', rows: 0, shows: '1080 × 1080 is safe' },
]
