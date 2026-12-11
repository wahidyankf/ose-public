package calculatorpage

// Page view of the cost-of-living calculator: the header, the tab navigation,
// the shared filter and estimate fragment, the last-updated line, and the
// disclaimer block of the old page. The numbers all come from the fragment,
// which the existing calculator package computes.

import (
	"net/url"
	"strconv"
	"time"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"
)

// Tab is one tab of the calculator with its label and description.
type Tab struct {
	Value  string
	Label  string
	Desc   string
	Href   string
	Active bool
}

// Crumb is one breadcrumb segment. The last crumb is the current page and has no Href.
type Crumb struct {
	Label string
	Href  string
}

// PageView is everything the calculator page renders.
type PageView struct {
	Locale            string
	Crumbs            []Crumb
	Title             string
	Subtitle          string
	TabsLabel         string
	Tabs              []Tab
	Fragment          FragmentData
	DisclaimerSummary string
	Disclaimers       []string
}

// BuildPage renders the page view for one query, decoded as the fragment decodes it.
func BuildPage(dataset calculator.Dataset, matrix calculator.RoleMatrix, query url.Values, locale string) PageView {
	fragment := DecodeFragment(query, dataset, matrix, locale)
	active := fragment.State.Tab
	title := calcCopy(locale, keyCalcTitle)
	page := PageView{
		Locale: locale,
		Crumbs: []Crumb{
			{Label: calcCopy(locale, keyBreadcrumbHome), Href: "/" + locale},
			{Label: calcCopy(locale, keyToolsPageTitle), Href: "/" + locale + "/tools"},
			{Label: title},
		},
		Title:             title,
		Subtitle:          calcCopy(locale, keyCalcSubtitle),
		TabsLabel:         calcCopy(locale, keyAriaTabsNav),
		Fragment:          fragment,
		DisclaimerSummary: calcCopy(locale, keyEstimatesOnly) + " — disclaimer",
	}
	for _, tab := range []struct{ value, label, desc string }{
		{calculator.TabCost, keyTabCostOfLiving, keyTabCostDesc},
		{calculator.TabSavings, keyTabSavings, keyTabSavingsDesc},
		{calculator.TabMinRole, keyTabMinRole, keyTabMinRoleDesc},
	} {
		page.Tabs = append(page.Tabs, Tab{
			Value:  tab.value,
			Label:  calcCopy(locale, tab.label),
			Desc:   calcCopy(locale, tab.desc),
			Href:   tabHref(fragment.State, tab.value, locale),
			Active: tab.value == active,
		})
	}
	for _, key := range disclaimerKeys() {
		page.Disclaimers = append(page.Disclaimers, calcCopy(locale, key))
	}
	return page
}

// tabHref is the canonical locale-prefixed page URL that opens one tab with the full shared state. It encodes the state in
// codec order with defaults omitted, so the link reads as the page URL codec produces. Leaving the cost tab clears the
// city, as the old tab change does; the cost tab keeps it.
func tabHref(state calculator.State, tab, locale string) string {
	state.Tab = tab
	if tab != calculator.TabCost {
		state.CityID = ""
	}
	return pageHref(state, locale)
}

// indonesianMonths are the Indonesian month names, January first.
func indonesianMonths() []string {
	return []string{
		"Januari", "Februari", "Maret", "April", "Mei", "Juni",
		"Juli", "Agustus", "September", "Oktober", "November", "Desember",
	}
}

// FormatSnapshot renders the snapshot date as a long date in the locale, pinned
// to UTC so the date does not shift with the server's zone.
func FormatSnapshot(iso, locale string) string {
	parsed, err := time.Parse("2006-01-02", iso)
	if err != nil {
		return iso
	}
	if locale == "id" {
		return strconv.Itoa(parsed.Day()) + " " + indonesianMonths()[parsed.Month()-1] + " " + strconv.Itoa(parsed.Year())
	}
	return parsed.Format("January 2, 2006")
}
