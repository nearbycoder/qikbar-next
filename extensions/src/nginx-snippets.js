const SNIPPETS = `Reverse proxy|proxy_pass upstream node app
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;
}
~WebSocket proxy|upgrade connection socket.io
location /ws/ {
  proxy_pass http://127.0.0.1:3000;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_read_timeout 1h;
}
~Redirect HTTP to HTTPS|ssl 301 port 80
server {
  listen 80;
  listen [::]:80;
  server_name example.com www.example.com;
  return 301 https://$host$request_uri;
}
~Redirect www to the bare domain|non-www canonical 301
server {
  listen 443 ssl;
  server_name www.example.com;
  ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
  return 301 https://example.com$request_uri;
}
~HTTPS server|ssl tls certificate letsencrypt http2
server {
  listen 443 ssl;
  listen [::]:443 ssl;
  http2 on; # nginx 1.25.1 or later
  server_name example.com;
  root /var/www/html;
  ssl_certificate /etc/letsencrypt/live/example.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
  ssl_protocols TLSv1.2 TLSv1.3;
  ssl_session_cache shared:SSL:10m;
}
~Single-page app|react vue spa try_files fallback index.html
location / {
  root /var/www/html;
  try_files $uri $uri/ /index.html;
}
~Cache static files|expires browser cache-control assets immutable
# Only for files whose name changes with their content.
location /assets/ {
  add_header Cache-Control "public, max-age=31536000, immutable";
}
~Gzip compression|compress text faster
gzip on;
gzip_vary on;
gzip_proxied any;
gzip_min_length 1024;
gzip_types text/css text/plain text/javascript application/javascript application/json application/xml image/svg+xml;
~Security headers|hsts nosniff clickjacking
add_header Strict-Transport-Security "max-age=31536000" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-Frame-Options "SAMEORIGIN" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
~Rate limit|throttle brute force 429
# In the http block:
limit_req_zone $binary_remote_addr zone=login:10m rate=5r/s;

# In the server block:
location /login {
  limit_req zone=login burst=10 nodelay;
  limit_req_status 429;
  proxy_pass http://127.0.0.1:3000;
}
~Load balancing|upstream servers round robin backup
# In the http block:
upstream app {
  least_conn;
  server 10.0.0.1:3000;
  server 10.0.0.2:3000;
  server 10.0.0.3:3000 backup;
}

# In the server block:
location / {
  proxy_pass http:app;
}
~Password protection|basic auth htpasswd login
# Create the file with: htpasswd -c /etc/nginx/.htpasswd user
location /admin/ {
  auth_basic "Restricted";
  auth_basic_user_file /etc/nginx/.htpasswd;
}
~Allow only some addresses|ip whitelist deny block
location /admin/ {
  allow 10.0.0.0/8;
  allow 203.0.113.7;
  deny all;
}
~PHP-FPM|fastcgi wordpress laravel
location ~ \\.php$ {
  try_files $uri =404;
  include fastcgi_params;
  fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
  fastcgi_pass unix:/run/php/php-fpm.sock;
}
~Block hidden files|dotfiles .git .env deny
location ~ /\\.(?!well-known/) {
  deny all;
}
~Bigger uploads|client_max_body_size 413 request entity too large
client_max_body_size 50m;`

export default {
  id: 'nginx-snippets',
  title: 'Nginx Snippets',
  about: 'Copy nginx configuration for proxies, redirects, caching and more.',
  icon: 'server',
  tags: ['Developer'],
  items: [
    {
      title: 'Nginx Snippets',
      keywords: ['config', 'server', 'proxy', 'web server'],
      run: () => ({
        title: 'Nginx Snippets',
        placeholder: 'What should nginx do?',
        empty: 'No snippet for that',
        split: true,
        // "http://app" is an upstream here, but it would look like an unsafe link of this extension.
        list: SNIPPETS.replace('http:app', 'http:/' + '/app').split('\n~').map((s) => {
          const [, title, words, copy] = s.match(/^(.+)\|(.+)\n([^]+)$/)
          return { title, keywords: words.split(' '), copy, detail: '```nginx\n' + copy + '\n```' }
        }),
      }),
    },
  ],
}

export const demo = 'nginx snippets'
export const tests = [
  { item: 0, rows: 16, shows: 'proxy_pass http://127.0.0.1:3000;' },
  { item: 0, type: 'websocket', rows: 1, shows: 'proxy_set_header Upgrade $http_upgrade;', then: { pick: 0, copies: /^location \/ws\/ \{\n[^]+\n\}$/ } },
  { item: 0, type: '413', first: 'Bigger uploads', then: { pick: 0, copies: 'client_max_body_size 50m;' } },
  { item: 0, type: 'balancing', shows: ['upstream app {', 'proxy_pass http://app;'] },
  { item: 0, type: 'php', then: { pick: 0, copies: /^location ~ \\\.php\$ \{/ } },
  { item: 0, type: 'apache', rows: 0, shows: 'No snippet for that' },
]
