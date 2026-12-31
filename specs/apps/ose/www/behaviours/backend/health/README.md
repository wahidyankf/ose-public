# health — platform-be Gherkin Domain

HTTP-semantic scenarios for the OSE Web (Phoenix) health domain.

## Feature Files

- **[health.feature](./health.feature)** — liveness (`GET /health` returns `ok`) and readiness
  (`GET /readyz` returns 200 once the about page and an update are loaded, 503 until then). Both readiness answers
  name the commit the image was built from in `x-ose-web-revision`, when the build baked one in.

## Related

- [Parent surface README](../../README.md)
