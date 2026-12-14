# JDK17 轻量jre镜像，和你的项目匹配
FROM eclipse-temurin:17-jre-alpine

WORKDIR /app
# 复制target下打包好的jar到容器内，就是那个Demo-0.0.1-SNAPSHOT.jar
COPY target/*.jar app.jar

EXPOSE 8080
# 启动springboot项目
ENTRYPOINT ["java","-jar","app.jar"]
