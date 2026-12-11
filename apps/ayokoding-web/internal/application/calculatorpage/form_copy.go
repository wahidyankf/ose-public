package calculatorpage

import "github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/calculator"

// Shared filter layout: the geo filters (region, country, city) and the household filters
// (adults, preschool and school-age children, school type, area) carry the old page's labels
// and option copy. Only the labels and option text change; the option values and the input
// names stay as the codec expects them.

// formCopyKeys are the filter copy keys, copied into the fragment for the form labels.
func formCopyKeys() []string {
	return []string{
		keyLabelRegion, keyLabelCountry, keyLabelCity, keyOptAllRegions, keyOptAllCountries, keyOptAllCities,
		keyRegionAsean, keyRegionJapan, keyRegionEurope, keyRegionNordics, keyRegionAmericas, keyRegionMena,
		keyRegionAsia, keyRegionOceania, keyRegionAfrica, keyLabelAdults, keyLabelPreschoolKids, keyLabelSchoolKids,
		keyLabelSchoolType, keyOptPublic, keyOptPrivate, keyLabelArea, keyOptCenter, keyOptRural,
		keyClearRegion, keyRegionAutoAdvisory, keyLabelBaselineSource, keyOptSavingsTarget, keyOptReferenceRole, keyOptMySalary,
		keyHintSavingsTarget, keyHintReferenceRole, keyHintMySalary, keyLabelMonthlySavingsTarget, keyLabelTargetCurrency,
		keyLabelRefCity, keyLabelRefRole, keyLabelMyGrossMonthly, keyLabelSalaryInputCurrency, keyLabelMySalaryCity, keyForeignerPublicSchoolNote,
		keyLabelDisplayCurrency, keySortBySavings,
		keySchoolTypeHint, keySchoolTypeDisabledTitle, keyGrossMonthlySalaryLabel, keySalaryCurrencyIndicator, keySalaryCurrencyExplanation,
	}
}

// optionCopyKeys maps each closed option value that has copy to its copy key.
func optionCopyKeys() map[string]string {
	return map[string]string{
		"asean": keyRegionAsean, "japan": keyRegionJapan, "europe": keyRegionEurope, "nordics": keyRegionNordics,
		"americas": keyRegionAmericas, "mena": keyRegionMena, "asia": keyRegionAsia, "oceania": keyRegionOceania,
		"africa": keyRegionAfrica, calculator.SchoolTypePublic: keyOptPublic, calculator.SchoolTypePrivate: keyOptPrivate, calculator.AreaCenter: keyOptCenter,
		calculator.AreaRural: keyOptRural,
	}
}

// formCopy copies the filter copy keys for the locale.
func formCopy(locale string) map[string]string {
	out := make(map[string]string, len(formCopyKeys()))
	for _, key := range formCopyKeys() {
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
		if key, ok := optionCopyKeys()[out[index].Value]; ok {
			out[index].Label = calcCopy(locale, key)
		}
	}
	return out
}
