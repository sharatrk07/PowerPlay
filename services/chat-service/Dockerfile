FROM maven:3-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY src src
RUN mvn -B -ntp -DskipTests package

FROM eclipse-temurin:21-jre
COPY --from=build /app/target/*.jar /app.jar
# Small heap and the simplest garbage collector: this service holds very little in memory
ENTRYPOINT ["java","-Xmx96m","-XX:MaxMetaspaceSize=96m","-XX:+UseSerialGC","-Xss512k","-jar","/app.jar"]
