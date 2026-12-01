package web

import (
	"fmt"
	"time"
)

var indonesianMonths = [...]string{
	"Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

// lastUpdatedDate formats a page's publication date the way the "Last updated" line of the old app does: a long
// English date for en, and a day, Indonesian month, year date for id. A page without a date has no line.
func lastUpdatedDate(locale string, date time.Time) string {
	if date.IsZero() {
		return ""
	}
	if locale == "id" {
		return fmt.Sprintf("%d %s %d", date.Day(), indonesianMonths[date.Month()-1], date.Year())
	}
	return date.Format("January 2, 2006")
}
