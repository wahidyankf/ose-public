import path from "node:path";
import { loadFeature, describeFeature } from "@amiceli/vitest-cucumber";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { expect, vi } from "vitest";

import { CodeBlock } from "#ui/primitives/code-block";
import codeBlockStories, {
  Copied as CodeBlockCopiedStory,
  Default as CodeBlockDefaultStory,
} from "#ui/primitives/code-block/code-block.stories";

const HIGHLIGHTED_PRINT_SAMPLE = "print('hi')";
const HIGHLIGHTED_DISPLAY_TEXT = "highlighted";
const SHORT_CODE_SAMPLE = "x";

const feature = await loadFeature(
  path.resolve(import.meta.dirname, "../../../../../../specs/libs/ts-web-ui/behaviours/code-block/code-block.feature"),
);

/**
 * Installs a mock `navigator.clipboard.writeText` (jsdom lacks it). Returns the spy.
 * @returns {ReturnType<typeof vi.fn>} The resolving writeText mock installed on navigator.clipboard.
 */
function stubClipboard(): ReturnType<typeof vi.fn> {
  const writeText = vi.fn(async () => {
    /* The mock completes the write without accessing the host clipboard. */
  });
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  return writeText;
}

function getWrapper(container: Readonly<Pick<Element, "querySelector">>): HTMLElement {
  const wrapper = container.querySelector('[data-slot="code-block"]');
  if (!(wrapper instanceof HTMLElement)) {
    throw new TypeError("code-block wrapper not found");
  }
  return wrapper;
}

// The @visual scenario is exercised by the Playwright Storybook baselines, not by this unit-level
// step binder, so it is excluded here.
type FeatureContext = Parameters<Parameters<typeof describeFeature>[1]>[0];
type FeatureView = Readonly<{
  Scenario: (
    description: string,
    callback: Parameters<FeatureContext["Scenario"]>[1],
  ) => ReturnType<FeatureContext["Scenario"]>;
}>;
type ScenarioContext = Parameters<Parameters<FeatureContext["Scenario"]>[1]>[0];
type StepView = Readonly<Pick<ScenarioContext, "Given" | "When" | "Then" | "And" | "But">>;

describeFeature(feature, ({ Scenario }: FeatureView) => {
  // @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The code block renders its highlighted children and a copy button
  Scenario(
    "The code block renders its highlighted children and a copy button",
    ({ Given, When, Then, And }: StepView) => {
      let childPresent = false;
      let copyButtonPresent = false;

      Given("a CodeBlock rendered with code text and a highlighted <pre> child", () => {
        cleanup();
        stubClipboard();
        const { container } = render(
          <CodeBlock code="print('hi')">
            <pre data-testid="highlighted">{HIGHLIGHTED_PRINT_SAMPLE}</pre>
          </CodeBlock>,
        );
        expect(screen.getByTestId("highlighted")).toBeDefined();
        expect(getWrapper(container).querySelector('[data-slot="code-block-copy"]')).not.toBeNull();
      });

      When("the component mounts", () => {
        cleanup();
        stubClipboard();
        const { container } = render(
          <CodeBlock code="print('hi')">
            <pre data-testid="highlighted">{HIGHLIGHTED_PRINT_SAMPLE}</pre>
          </CodeBlock>,
        );
        childPresent = screen.queryByTestId("highlighted") !== null;
        copyButtonPresent = getWrapper(container).querySelector('[data-slot="code-block-copy"]') !== null;
      });

      Then("the highlighted child is present", () => {
        expect(childPresent).toBe(true);
      });

      And("a copy button is present within the code-block wrapper", () => {
        expect(copyButtonPresent).toBe(true);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: Copying from the code block yields the verbatim multi-line source
  Scenario("Copying from the code block yields the verbatim multi-line source", ({ Given, When, Then }: StepView) => {
    let writeText: ReturnType<typeof vi.fn>;
    const code = [
      "local ok = pcall(fn)   -- => runs inner fn",
      "error({ code = 42 })   -- => any Lua value",
      "print(err.code)        -- => err IS the table",
    ].join("\n");

    Given("a CodeBlock whose code prop is a three-line annotated snippet with trailing comments", () => {
      cleanup();
      stubClipboard();
      const { container } = render(
        <CodeBlock code={code}>
          <pre>{code}</pre>
        </CodeBlock>,
      );
      expect(getWrapper(container).textContent).toContain(code);
    });

    When("the user clicks the code block's copy button", () => {
      cleanup();
      writeText = stubClipboard();
      const { container } = render(
        <CodeBlock code={code}>
          <pre>{HIGHLIGHTED_DISPLAY_TEXT}</pre>
        </CodeBlock>,
      );
      const button = getWrapper(container).querySelector('[data-slot="code-block-copy"]');
      expect(button).toBeInstanceOf(HTMLElement);
      if (button instanceof HTMLElement) {
        fireEvent.click(button);
      }
    });

    Then("the clipboard receives the snippet byte-for-byte including every annotation and newline", () => {
      // Compared against the in-process value handed to writeText (pre-clipboard), per
      // tech-docs.md's Windows \r\n caveat.
      expect(writeText).toHaveBeenCalledWith(code);
    });
  });

  // @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The copy button sits at the block corner, outside the scrolling code
  Scenario(
    "The copy button sits at the block corner, outside the scrolling code",
    ({ Given, When, Then }: StepView) => {
      let buttonParentIsWrapper = false;
      let buttonInsidePre = true;

      Given("a CodeBlock rendered with a highlighted <pre> child", () => {
        cleanup();
        stubClipboard();
        const { container } = render(
          <CodeBlock code="x">
            <pre data-testid="pre">{SHORT_CODE_SAMPLE}</pre>
          </CodeBlock>,
        );
        expect(getWrapper(container).contains(screen.getByTestId("pre"))).toBe(true);
      });

      When("the copy button's position in the DOM is inspected", () => {
        cleanup();
        stubClipboard();
        const { container } = render(
          <CodeBlock code="x">
            <pre data-testid="pre">{SHORT_CODE_SAMPLE}</pre>
          </CodeBlock>,
        );
        const wrapper = getWrapper(container);
        const button = wrapper.querySelector('[data-slot="code-block-copy"]');
        const pre = screen.getByTestId("pre");
        buttonParentIsWrapper = button?.parentElement === wrapper;
        buttonInsidePre = pre.contains(button);
      });

      Then("the copy button is a child of the wrapper, not a descendant of the scrolling <pre>", () => {
        // Structural guarantee behind the PRD's rejection of "Option C" (a control inside the
        // overflow-x:auto <pre> would clip/scroll away): the button is a direct child of the
        // positioning wrapper and never lives inside the scrolling <pre>.
        expect(buttonParentIsWrapper).toBe(true);
        expect(buttonInsidePre).toBe(false);
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The copy button is discoverable at rest and reveals fully on hover or focus
  Scenario(
    "The copy button is discoverable at rest and reveals fully on hover or focus",
    ({ Given, When, Then, And }: StepView) => {
      let className = "";

      Given("a CodeBlock is rendered", () => {
        cleanup();
        stubClipboard();
        const { container } = render(
          <CodeBlock code="x">
            <pre>{SHORT_CODE_SAMPLE}</pre>
          </CodeBlock>,
        );
        expect(getWrapper(container).querySelector('[data-slot="code-block-copy"]')).not.toBeNull();
      });

      When("the copy button's resting presentation is inspected", () => {
        cleanup();
        stubClipboard();
        const { container } = render(
          <CodeBlock code="x">
            <pre>{SHORT_CODE_SAMPLE}</pre>
          </CodeBlock>,
        );
        const button = getWrapper(container).querySelector('[data-slot="code-block-copy"]');
        expect(button).toBeInstanceOf(HTMLElement);
        if (button instanceof HTMLElement) {
          ({ className } = button);
        }
      });

      Then("the copy button is partially visible at rest rather than fully hidden", () => {
        // The jsdom environment performs no layout, so the resting affordance is asserted through the utility class:
        // `opacity-60` (subtle, discoverable) rather than the old fully-hidden `opacity-0`.
        expect(className).toContain("opacity-60");
        expect(className).not.toContain("opacity-0 ");
      });

      And("it becomes fully visible on hover, focus, and touch", () => {
        expect(className).toContain("group-hover:opacity-100");
        expect(className).toContain("group-focus-within:opacity-100");
        expect(className).toContain("focus-visible:opacity-100");
        expect(className).toContain("[@media(hover:none)]:opacity-100");
      });
    },
  );

  // @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: Jumping to a code block leaves it clear of a sticky header
  Scenario("Jumping to a code block leaves it clear of a sticky header", ({ Given, When, Then }: StepView) => {
    let className = "";

    Given("a CodeBlock is rendered", () => {
      cleanup();
      stubClipboard();
      const { container } = render(
        <CodeBlock code="x">
          <pre>{SHORT_CODE_SAMPLE}</pre>
        </CodeBlock>,
      );
      expect(getWrapper(container).dataset.slot ?? null).toBe("code-block");
    });

    When("the wrapper is inspected", () => {
      cleanup();
      stubClipboard();
      const { container } = render(
        <CodeBlock code="x">
          <pre>{SHORT_CODE_SAMPLE}</pre>
        </CodeBlock>,
      );
      ({ className } = getWrapper(container));
    });

    Then("the block lands clear of a sticky header when it is jumped to", () => {
      // Unit proof: jsdom performs no layout, so the landing offset is asserted through the
      // `scroll-mt-16` (4rem) utility that reserves the sticky-header clearance. The end-to-end
      // scenario measures where the block really lands.
      expect(className).toContain("scroll-mt-16");
    });
  });

  // The Playwright Storybook suite performs the pixel comparison. This Unit scenario confirms
  // that the resting and copied stories captured by that suite still exist.
  // @scenario specs/libs/ts-web-ui/behaviours/code-block/code-block.feature: The code block renders correctly in light and dark themes
  Scenario("The code block renders correctly in light and dark themes", ({ Given, When, Then }: StepView) => {
    Given("the CodeBlock stories are loaded in Storybook", () => {
      expect(codeBlockStories.title).toBe("Primitives/CodeBlock");
    });

    When("the resting and copied stories are captured in light and dark themes", () => {
      // Capture happens in Playwright against the light default and the `&globals=theme:dark`
      // global; here we assert the two captured stories are defined.
      expect(CodeBlockDefaultStory).toBeDefined();
      expect(CodeBlockCopiedStory).toBeDefined();
    });

    Then("each screenshot matches its committed visual baseline", () => {
      // The committed PNG baselines live beside `components.visual.ts`; the byte comparison is a
      // Playwright concern, not a jsdom one.
      expect(codeBlockStories.component).toBe(CodeBlock);
    });
  });
});
