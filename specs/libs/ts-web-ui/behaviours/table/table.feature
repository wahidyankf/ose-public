Feature: Table

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts A table exposes header, body, rows, cells, and caption as table semantics
  @e2e-exempt
  # Behaviour: WUI-031
  Scenario: A table exposes header, body, rows, cells, and caption as table semantics
    Given a table with the caption "Invoices", the column header "Invoice", and the body row cell "INV-001"
    Then the table has the caption "Invoices"
    And the table has the column header "Invoice"
    And the table has a body row with the cell "INV-001"
