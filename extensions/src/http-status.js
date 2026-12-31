const CODES = `100 Continue|Go on and send the body
101 Switching Protocols|Changing to WebSocket or similar
102 Processing|Received, not finished yet
103 Early Hints|Links to preload before the real answer
200 OK|It worked
201 Created|Something new exists; Location says where
202 Accepted|Queued, but not done yet
203 Non-Authoritative Information|A proxy changed the answer
204 No Content|It worked; nothing to send
205 Reset Content|It worked; clear the form
206 Partial Content|Part of a file, as Range asked
207 Multi-Status|Several results in one (WebDAV)
208 Already Reported|Listed earlier (WebDAV)
226 IM Used|Only the changes
300 Multiple Choices|Several versions to choose from
301 Moved Permanently|New address; POST may become GET
302 Found|Elsewhere for now; POST may become GET
303 See Other|Get the result elsewhere, often after a form
304 Not Modified|The cached copy is still good
307 Temporary Redirect|Elsewhere for now, same method
308 Permanent Redirect|New address, same method
400 Bad Request|The server can’t make sense of the request
401 Unauthorized|Not logged in, or the credentials are wrong
402 Payment Required|Reserved, used by some APIs for billing
403 Forbidden|Logged in or not, this isn’t allowed
404 Not Found|Nothing here, or the server won’t say
405 Method Not Allowed|Wrong method here; Allow lists the right ones
406 Not Acceptable|No version fits the Accept headers
407 Proxy Authentication Required|Log in to the proxy first
408 Request Timeout|The client took too long to send
409 Conflict|Clashes with the current state, such as a newer edit
410 Gone|Removed for good
411 Length Required|Content-Length is missing
412 Precondition Failed|An If-Match or similar condition is false
413 Content Too Large|The body is over the limit
414 URI Too Long|The address is too long
415 Unsupported Media Type|Wrong Content-Type
416 Range Not Satisfiable|The file has no such part
417 Expectation Failed|The Expect header can’t be met
418 I’m a teapot|An April Fools’ joke
421 Misdirected Request|This server doesn’t answer for that host
422 Unprocessable Content|Well formed, but the values are invalid
423 Locked|Someone has locked it (WebDAV)
424 Failed Dependency|An earlier step failed (WebDAV)
425 Too Early|Might be a replay of early TLS data
426 Upgrade Required|Use another protocol; Upgrade says which
428 Precondition Required|Send If-Match, so no edit is lost
429 Too Many Requests|Rate limit reached; see Retry-After
431 Request Header Fields Too Large|Headers, often cookies, are too big
451 Unavailable For Legal Reasons|Blocked because of a legal demand
500 Internal Server Error|The server’s code failed
501 Not Implemented|The server doesn’t know this method
502 Bad Gateway|The server behind the proxy gave no valid answer
503 Service Unavailable|Overloaded or in maintenance; see Retry-After
504 Gateway Timeout|The server behind the proxy took too long
505 HTTP Version Not Supported|Use another HTTP version
506 Variant Also Negotiates|The server is set up wrong
507 Insufficient Storage|No room to save it (WebDAV)
508 Loop Detected|The request goes in circles (WebDAV)
511 Network Authentication Required|Sign in to the network, such as hotel Wi-Fi`
const KINDS = ['Information', 'Success', 'Redirect', 'Client error', 'Server error']

const rows = () =>
  CODES.split('\n').map((line) => {
    const [title, subtitle] = line.split('|')
    return {
      title,
      subtitle,
      section: KINDS[title[0] - 1],
      copy: title,
      actions: [{ title: 'Read More on MDN', icon: 'external', run: (ctx) => ctx.go(`https://developer.mozilla.org/docs/Web/HTTP/Reference/Status/${title.slice(0, 3)}`) }],
    }
  })

export default {
  id: 'http-status',
  title: 'HTTP Status Codes',
  about: 'Look up what an HTTP status code means, by number or by words.',
  icon: 'globe',
  tags: ['Developer'],
  items: [
    {
      title: 'HTTP Status Codes',
      keywords: ['error', 'response', '404', '500', 'redirect'],
      run: () => ({ title: 'HTTP Status Codes', placeholder: 'Number or words', empty: 'No standard code for that', list: rows() }),
    },
  ],
  sources: [{ title: 'HTTP Status', match: /^(http|status|http status|status code) [1-5]\d\d$/i, top: true, search: (query) => rows().filter((r) => r.title.startsWith(query.slice(-3))).map((r) => ({ ...r, icon: 'globe' })) }],
}

export const demo = 'http 404'
export const tests = [
  { item: 0, type: 'client error', preview: true, min: 6, first: '400 Bad Request', shows: '404 Not Found' },
  { query: 'http 404', rows: 1, first: '404 Not Found', then: { pick: 0, copies: '404 Not Found' } },
  { query: 'http 499', rows: 0 },
  { query: '404', rows: 0 },
  { item: 0, rows: 60, shows: 'Client error' },
  { item: 0, type: 'rate limit', rows: 1, first: '429 Too Many Requests', then: { action: 'Read More', opens: 'https://developer.mozilla.org/docs/Web/HTTP/Reference/Status/429' } },
  { item: 0, type: '999', rows: 0, shows: 'No standard code' },
]
