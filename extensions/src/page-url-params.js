export default {
  id: 'page-url-params',
  title: 'URL Parameters',
  about: 'Edit, add or remove the query parameters of the page’s address.',
  icon: 'filter',
  tags: ['Page'],
  items: [
    {
      title: 'Edit URL Parameters',
      keywords: ['query string', 'search params', 'address', 'link', 'variables'],
      run() {
        const all = [...new URL(location.href).searchParams]
        return {
          title: 'URL Parameters',
          button: 'Open',
          form: [
            ...all.map(([label, value], i) => ({ name: String(i), label, value, optional: true, help: i ? undefined : 'Clear a field to remove the parameter.' })),
            { name: 'more', label: 'Add', placeholder: 'page=2&sort=new', optional: true, check: (v) => (!v || v.includes('=') ? '' : 'Type a name and a value, such as page=2') },
          ],
          submit(values, { go }) {
            const url = new URL(location.href)
            url.search = new URLSearchParams([...all.map(([k], i) => [k, values[i]]).filter(([, v], i) => v || (i < all.length && !all[i][1])), ...new URLSearchParams(values.more)])
            // The browser may write the same values in another way, such as + for %20.
            if (`${url.searchParams}` === `${new URL(location.href).searchParams}`) return { toast: 'Nothing changed' }
            go(url.href)
          },
        }
      },
    },
  ],
}

export const demo = 'url parameters'

const url = 'https://site.example/a?tag=x&tag=y%20z&page=1#list'
export const tests = [
  { url, item: 0, shows: ['tag', 'y z', 'page', 'Clear a field'], then: { submit: { 1: 'new one', 2: '' }, opens: 'https://site.example/a?tag=x&tag=new+one#list' } },
  { item: 0, submit: { more: 'page=2&sort=a b' }, opens: 'https://site.example/page?page=2&sort=a+b' },
  { url, item: 0, submit: { 0: '', 1: '', 2: '' }, opens: 'https://site.example/a#list' },
  { item: 0, submit: {}, shows: 'Nothing changed' },
  { url, item: 0, submit: {}, shows: 'Nothing changed' },
  // A parameter that never had a value stays.
  { url: 'https://site.example/?debug&a=1', item: 0, submit: { 1: '2' }, opens: 'https://site.example/?debug=&a=2' },
  { item: 0, submit: { more: 'page' }, shows: 'Type a name and a value' },
  { url: 'https://shop.example/shoes?color=blue&size=42&sort=price&page=3', item: 0, submit: { 3: '4' }, opens: 'https://shop.example/shoes?color=blue&size=42&sort=price&page=4', preview: true },
]
