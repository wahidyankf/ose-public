package web_test

import (
	"regexp"
	"slices"
	"strings"
)

// tagToken matches one start or end tag: the optional slash, the element name, and the attribute text. Quoted attribute
// values may hold a ">" only inside quotes, so they are matched as whole values.
var tagToken = regexp.MustCompile(`<(/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>`)

// commentToken matches an HTML comment, which is never exposed.
var commentToken = regexp.MustCompile(`(?s)<!--.*?-->`)

// quotedValue matches one quoted attribute value, so attribute names can be read without their values.
var quotedValue = regexp.MustCompile(`"[^"]*"|'[^']*'`)

// hiddenName matches the boolean hidden attribute among the attribute names.
var hiddenName = regexp.MustCompile(`(?:^|\s)hidden(?:\s|=|$)`)

// ariaHiddenTrue matches aria-hidden="true" on an element.
var ariaHiddenTrue = regexp.MustCompile(`\saria-hidden="true"`)

// voidElements never have an end tag, so they never open a subtree.
func voidElements() map[string]bool {
	return map[string]bool{
		"area": true, "base": true, "br": true, "col": true, "embed": true, "hr": true, "img": true, "input": true,
		"link": true, "meta": true, "param": true, "source": true, "track": true, "wbr": true,
	}
}

// openElement is one element whose end tag has not yet been seen. Hidden marks the element that opened a hidden subtree.
type openElement struct {
	name   string
	hidden bool
}

// exposedMarkup returns the markup an accessibility tree would expose: comments go, and each element with the hidden
// attribute or aria-hidden="true" goes with its whole subtree. The closed mobile sheet is such an element, so its
// landmarks are not counted. This is a tag scanner for the templates' markup, not an HTML parser.
func exposedMarkup(body string) string {
	body = commentToken.ReplaceAllString(body, "")
	var out strings.Builder
	stack := make([]openElement, 0, 16)
	hiddenDepth := 0
	last := 0
	for _, loc := range tagToken.FindAllStringSubmatchIndex(body, -1) {
		if hiddenDepth == 0 {
			out.WriteString(body[last:loc[0]])
		}
		last = loc[1]
		tag := body[loc[0]:loc[1]]
		closing := body[loc[2]:loc[3]] == "/"
		name := strings.ToLower(body[loc[4]:loc[5]])
		attrs := body[loc[6]:loc[7]]
		if closing {
			index := -1
			for i, s := range slices.Backward(stack) {
				if s.name == name {
					index = i
					break
				}
			}
			if index < 0 {
				if hiddenDepth == 0 {
					out.WriteString(tag)
				}
				continue
			}
			if hiddenDepth == 0 {
				out.WriteString(tag)
			}
			for len(stack) > index {
				top := stack[len(stack)-1]
				stack = stack[:len(stack)-1]
				if top.hidden {
					hiddenDepth--
				}
			}
			continue
		}
		hidden := hiddenName.MatchString(quotedValue.ReplaceAllString(attrs, "")) || ariaHiddenTrue.MatchString(attrs)
		selfClosing := strings.HasSuffix(strings.TrimSpace(attrs), "/")
		if hiddenDepth == 0 && !hidden {
			out.WriteString(tag)
		}
		if voidElements()[name] || selfClosing {
			continue
		}
		if hidden && hiddenDepth == 0 {
			hiddenDepth++
			stack = append(stack, openElement{name: name, hidden: true})
			continue
		}
		stack = append(stack, openElement{name: name})
	}
	if hiddenDepth == 0 {
		out.WriteString(body[last:])
	}
	return out.String()
}
