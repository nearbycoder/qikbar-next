const COMMANDS = String.raw`Run an image and open a port|start|docker run --rm -p <port>:<container port> <image>
Run in the background, also after a reboot|detached daemon|docker run -d --restart unless-stopped --name <name> <image>
Try an image in a shell|interactive|docker run --rm -it <image> sh
Run with this folder inside|mount bind volume|docker run --rm -it -v "$PWD":/app -w /app <image> sh
Open a shell in a running container|bash enter|docker exec -it <container> sh
Open a shell as root|user|docker exec -u 0 -it <container> sh
Follow the logs|tail output|docker logs -f --tail 100 <container>
Running containers|list|docker ps
All containers, stopped ones too|list exited|docker ps -a
Stop a container||docker stop <container>
Stop all containers||docker stop $(docker ps -q)
Delete a container, even if it runs|remove force|docker rm -f <container>
CPU and memory of containers|usage top|docker stats --no-stream
Why did it stop|exit code crash|docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}} {{.State.Error}}' <container>
Address of a container|ip network|docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}} {{end}}' <container>
Copy a file out of a container|download|docker cp <container>:<path> .
Copy a file into a container|upload|docker cp <file> <container>:<path>
Build an image here|dockerfile|docker build -t <name> .
Build without the cache|fresh rebuild|docker build --no-cache --pull -t <name> .
Build for ARM and x86|multi platform m1|docker buildx build --platform linux/amd64,linux/arm64 -t <name> --push .
Build one stage|multi-stage|docker build --target <stage> -t <name> .
Images and their size|list|docker images
What makes an image big|layers size|docker history <image>
Delete an image|remove|docker rmi <image>
Name an image for a registry|rename|docker tag <image> <registry>/<name>:<tag>
Upload an image|publish|docker push <registry>/<name>:<tag>
Save an image to a file|export offline|docker save <image> | gzip > image.tar.gz
Load an image from a file|import|docker load -i image.tar.gz
Disk space docker uses|size|docker system df
Delete stopped containers and unused images|clean free space|docker system prune -a
Delete the build cache|clean free space|docker builder prune
List volumes|data|docker volume ls
Delete unused volumes and their data|clean|docker volume prune -a
Back up a volume|export save|docker run --rm -v <volume>:/data -v "$PWD":/out alpine tar -czf /out/backup.tar.gz -C /data .
Create a network|connect|docker network create <name>
Start everything in compose.yaml|run|docker compose up -d
Start and build again|rebuild|docker compose up -d --build
Stop and remove a project||docker compose down
Stop a project and delete its data|volumes reset|docker compose down -v
Restart one service||docker compose restart <service>
Logs of one service|tail|docker compose logs -f <service>
Shell in a service|bash|docker compose exec <service> sh
Get newer images and use them|update upgrade|docker compose pull && docker compose up -d
Check a compose file|validate|docker compose config`

const quote = (v) => (/^[\w@%+=:,./~^-]+$/.test(v) ? v : `'${v.replaceAll("'", `'\\''`)}'`)

/** A command with <names> asks for them first. What is left empty stays as it is. */
const row = (line) => {
  const [, title, words, subtitle] = line.match(/^(.+?)\|(.*?)\|(.+)$/)
  const names = [...new Set(subtitle.match(/(?<=<)[a-z ]+(?=>)/g))]
  return {
    title,
    subtitle,
    keywords: [words],
    copy: subtitle,
    ...(names[0] && {
      args: names.map((name) => ({ name, placeholder: name, optional: true })),
      run: ({ args }) => ({ copy: subtitle.replace(/<([a-z ]+)>/g, (all, name) => (args[name] ? quote(args[name]) : all)) }),
    }),
  }
}

export default {
  id: 'docker-cheatsheet',
  title: 'Docker Cheat Sheet',
  about: 'Find the docker or compose command for a task, fill it in and copy it.',
  icon: 'package',
  tags: ['Developer'],
  items: [{ title: 'Find Docker Command', keywords: ['container', 'image', 'compose', 'cheat sheet', 'prune', 'logs', 'exec'], run: () => ({ title: 'Docker Cheat Sheet', placeholder: 'What do you want to do?', empty: 'No command for that. Try logs, prune or volume.', list: COMMANDS.split('\n').map(row) }) }],
}

export const demo = 'docker command'
export const tests = [
  { item: 0, type: 'shell running', rows: 1, then: { pick: 0, args: { container: 'web' }, copies: 'docker exec -it web sh' } },
  { item: 0, then: [{ type: 'exit code' }, { pick: 0, args: { container: 'web' }, copies: "docker inspect -f '{{.State.ExitCode}} {{.State.OOMKilled}} {{.State.Error}}' web" }] },
  { item: 0, then: { pick: 'Run an image', args: { port: '8080', 'container port': '80', image: 'nginx' }, copies: 'docker run --rm -p 8080:80 nginx' } },
  { item: 0, then: { pick: 'Disk space', copies: 'docker system df' } },
  { item: 0, type: 'photoshop', rows: 0, shows: 'No command for that' },
]
