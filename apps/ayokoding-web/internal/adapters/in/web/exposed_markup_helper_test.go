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
	scan := markupScan{stack: make([]openElement, 0, 16)}
	last := 0
	for _, loc := range tagToken.FindAllStringSubmatchIndex(body, -1) {
		scan.emit(body[last:loc[0]])
		last = loc[1]
		tag := body[loc[0]:loc[1]]
		name := strings.ToLower(body[loc[4]:loc[5]])
		if body[loc[2]:loc[3]] == "/" {
			scan.closeTag(name, tag)
		} else {
			scan.openTag(name, body[loc[6]:loc[7]], tag)
		}
	}
	scan.emit(body[last:])
	return scan.out.String()
}

// markupScan is the state of an exposedMarkup scan: the exposed markup so far, the open elements, and how deep the
// scan is inside a hidden subtree.
type markupScan struct {
	out         strings.Builder
	stack       []openElement
	hiddenDepth int
}

// emit keeps markup outside every hidden subtree.
func (m *markupScan) emit(markup string) {
	if m.hiddenDepth == 0 {
		m.out.WriteString(markup)
	}
}

// closeTag closes the innermost open element with the name, and every element opened inside it. An end tag with no
// open element is kept as it is.
func (m *markupScan) closeTag(name, tag string) {
	m.emit(tag)
	index := -1
	for i, s := range slices.Backward(m.stack) {
		if s.name == name {
			index = i
			break
		}
	}
	if index < 0 {
		return
	}
	for len(m.stack) > index {
		top := m.stack[len(m.stack)-1]
		m.stack = m.stack[:len(m.stack)-1]
		if top.hidden {
			m.hiddenDepth--
		}
	}
}

// openTag opens an element. A hidden element outside a hidden subtree starts one; void and self-closing elements
// open nothing.
func (m *markupScan) openTag(name, attrs, tag string) {
	hidden := hiddenName.MatchString(quotedValue.ReplaceAllString(attrs, "")) || ariaHiddenTrue.MatchString(attrs)
	selfClosing := strings.HasSuffix(strings.TrimSpace(attrs), "/")
	if !hidden {
		m.emit(tag)
	}
	if voidElements()[name] || selfClosing {
		return
	}
	if hidden && m.hiddenDepth == 0 {
		m.hiddenDepth++
		m.stack = append(m.stack, openElement{name: name, hidden: true})
		return
	}
	m.stack = append(m.stack, openElement{name: name})
}
