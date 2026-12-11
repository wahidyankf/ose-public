package calculator

// Currency conversion and number formatting ported from the current
// TypeScript core. Every USD conversion routes through FxToUSD; no city
// stores its own rate.

import (
	"fmt"
	"math"
	"strconv"
	"strings"
)

// FxToUSD returns the USD value of one unit of currency, erroring on an
// unknown currency instead of producing a non-finite figure. Errors carry
// no input values.
func FxToUSD(fx FxTable, currency string) (float64, error) {
	rate, ok := fx.RatesUSDPerUnit[currency]
	if !ok {
		return 0, fmt.Errorf("calculator: unknown currency")
	}
	return rate, nil
}

// USDToDisplay converts a USD amount to the chosen display currency:
// result = usd / fxToUsd(fx, displayCurrency).
func USDToDisplay(fx FxTable, usd float64, displayCurrency string) (float64, error) {
	rate, err := FxToUSD(fx, displayCurrency)
	if err != nil {
		return 0, err
	}
	return usd / rate, nil
}

// FmtNum formats a number with US thousands separators and no decimals, rounding half away from zero as the old runtime's
// maximumFractionDigits formatting does. Every finite value is written in full: the digits of its shortest round-trip
// decimal form, padded with zeros, so a value beyond the 64-bit integer range never saturates. NaN and the infinities are
// named as the old runtime names them, so no figure is invented for them.
func FmtNum(n float64) string {
	switch {
	case math.IsNaN(n):
		return "NaN"
	case math.IsInf(n, 1):
		return "∞"
	case math.IsInf(n, -1):
		return "-∞"
	}
	rounded := math.Round(n)
	negative := rounded < 0
	digits := groupDigits(strconv.FormatFloat(math.Abs(rounded), 'f', -1, 64))
	if negative {
		return "-" + digits
	}
	return digits
}

// groupDigits inserts a thousands separator between every group of three digits of a non-negative integer string.
func groupDigits(digits string) string {
	var out []byte
	for index := 0; index < len(digits); index++ {
		if index > 0 && (len(digits)-index)%3 == 0 {
			out = append(out, ',')
		}
		out = append(out, digits[index])
	}
	return string(out)
}

// FmtCurrency formats a number with an optional currency code prefix.
func FmtCurrency(n float64, currency string) string {
	formatted := FmtNum(n)
	if currency == "" {
		return formatted
	}
	return strings.TrimSpace(currency + " " + formatted)
}

// FmtDualCurrency renders the local and USD amounts side by side.
func FmtDualCurrency(localAmount float64, localCurrency string, usdAmount float64) string {
	return FmtCurrency(localAmount, localCurrency) + " / $" + FmtNum(usdAmount)
}

// FmtCurrencyTrailing renders a number with a trailing currency code.
func FmtCurrencyTrailing(n float64, code string) string {
	return strings.TrimSpace(FmtNum(n) + " " + code)
}
