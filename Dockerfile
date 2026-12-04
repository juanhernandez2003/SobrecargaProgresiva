# Una sola imagen: el front compilado se sirve desde Spring Boot (mismo origen, sin CORS).

# 1) Front: React + TypeScript
FROM node:22-slim AS front
WORKDIR /front
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2) Back: Spring Boot, con el front dentro de /static
FROM maven:3.9-eclipse-temurin-21 AS back
WORKDIR /back
COPY backend/pom.xml ./
RUN mvn -q -B dependency:go-offline
COPY backend/src ./src
COPY --from=front /front/dist ./src/main/resources/static
RUN mvn -q -B package -DskipTests

# 3) Imagen final, solo con el JRE
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=back /back/target/sobrecarga.jar app.jar
# Los planes gratuitos dan ~512 MB de RAM
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
