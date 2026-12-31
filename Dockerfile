# syntax=docker/dockerfile:1
FROM oven/bun:1.4.2-debian AS build
# Named by version: Clang 23.1.0 to 23.1.6 compile some loops wrong.
RUN apt-get update && apt-get install -y --no-install-recommends clang-19 lld-19 git curl ca-certificates && rm -rf /var/lib/apt/lists/*

# The installer checks the toolchain's SHA-256 before it unpacks anything.
ADD --checksum=sha256:aa370ee4ec5204e7c76273840e27af55ca55a72f8171f29de323aae0ad6a2a6e --chmod=755 \
  https://raw.githubusercontent.com/anomalyco/blood/9f25bea4ead14271aa2040bd16e662c4a9ab6970/tools/install/install.sh /tmp/blood.sh
RUN /tmp/blood.sh --version 0.0.28
# The image runs on other machines than the one that builds it.
ENV PATH=/root/.blood/bin:$PATH BLOOD_CPU=generic BLOOD_CC=clang-19

WORKDIR /app
COPY package.json bun.lock ./
COPY packages/qikbar/package.json packages/qikbar/
COPY examples/react/package.json examples/react/
RUN bun install --frozen-lockfile

COPY . .
RUN bun run build:ext && bun run build:lib && bun run build:site

# The server needs neither Bun nor a shell. Coolify does: its health check is `bun /site-health.mjs`, run by /bin/sh.
FROM oven/bun:1.4.2-slim
COPY --from=build /app/target/site/server /server
COPY --from=build /app/site/dist /site
ENV PORT=3000 SITE_URL=https://qikbar.com
USER bun
EXPOSE 3000
# Not the image's own, which is a script: signals have to reach the server.
ENTRYPOINT []
CMD ["/server", "/site"]
