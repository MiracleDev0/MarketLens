# Build:  docker build -t marketlens-api ./backend
# Run:    docker run -p 8080:8080 --env-file api.env marketlens-api

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY MarketLens.Api/MarketLens.Api.csproj MarketLens.Api/
RUN dotnet restore MarketLens.Api/MarketLens.Api.csproj
COPY MarketLens.Api/ MarketLens.Api/
RUN dotnet publish MarketLens.Api/MarketLens.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "MarketLens.Api.dll"]
