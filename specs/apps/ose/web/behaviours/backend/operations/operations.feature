Feature: Production Operations
  As an operations engineer
  I want the production server to fail fast on bad configuration and to stop cleanly
  So that a misconfigured or stopping server never serves partial traffic

  Background:
    Given the API is running

  # Exemption(e2e): the e2e homes boot a server that already passed production configuration and cannot boot a production build with a missing secret; alternative-proof: ose-web:test:integration reads config/runtime.exs with the variable unset
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Booting production without a secret key base fails with a named error
    Given the production configuration is read with SECRET_KEY_BASE unset
    Then the configuration fails with an error naming "SECRET_KEY_BASE"

  # Exemption(e2e): the e2e homes boot a server that already passed production configuration; alternative-proof: ose-web:test:integration reads config/runtime.exs with an invalid port
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Booting production with an invalid port fails with a named error
    Given the production configuration is read with OSE_WEB_PORT set to "not-a-port"
    Then the configuration fails with an error naming "OSE_WEB_PORT"

  # Exemption(e2e): the e2e homes boot a server that already passed production configuration; alternative-proof: ose-web:test:unit validates the site URL rules
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Booting production with a site URL that has a path fails with a named error
    Given the production configuration is read with OSE_WEB_SITE_URL set to "https://www.oseplatform.com/updates"
    Then the configuration fails with an error naming "OSE_WEB_SITE_URL"

  # Exemption(e2e): the e2e homes run the development build, which includes the GraphQL endpoint; alternative-proof: ose-web:test:integration asserts the endpoint is compiled in for the test build and the release build omits it by configuration
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: The GraphQL endpoint is compiled in only where the build enables it
    Given the test build enables the GraphQL endpoint
    When a visitor posts a GraphQL query to "/api/graphql"
    Then the path response status is not 404

  # Exemption(e2e): a drain window cannot be observed through the public boundary without holding a request open; alternative-proof: ose-web:test:unit asserts the configured shutdown timeout
  @e2e-exempt
  # Behaviour: OSE-WEB-018
  Scenario: Shutdown gives in-flight requests a bounded drain window
    Given the server configuration is read
    Then the shutdown drain window is a bounded positive number of milliseconds
