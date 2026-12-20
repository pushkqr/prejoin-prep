# Docker

Docker packages an app with everything it needs (runtime, libraries, config defaults) into an **image**, and runs it as a **container**: an isolated process that behaves the same on my laptop, in CI and on AWS. At work, Lambdas, ECS services and CI jobs are all built from images like this.

The goal of this section was to write my own Dockerfile for Stonk Royale (Spring Boot backend + React/Vite frontend) from blank, make it small and safe, compare it with the AI-written one, and debug broken containers.

## Takeaways

- **Container vs VM:** a VM runs on a hypervisor with virtual hardware and boots its own **kernel** and full OS. A container is just a process on the host, isolated by **namespaces** (what it can see) and limited by **cgroups** (CPU and memory). It **shares the host's kernel**, so it starts in milliseconds and has almost no overhead. (On Windows, Docker Desktop runs a small Linux VM in WSL2 to provide that kernel.)
- **Image, layer, container, registry:** each Dockerfile instruction makes a read-only **layer**. An **image** is that stack of layers. A **container** is a running image plus a thin writable layer, which is deleted along with the container. A **registry** (Docker Hub, AWS **ECR**) stores images.
- **`RUN`** happens at build time. **`ENTRYPOINT` / `CMD`** happen when the container starts.
- **Multi-stage builds:** only the final stage ships. The build stages (Node, Maven) are thrown away, so their base images don't affect the final size. `COPY --from=<stage>` brings just the build output across.
  - v1 single-stage (Node + JDK + Maven + sources): **626 MB** content / 2.23 GB on disk.
  - v2 multi-stage (JRE + JAR only): **160 MB** / 484 MB. The JRE alone is ~200 MB, so it can't get under 100 MB with Java.
- **Layer order:** changing a layer reruns it and every layer after it. Put things that rarely change first (base image, dependency manifests, `npm ci`), and things that change on every build (source code, the JAR) last.
- **`.dockerignore`** filters the **build context**, the files sent to Docker before any layer runs. It keeps builds fast and caches stable, keeps my Windows `node_modules` from overwriting the Linux ones `npm ci` installed, and keeps `.env` / `serviceAccount.json` out of images.
- **Ports:** `EXPOSE` only documents. `-p HOST:CONTAINER` actually publishes. The app must listen on the container port.
- **`ENV` vs `-e`:** `ENV` in the Dockerfile is a default baked into the image. `docker run -e` overrides it for that container. Deployment-specific values (allowed origins, passwords) belong in the deployment config, never in the image.
- **Tags:** `maven:3` floats to whatever the latest 3.x is. `3.9` is narrower. Pin tags so the same Dockerfile builds the same thing tomorrow.
- **Non-root + least privilege:** run as `appuser`. The JAR stays root-owned (read-only for the app), and only `/app/data` is writable. If the app is exploited, the damage is limited to that folder.
- **`docker history <image>`** shows each layer's size. Read all of it, not just the top.

## Explain-back

- **Why containers are lighter than VMs:** no own kernel and no emulated hardware. A container is an isolated process sharing the host's kernel, so it carries only the app and its userland (e.g. Alpine).
- **Why layer order and `.dockerignore` matter:** order decides how much the cache can reuse. Copying the source before `npm ci` would reinstall every dependency on every code change. `.dockerignore` decides what's even visible to `COPY`: today `static/` wasn't ignored, so a stale local build could leak into the image (hence the `rm -rf`).
- **What changes to run this on EC2:** push the image to **ECR** and pull it on the instance (give the instance an **IAM role** for that, no access keys). Install Docker on the AMI. Open the port in the **security group** as well as `-p`. Keep `ADMIN_PASSWORD` in **SSM Parameter Store / Secrets Manager** and pass it with `-e`. Mount a **volume** at `/app/data`, or the stats are lost on every redeploy.

## Issues encountered

### `curl | bash` installed nothing
- **Symptom:** the Node install line in v1 failed.
- **Cause:** I piped the NodeSource *website* (HTML) into `bash` instead of the setup script.
- **Fix:** used the `setup_26.x` script URL. (Then v2 used a `node:26-alpine` stage, which avoids it entirely.)

### `./mvnw: not found`
- **Symptom:** the file clearly existed, but running it said "not found".
- **Cause:** Windows **CRLF** line endings. The first line became `#!/bin/sh\r`, and there's no interpreter called `sh\r`. It's also stored in git without the exec bit (`100644`).
- **Fix:** used the Maven image's own `mvn` instead of the wrapper. (A `.gitattributes` with `eol=lf` is the proper fix.)

### Stats not saved after adding the non-root user
- **Symptom:** errors in `docker logs` when the app flushed stats.
- **Cause:** the app writes `data/stats.json` relative to `WORKDIR /app`, but `/app` was created by root, so `appuser` couldn't create `data/`. v1 and the AI version ran as root, so they never hit it.
- **Fix:** `mkdir data && chown appuser:appgroup /app/data` before `USER appuser`.

### Container up, browser got "empty response" (drill)
- **Symptom:** `docker ps` showed `0.0.0.0:8080->8080/tcp` and looked healthy, but the browser got no data.
- **Cause:** `ENV PORT=9090`. The logs said Tomcat started on **9090**, so nothing listened on container port 8080. `docker ps` shows the mapping I asked for, not what the app opened.
- **Fix:** any of `-p 8080:9090`, `-e PORT=8080`, or fixing `ENV PORT=8080` in the file (the real fix).

### Build-time vs runtime config
- **Note:** `VITE_*` variables are baked into the frontend at **build** time (they end up in the JS bundle, so never put secrets in them). Backend variables (`PORT`, `ALLOWED_ORIGINS`, `ADMIN_PASSWORD`, `STATS_FILE`) are read at **runtime**.
