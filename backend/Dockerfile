# syntax=docker/dockerfile:1
FROM golang:1.25-alpine AS build
WORKDIR /src
RUN --mount=type=bind,target=/src \
    --mount=type=secret,id=host_ca,target=/run/host-ca.pem \
    --mount=type=tmpfs,target=/go/pkg \
    --mount=type=tmpfs,target=/root/.cache/go-build \
    if [ -f /run/host-ca.pem ]; then export SSL_CERT_FILE=/run/host-ca.pem; fi; \
    CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /vafa .
FROM alpine:3.23
USER 65534:65534
COPY --from=build /vafa /usr/local/bin/vafa
EXPOSE 8090
ENTRYPOINT ["vafa"]
