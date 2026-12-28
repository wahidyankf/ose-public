# A minimal probe image for an external check. It runs sleep, sh, busybox wget and busybox nslookup as UID 65534, under a
# restricted security context. It uses the Alpine base and the apk versions the AyoKoding runtime stage reviews, by digest
# and exact version, and it copies nothing in.
FROM docker.io/library/alpine:3.24@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf
RUN apk add --no-cache busybox=1.37.0-r35 busybox-binsh=1.37.0-r35 ssl_client=1.37.0-r35 ca-certificates=20261020-r0 libcrypto3=3.5.10-r0 libssl3=3.5.10-r0
USER 65534:65534
CMD ["sleep", "600"]
