const PORTS = `21 FTP|22 SSH and SFTP|23 Telnet|25 SMTP between mail servers|53 DNS|67 DHCP server|68 DHCP client|80 HTTP|88 Kerberos|110 POP3 mail|123 NTP time|143 IMAP mail|161 SNMP|179 BGP routing|389 LDAP|443 HTTPS|445 SMB Windows file sharing|465 SMTP over TLS, sending mail|500 IKE for IPsec VPN|514 Syslog|554 RTSP video streams|587 SMTP with STARTTLS, sending mail|631 IPP printing, CUPS|636 LDAP over TLS|853 DNS over TLS|873 rsync|990 FTP over TLS|993 IMAP over TLS|995 POP3 over TLS|1080 SOCKS proxy|1194 OpenVPN|1433 Microsoft SQL Server|1521 Oracle Database|1812 RADIUS login|1883 MQTT|2049 NFS file sharing|2181 ZooKeeper|2375 Docker API without TLS|2376 Docker API with TLS|2379 etcd|3000 Node, Rails, Next.js and Grafana|3128 Squid proxy|3306 MySQL and MariaDB|3389 RDP, Windows Remote Desktop|3478 STUN and TURN for WebRTC|4200 Angular dev server|4321 Astro dev server|5000 Flask, macOS AirPlay|5060 SIP phone calls|5173 Vite dev server|5353 mDNS, Bonjour|5432 PostgreSQL|5601 Kibana|5672 AMQP, RabbitMQ|5900 VNC screen sharing|5984 CouchDB|6006 Storybook and TensorBoard|6379 Redis and Valkey|6443 Kubernetes API|6667 IRC|7687 Neo4j Bolt|8000 Django, python http.server|8080 HTTP, second choice; Tomcat, Jenkins|8086 InfluxDB|8443 HTTPS, second choice|8883 MQTT over TLS|8888 Jupyter|9000 PHP-FPM, MinIO, SonarQube|9042 Cassandra|9090 Prometheus|9092 Kafka|9100 Raw printing, Prometheus node exporter|9200 Elasticsearch and OpenSearch|9229 Node.js debugger|11211 Memcached|11434 Ollama|15672 RabbitMQ management|19132 Minecraft Bedrock server|25565 Minecraft Java server|27017 MongoDB|32400 Plex|51820 WireGuard VPN`

const rows = () =>
  PORTS.split('|').map((line) => {
    const [, port, title] = line.match(/^(\d+) (.+)$/)
    const command = `lsof -nP -i :${port}`
    return {
      id: port,
      title,
      hint: port,
      keywords: [port],
      copy: port,
      actions: [{ title: 'Copy Command That Shows What Uses It', icon: 'terminal', run: () => ({ copy: command, toast: `Copied ${command}` }) }],
    }
  })

export default {
  id: 'port-numbers',
  title: 'Port Numbers',
  about: 'Find which service uses a network port, or the port of a service.',
  icon: 'server',
  tags: ['Developer'],
  items: [
    {
      title: 'Port Numbers',
      keywords: ['tcp', 'udp', 'network', 'service', 'localhost', 'default port'],
      run: () => ({ title: 'Port Numbers', placeholder: 'Number or service', empty: 'No well-known service in this list', list: rows() }),
    },
  ],
  sources: [{ title: 'Port', match: /^port \d{2,5}$/i, top: true, search: (query) => rows().filter((r) => r.id === query.slice(5)).map((r) => ({ ...r, icon: 'server' })) }],
}

export const demo = 'port 5432'
export const tests = [
  { query: 'port 5432', rows: 1, first: 'PostgreSQL', then: { pick: 0, copies: '5432' } },
  { query: 'port 5433', rows: 0 },
  { query: 'portland 97', rows: 0 },
  { item: 0, type: 'redis', rows: 1, shows: '6379', then: { action: 'Shows What', copies: 'lsof -nP -i :6379' } },
  { item: 0, type: 'https', first: 'HTTPS', shows: '443' },
  { item: 0, type: 'fortnite', rows: 0, shows: 'No well-known service' },
]
