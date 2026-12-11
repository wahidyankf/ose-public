package calculatorpage

import "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"

// Shared filter layout: the geo filters (region, country, city) and the household filters
// (adults, preschool and school-age children, school type, area) carry the old page's labels
// and option copy. Only the labels and option text change; the option values and the input
// names stay as the codec expects them.

// formCopyKeys are the filter copy keys, copied into the fragment for the form labels.
var formCopyKeys = []string{
	"labelRegion", "labelCountry", "labelCity", "optAllRegions", "optAllCountries", "optAllCities",
	"regionAsean", "regionJapan", "regionEurope", "regionNordics", "regionAmericas", "regionMena",
	"regionAsia", "regionOceania", "regionAfrica", "labelAdults", "labelPreschoolKids", "labelSchoolKids",
	"labelSchoolType", "optPublic", "optPrivate", "labelArea", "optCenter", "optRural",
	"clearRegion", "regionAutoAdvisory", "labelBaselineSource", "optSavingsTarget", "optReferenceRole", "optMySalary",
	"hintSavingsTarget", "hintReferenceRole", "hintMySalary", "labelMonthlySavingsTarget", "labelTargetCurrency",
	"labelRefCity", "labelRefRole", "labelMyGrossMonthly", "labelSalaryInputCurrency", "labelMySalaryCity", "foreignerPublicSchoolNote",
	"labelDisplayCurrency", "sortBySavings",
	"schoolTypeHint", "schoolTypeDisabledTitle", "grossMonthlySalaryLabel", "salaryCurrencyIndicator", "salaryCurrencyExplanation",
}

// optionCopyKeys maps each closed option value that has copy to its copy key.
var optionCopyKeys = map[string]string{
	"asean": "regionAsean", "japan": "regionJapan", "europe": "regionEurope", "nordics": "regionNordics",
	"americas": "regionAmericas", "mena": "regionMena", "asia": "regionAsia", "oceania": "regionOceania",
	"africa": "regionAfrica", "public": "optPublic", "private": "optPrivate", "center": "optCenter",
	"rural": "optRural",
}

// formCopy copies the filter copy keys for the locale.
func formCopy(locale string) map[string]string {
	out := make(map[string]string, len(formCopyKeys))
	for _, key := range formCopyKeys {
		out[key] = calcCopy(locale, key)
	}
	return out
}

// localiseOptions replaces the label of each option that has copy, and keeps the label of any
// option without copy as the codec wrote it.
func localiseOptions(options []calculator.Option, locale string) []calculator.Option {
	out := make([]calculator.Option, len(options))
	copy(out, options)
	for index := range out {
		if key, ok := optionCopyKeys[out[index].Value]; ok {
			out[index].Label = calcCopy(locale, key)
		}
	}
	return out
}
