// Code|place|more words to find it. A star means it must be enabled first.
const REGIONS = `us-east-1|N. Virginia|usa
us-east-2|Ohio|usa
us-west-1|N. California|usa san francisco
us-west-2|Oregon|usa
ca-central-1|Canada Central|montreal
ca-west-1*|Calgary|canada
mx-central-1*|Mexico Central|queretaro
sa-east-1|São Paulo|brazil south america
sa-west-1*|Chile|south america santiago
eu-west-1|Ireland|europe dublin
eu-west-2|London|europe uk united kingdom
eu-west-3|Paris|europe france
eu-central-1|Frankfurt|europe germany
eu-central-2*|Zurich|europe switzerland
eu-north-1|Stockholm|europe sweden
eu-south-1*|Milan|europe italy
eu-south-2*|Spain|europe aragon
af-south-1*|Cape Town|south africa
il-central-1*|Tel Aviv|israel
me-south-1*|Bahrain|middle east
me-central-1*|UAE|middle east united arab emirates dubai
ap-south-1|Mumbai|asia india
ap-south-2*|Hyderabad|asia india
ap-southeast-1|Singapore|asia
ap-southeast-2|Sydney|australia
ap-southeast-3*|Jakarta|asia indonesia
ap-southeast-4*|Melbourne|australia
ap-southeast-5*|Malaysia|asia kuala lumpur
ap-southeast-6*|New Zealand|auckland
ap-southeast-7*|Thailand|asia bangkok
ap-east-1*|Hong Kong|asia china
ap-east-2*|Taipei|asia taiwan
ap-northeast-1|Tokyo|asia japan
ap-northeast-2|Seoul|asia south korea
ap-northeast-3|Osaka|asia japan`

const rows = () =>
  REGIONS.split('\n').map((line) => {
    const [, code, star, place, words] = line.match(/^([\w-]+)(\*?)\|(.+)\|(.+)$/)
    return {
      title: code,
      subtitle: place,
      hint: star && 'Enable it first',
      keywords: [words],
      copy: code,
      icon: 'cloud',
      actions: [{ title: 'Open Console in This Region', icon: 'external', run: (ctx) => ctx.go(`https://${code}.console.aws.amazon.com/console/home?region=${code}`) }],
    }
  })

export default {
  id: 'aws-regions',
  title: 'AWS Regions',
  about: 'Find the code of an AWS region by city or country, or the place of a code.',
  icon: 'cloud',
  tags: ['Developer'],
  items: [
    { title: 'AWS Regions', keywords: ['amazon', 'cloud', 'datacenter', 'location', 'us-east-1'], run: () => ({ title: 'AWS Regions', placeholder: 'City, country or code', empty: 'No AWS region there', list: rows() }) },
  ],
  sources: [{ title: 'AWS Region', match: /^(us|ca|mx|sa|eu|af|il|me|ap)-[a-z]+-\d$/i, top: true, search: (query) => rows().filter((r) => r.title === query.toLowerCase()) }],
}

export const demo = 'eu-central-1'
export const tests = [
  { query: 'eu-central-1', rows: 1, shows: 'Frankfurt', then: { pick: 0, copies: 'eu-central-1' } },
  { query: 'eu-central-9', rows: 0 },
  { query: 'us-citizen', rows: 0 },
  { item: 0, rows: 35 },
  { item: 0, type: 'santiago', rows: 1, first: 'sa-west-1' },
  { item: 0, type: 'spain', first: 'eu-south-2', shows: 'Enable it first', then: { action: 'Open Console', opens: 'https://eu-south-2.console.aws.amazon.com/console/home?region=eu-south-2' } },
  { item: 0, type: 'moscow', rows: 0, shows: 'No AWS region there' },
]
