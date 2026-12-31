// Names|width height in CSS pixels|pixel ratio
const DEVICES = `iPhone 18 Pro Max, 17 Pro Max, 16 Pro Max|440 956|3
iPhone 18 Pro, 17, 17 Pro, 16 Pro|402 874|3
iPhone Air|420 912|3
iPhone 16 Plus, 15 Plus, 15 Pro Max, 14 Pro Max|430 932|3
iPhone 16, 15, 15 Pro, 14 Pro|393 852|3
iPhone 17e, 16e, 14, 13, 13 Pro, 12, 12 Pro|390 844|3
iPhone 14 Plus, 13 Pro Max, 12 Pro Max|428 926|3
iPhone 13 mini, 12 mini, 11 Pro, X|375 812|3
iPhone SE (2nd and 3rd), 8|375 667|2
Pixel 10 Pro XL, 9 Pro XL, 8 Pro|448 997|3
Pixel 10 Pro, 9 Pro|427 952|3
Pixel 10, 9|360 808|3
Pixel 8, 8a, 7, 7a, 6, 6a|412 915|2.625
Galaxy S26, S25, S24|360 780|3
Galaxy S26 Ultra, S26+, S25 Ultra, S25+|412 891|3.5
Galaxy Z Fold 7, open|984 1092|2
Galaxy Z Fold 7 cover, Z Flip 7|360 840|3
iPad mini (6th and later)|744 1133|2
iPad (10th and later), Air 11″|820 1180|2
iPad (7th to 9th)|810 1080|2
iPad Pro 11″ (2018 to 2022)|834 1194|2
iPad Pro 11″ (M4 and later)|834 1210|2
iPad Air 13″, Pro 12.9″|1024 1366|2
iPad Pro 13″ (M4 and later)|1032 1376|2`

const row = (title, width, height, ratio) => ({
  title,
  hint: `${width} × ${height}`,
  subtitle: `Pixel ratio ${ratio}`,
  copy: `${width}x${height}`,
  icon: width < 600 ? 'phone' : 'monitor',
  actions: [{ title: 'Copy Media Query', icon: 'code', run: () => ({ copy: `@media (max-width: ${width}px)` }) }],
})

export default {
  id: 'device-viewports',
  title: 'Device Viewports',
  about: 'Screen sizes of phones and tablets in CSS pixels, with their pixel ratio.',
  icon: 'phone',
  tags: ['Design'],
  items: [
    {
      title: 'Device Viewports',
      keywords: ['iphone', 'ipad', 'android', 'pixel', 'galaxy', 'responsive', 'breakpoint', 'css pixels', 'screen size', 'dpr'],
      run: () => ({
        title: 'Device Viewports',
        placeholder: 'Device or width',
        empty: 'Not in this list',
        list: [
          { ...row('This window', innerWidth, innerHeight, +devicePixelRatio.toFixed(3)), id: 'own' },
          ...DEVICES.split('\n').map((line) => {
            const [title, size, ratio] = line.split('|')
            const [width, height] = size.split(' ')
            return { ...row(title, +width, +height, +ratio), keywords: [width] }
          }),
        ],
      }),
    },
  ],
}

export const demo = 'device viewports'
export const tests = [
  { item: 0, rows: 25, first: 'This window' },
  { item: 0, type: 'iphone se', rows: 1, shows: ['375 × 667', 'Pixel ratio 2'], then: { pick: 0, copies: '375x667' } },
  { item: 0, type: '402', rows: 1, shows: 'iPhone 18 Pro, 17', then: { action: 'Media', copies: '@media (max-width: 402px)' } },
  { item: 0, type: 'nokia', rows: 0, shows: 'Not in this list' },
]
