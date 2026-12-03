package calculator

// Page view of the cost-of-living calculator: the header, the tab navigation,
// the shared filter and estimate fragment, the last-updated line, and the
// disclaimer block of the old page. The numbers all come from the fragment,
// which the existing calculator package computes.

import (
	"net/url"
	"strconv"
	"time"
)

// Tab is one tab of the calculator with its label and description.
type Tab struct {
	Value  string
	Label  string
	Desc   string
	Active bool
}

// PageView is everything the calculator page renders.
type PageView struct {
	Locale            string
	Title             string
	Subtitle          string
	TabsLabel         string
	Tabs              []Tab
	Fragment          FragmentData
	LastUpdatedLabel  string
	LastUpdated       string
	EstimatesOnly     string
	DisclaimerSummary string
	Disclaimers       []string
}

// BuildPage renders the page view for one query, decoded as the fragment decodes it.
func BuildPage(dataset Dataset, matrix RoleMatrix, query url.Values, locale string) PageView {
	fragment := DecodeFragment(query, dataset, matrix, locale)
	active := fragment.State.Tab
	page := PageView{
		Locale:            locale,
		Title:             calcCopy(locale, "calcTitle"),
		Subtitle:          calcCopy(locale, "calcSubtitle"),
		TabsLabel:         calcCopy(locale, "ariaTabsNav"),
		Fragment:          fragment,
		LastUpdatedLabel:  calcCopy(locale, "dataLastUpdated"),
		LastUpdated:       FormatSnapshot(dataset.SnapshotDate, locale),
		EstimatesOnly:     calcCopy(locale, "estimatesOnly"),
		DisclaimerSummary: calcCopy(locale, "estimatesOnly") + " — disclaimer",
	}
	for _, tab := range []struct{ value, label, desc string }{
		{"cost", "tabCostOfLiving", "tabCostDesc"},
		{"savings", "tabSavings", "tabSavingsDesc"},
		{"min-role", "tabMinRole", "tabMinRoleDesc"},
	} {
		page.Tabs = append(page.Tabs, Tab{
			Value:  tab.value,
			Label:  calcCopy(locale, tab.label),
			Desc:   calcCopy(locale, tab.desc),
			Active: tab.value == active,
		})
	}
	for _, key := range disclaimerKeys {
		page.Disclaimers = append(page.Disclaimers, calcCopy(locale, key))
	}
	return page
}

// indonesianMonths are the Indonesian month names, January first.
var indonesianMonths = []string{
	"Januari", "Februari", "Maret", "April", "Mei", "Juni",
	"Juli", "Agustus", "September", "Oktober", "November", "Desember",
}

// FormatSnapshot renders the snapshot date as a long date in the locale, pinned
// to UTC so the date does not shift with the server's zone.
func FormatSnapshot(iso, locale string) string {
	parsed, err := time.Parse("2006-01-02", iso)
	if err != nil {
		return iso
	}
	if locale == "id" {
		return strconv.Itoa(parsed.Day()) + " " + indonesianMonths[parsed.Month()-1] + " " + strconv.Itoa(parsed.Year())
	}
	return parsed.Format("January 2, 2006")
}
