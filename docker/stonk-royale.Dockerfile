FROM node:26-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM maven:3.9-eclipse-temurin-26-alpine AS backend
WORKDIR /app/backend
COPY backend/ ./
RUN rm -rf src/main/resources/static
COPY --from=frontend /app/frontend/dist ./src/main/resources/static/
RUN --mount=type=cache,target=/root/.m2 mvn -DskipTests package

FROM eclipse-temurin:26-jre-alpine
WORKDIR /app
RUN addgroup -S appgroup && adduser -S appuser -G appgroup && mkdir data && chown appuser:appgroup /app/data
COPY --from=backend  /app/backend/target/*.jar app.jar

USER appuser
EXPOSE 8080
ENV PORT=8080
ENTRYPOINT [ "java", "-jar", "app.jar" ]
