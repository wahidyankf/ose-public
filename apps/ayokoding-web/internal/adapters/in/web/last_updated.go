package web

import (
	"fmt"
	"time"
)

func indonesianMonths() [12]string {
	return [...]string{
		"Januari", "Februari", "Maret", "April", "Mei", "Juni",
		"Juli", "Agustus", "September", "Oktober", "November", "Desember",
	}
}

// lastUpdatedDate formats a page's publication date the way the "Last updated" line of the earlier TypeScript site does: a long
// English date for en, and a day, Indonesian month, year date for id. A page without a date has no line.
func lastUpdatedDate(locale string, date time.Time) string {
	if date.IsZero() {
		return ""
	}
	if locale == "id" {
		return fmt.Sprintf("%d %s %d", date.Day(), indonesianMonths()[date.Month()-1], date.Year())
	}
	return date.Format("January 2, 2006")
}

// lastUpdated is the server's share of the last-updated line. The text is the UTC calendar date of the publication
// instant, and instant is the same moment in RFC 3339 UTC, which the browser script rewrites into the reader's zone.
// Both come from one UTC conversion, so the text and the instant name the same day. A page without a date has neither.
func lastUpdated(locale string, date time.Time) (string, string) {
	var text string
	utc := date.UTC()
	text = lastUpdatedDate(locale, utc)
	if text == "" {
		return "", ""
	}
	return text, utc.Format(time.RFC3339)
}
