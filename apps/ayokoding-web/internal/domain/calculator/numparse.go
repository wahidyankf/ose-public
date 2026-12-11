package calculator

// JavaScript number-parsing semantics for query decoding. The old codec
// relies on parseInt and parseFloat, which parse a leading numeric prefix
// and ignore trailing garbage; a faithful port must not replace that with
// stricter or looser numeric parsing.

import (
	"math"
	"strconv"
	"strings"
	"unicode"
	"unicode/utf8"
)

// decimalBase is the base the parsed numbers are written in.
const decimalBase = 10

// tsParseFloat parses with JavaScript parseFloat semantics: leading
// whitespace, an optional sign, an optional Infinity literal, then the
// longest valid decimal prefix. Reports false when no digits precede the
// longest valid prefix.
func tsParseFloat(text string) (float64, bool) {
	start, negative := scanSign(text, skipJSWhiteSpace(text, 0))
	if strings.HasPrefix(text[start:], "Infinity") {
		if negative {
			return math.Inf(-1), true
		}
		return math.Inf(1), true
	}
	end, ok := scanMantissa(text, start)
	if !ok {
		return 0, false
	}
	end = scanExponent(text, end)
	// The scanner above admits only the decimal grammar, so ParseFloat can fail only by range. That means the old
	// runtime saw an infinity (parseFloat("1e999") is Infinity), which stays engaged downstream instead of collapsing
	// to zero, and the value ParseFloat returns with it is already the infinity.
	value, _ := strconv.ParseFloat(text[start:end], 64) //nolint:errcheck // only a range error is possible, and its value is the infinity the old runtime kept
	if negative {
		value = -value
	}
	return value, true
}

// scanSign consumes an optional sign at index, and reports whether it was a minus.
func scanSign(text string, index int) (int, bool) {
	if index < len(text) && (text[index] == '+' || text[index] == '-') {
		return index + 1, text[index] == '-'
	}
	return index, false
}

// scanDigits consumes the run of ASCII digits at index.
func scanDigits(text string, index int) int {
	for index < len(text) && isASCIIDigit(text[index]) {
		index++
	}
	return index
}

// scanMantissa consumes the integer digits and an optional fraction from start. It reports false when neither part
// has a digit.
func scanMantissa(text string, start int) (int, bool) {
	index := scanDigits(text, start)
	hasInt := index > start
	if index < len(text) && text[index] == '.' {
		fracStart := index + 1
		index = scanDigits(text, fracStart)
		return index, hasInt || index > fracStart
	}
	return index, hasInt
}

// scanExponent consumes an exponent at index when one with at least one digit is there, and otherwise consumes nothing.
func scanExponent(text string, index int) int {
	if index >= len(text) || (text[index] != 'e' && text[index] != 'E') {
		return index
	}
	expStart, _ := scanSign(text, index+1)
	end := scanDigits(text, expStart)
	if end == expStart {
		return index
	}
	return end
}

// tsParseInt parses with JavaScript parseInt semantics at radix 10:
// leading whitespace, an optional sign, then the longest digit run.
// Reports false when no digit follows.
func tsParseInt(text string) (float64, bool) {
	start, negative := scanSign(text, skipJSWhiteSpace(text, 0))
	end := scanDigits(text, start)
	if end == start {
		return 0, false
	}
	var value float64
	for _, digit := range text[start:end] {
		value = value*decimalBase + float64(digit-'0')
	}
	if negative {
		value = -value
	}
	return value, true
}

// skipJSWhiteSpace consumes a JavaScript StrWhiteSpace prefix.
func skipJSWhiteSpace(s string, index int) int {
	for index < len(s) {
		char, width := utf8.DecodeRuneInString(s[index:])
		if char == 0xFEFF || char == 0x200B || unicode.IsSpace(char) {
			index += width
			continue
		}
		return index
	}
	return index
}

// isASCIIDigit reports whether c is 0-9.
func isASCIIDigit(c byte) bool {
	return c >= '0' && c <= '9'
}
