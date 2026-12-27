Feature: Production Operations
  As an operations engineer
  I want the production server to fail fast on bad configuration and to stop cleanly
  So that a misconfigured or stopping server never serves partial traffic

  Background:
    Given the API is running

  # Exemption(e2e): the public HTTP boundary does not reach production configuration checks, which run before the server starts; alternative-proof: ose-www:test:integration / Booting production without a secret key base fails with a named error
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Booting production without a secret key base fails with a named error
    Given the production configuration is read with SECRET_KEY_BASE unset
    Then the configuration fails with an error naming "SECRET_KEY_BASE"

  # Exemption(e2e): the public HTTP boundary does not reach production configuration checks, which run before the server starts; alternative-proof: ose-www:test:integration / Booting production with an invalid port fails with a named error
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Booting production with an invalid port fails with a named error
    Given the production configuration is read with OSE_WEB_PORT set to "not-a-port"
    Then the configuration fails with an error naming "OSE_WEB_PORT"

  # Exemption(e2e): the public HTTP boundary does not reach production configuration checks, which run before the server starts; alternative-proof: ose-www:test:unit / Booting production with a site URL that has a path fails with a named error
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Booting production with a site URL that has a path fails with a named error
    Given the production configuration is read with OSE_WEB_SITE_URL set to "https://www.oseplatform.com/updates"
    Then the configuration fails with an error naming "OSE_WEB_SITE_URL"

  # Exemption(e2e): the e2e homes serve only the development build, so no public request reaches a build that omits the GraphQL endpoint; alternative-proof: ose-www:test:integration / The GraphQL endpoint is compiled in only where the build enables it
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: The GraphQL endpoint is compiled in only where the build enables it
    Given the test build enables the GraphQL endpoint
    When a visitor posts a GraphQL query to "/api/graphql"
    Then the path response status is not 404

  # Exemption(e2e): the public HTTP boundary has no route that reports the shutdown drain window, which is a process setting; alternative-proof: ose-www:test:unit / Shutdown gives in-flight requests a bounded drain window
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Shutdown gives in-flight requests a bounded drain window
    Given the server configuration is read
    Then the shutdown drain window is a bounded positive number of milliseconds
