# syntax=docker/dockerfile:1
FROM maven:3.9.9-eclipse-temurin-17-alpine AS build
WORKDIR /app
RUN printf '<settings><mirrors><mirror><id>google-maven-central</id><name>GCS Maven Central mirror</name><url>https://maven-central.storage-download.googleapis.com/maven2</url><mirrorOf>central</mirrorOf></mirror></mirrors></settings>' > /tmp/settings.xml
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -s /tmp/settings.xml dependency:go-offline -B
COPY src src
RUN --mount=type=cache,target=/root/.m2 mvn -s /tmp/settings.xml package -DskipTests -B

FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8084
ENTRYPOINT ["java", "-jar", "app.jar"]
