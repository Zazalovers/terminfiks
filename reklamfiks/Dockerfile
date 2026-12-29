# One container for everything: the .NET server also hands out the built web page.
#
#   docker build -t reklamfiks .
#   docker run --env-file .env -p 8080:8080 -v reklamfiks:/data reklamfiks

FROM node:24-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /api
COPY backend/ReklamFiks.Api/ReklamFiks.Api.csproj ./
RUN dotnet restore
COPY backend/ReklamFiks.Api ./
RUN dotnet publish --no-restore -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out ./
COPY --from=web /web/dist ./wwwroot
# Shops, payments, files and login keys live in /data. Keep it on a volume, or every update deletes them.
ENV Data__Path=/data
# Hosts put a proxy in front that speaks https. This tells the app the real address of the visitor.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
VOLUME /data
EXPOSE 8080
# New volumes belong to root. Take the folder over, then run without root rights.
ENTRYPOINT ["sh", "-c", "chown -R $APP_UID /data && exec setpriv --reuid=$APP_UID --regid=$APP_UID --clear-groups dotnet ReklamFiks.Api.dll"]
