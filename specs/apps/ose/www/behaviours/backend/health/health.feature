Feature: Health Check
  As an operations engineer
  I want to monitor the health of the ose-www server
  So that I can detect service outages quickly

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-007
  Scenario: Health endpoint returns ok status
    When the health endpoint is called
    Then the response contains status "ok"

  # Behaviour: OSE-WEB-016
  Scenario: Readiness answers ready once the about page and an update are loaded
    When a visitor requests the path "/readyz"
    Then the path response status is 200
    And the path response body contains "ready"

  # Exemption(e2e): the public HTTP boundary cannot unload content, and the e2e homes boot only over a populated content directory; alternative-proof: ose-www:test:integration / Readiness answers unavailable while no content is loaded
  @e2e-exempt
  # Behaviour: OSE-WEB-016
  Scenario: Readiness answers unavailable while no content is loaded
    Given no content has been loaded
    When a visitor requests the path "/readyz"
    Then the path response status is 503
    And the path response body contains "unavailable"

  # Behaviour: OSE-WEB-025
  # Exemption(integration): the test endpoint is built without a commit, so a baked revision never reaches it; the header is proven where the revision is passed in; alternative-proof: ose-www:test:unit / Readiness names the commit the image was built from
  @integration-exempt
  # Exemption(e2e): the public HTTP boundary cannot bake a commit into the running image, and the e2e homes run an unstamped build; alternative-proof: ose-www:test:unit / Readiness names the commit the image was built from
  @e2e-exempt
  Scenario: Readiness names the commit the image was built from
    Given the image was built from the commit "0123456789abcdef0123456789abcdef01234567"
    When a visitor requests the path "/readyz"
    Then the path response status is 200
    And the path response header "x-ose-web-revision" is "0123456789abcdef0123456789abcdef01234567"

  # Behaviour: OSE-WEB-025
  # Exemption(integration): the test endpoint is built without a commit, so a baked revision never reaches it; the header is proven where the revision is passed in; alternative-proof: ose-www:test:unit / Unavailable readiness also names the commit the image was built from
  @integration-exempt
  # Exemption(e2e): the public HTTP boundary cannot bake a commit into the running image, and the e2e homes run an unstamped build; alternative-proof: ose-www:test:unit / Unavailable readiness also names the commit the image was built from
  @e2e-exempt
  Scenario: Unavailable readiness also names the commit the image was built from
    Given the image was built from the commit "0123456789abcdef0123456789abcdef01234567"
    And no content has been loaded
    When a visitor requests the path "/readyz"
    Then the path response status is 503
    And the path response header "x-ose-web-revision" is "0123456789abcdef0123456789abcdef01234567"

  # Behaviour: OSE-WEB-025
  # Exemption(e2e): the e2e homes run an unstamped build, so the no-header answer is proven over the endpoint; alternative-proof: ose-www:test:integration / Readiness sends no revision header when no commit was built into the image
  @e2e-exempt
  Scenario: Readiness sends no revision header when no commit was built into the image
    Given no commit was built into the image
    When a visitor requests the path "/readyz"
    Then the path response status is 200
    And the path response has no header "x-ose-web-revision"
