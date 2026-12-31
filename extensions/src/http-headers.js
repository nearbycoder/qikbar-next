const HEADERS = `Request
Accept: application/json|Formats the client understands
Accept-Language: en-US, de;q=0.8|Languages the user prefers
Authorization: Bearer <token>|Proves who is asking
Cookie: session=abc123|Cookies saved earlier for this site
Host: example.com|Site that is asked, one server can have many
If-Match: "33a64df5"|Change it only if nobody else did
If-None-Match: "33a64df5"|Send it only if the ETag is different
Origin: https://example.com|Site whose script is asking (CORS)
Range: bytes=0-1023|Ask for part of a file
Referer: https://example.com/page|Page the request came from
User-Agent: Mozilla/5.0|Browser or program that is asking
X-Forwarded-For: 203.0.113.7|Address of the visitor, added by a proxy
Caching
Cache-Control: no-store|Never keep a copy, for private data
Cache-Control: no-cache|Keep a copy, but check it before each use
Cache-Control: public, max-age=31536000, immutable|Keep for a year, for files with a hash in the name
ETag: "33a64df5"|Version of this answer, for If-None-Match
Expires: Mon, 21 Oct 2030 07:28:00 GMT|Old way to say max-age
Last-Modified: Wed, 21 Oct 2026 07:28:00 GMT|When it last changed
Vary: Accept-Encoding|Request headers that change the answer
Content
Content-Type: text/html; charset=utf-8|Format of the body
Content-Length: 1024|Size of the body in bytes
Content-Encoding: br|How the body is compressed
Content-Disposition: attachment; filename="report.pdf"|Download instead of show, with this name
Accept-Ranges: bytes|Parts of the file can be asked for
Response
Location: https://example.com/new|Where to go for a redirect, or what was created
Set-Cookie: session=abc123; Path=/; Secure; HttpOnly; SameSite=Lax|Save a cookie
Retry-After: 120|Seconds to wait after a 429 or 503
Allow: GET, POST|Methods that work here, sent with a 405
WWW-Authenticate: Bearer|How to log in, sent with a 401
Link: </style.css>; rel=preload; as=style|Load something early
Server-Timing: db;dur=53|Timings to see in the browser’s developer tools
Security
Strict-Transport-Security: max-age=31536000; includeSubDomains|Use only HTTPS from now on (HSTS)
Content-Security-Policy: default-src 'self'|Where scripts, styles and images may come from
X-Content-Type-Options: nosniff|Trust the Content-Type
X-Frame-Options: DENY|No page may embed this one, not even your own
Referrer-Policy: strict-origin-when-cross-origin|How much of the address other sites get to see
Permissions-Policy: camera=(), microphone=()|Turn browser features off
Access-Control-Allow-Origin: https://app.example.com|Site whose scripts may read the answer (CORS)
Cross-Origin-Opener-Policy: same-origin|Keep other sites’ windows apart
Cross-Origin-Resource-Policy: same-origin|Who may embed this file`

export default {
  id: 'http-headers',
  title: 'HTTP Headers',
  about: 'Find an HTTP header by what it does and copy a working example.',
  icon: 'list',
  tags: ['Developer'],
  items: [
    {
      title: 'HTTP Headers',
      keywords: ['request', 'response', 'cache-control', 'content-type', 'cookie', 'security'],
      run() {
        let section
        return {
          title: 'HTTP Headers',
          placeholder: 'Name or purpose',
          empty: 'No such header',
          list: HEADERS.split('\n').flatMap((line) => {
            const [title, subtitle] = line.split('|')
            if (subtitle) return [{ title, subtitle, section, copy: title }]
            section = title
            return []
          }),
        }
      },
    },
  ],
}

export const demo = 'http headers'
export const tests = [
  { item: 0, rows: 40, first: 'Accept: application/json', shows: 'Security' },
  { item: 0, type: 'hsts', rows: 1, then: { pick: 0, copies: 'Strict-Transport-Security: max-age=31536000; includeSubDomains' } },
  { item: 0, type: 'cache-control', rows: 3 },
  { item: 0, type: 'x-powered', rows: 0, shows: 'No such header' },
]
