package calculator

import "sort"

// Option is one closed-vocabulary select choice: the codec value and its
// visible label.
type Option struct {
	Value string
	Label string
}

// CountryOptions lists countries with a city in the region scope, or every
// country when no region is selected, with localized labels. A missing
// label falls back to the raw id so no visible option renders blank.
func (d Dataset) CountryOptions(region, locale string) []Option {
	inScope := make(map[string]bool, len(d.Countries))
	if region == "" {
		for _, country := range d.Countries {
			inScope[country.ID] = true
		}
	} else {
		for _, city := range d.Cities {
			if city.Region == region {
				inScope[city.CountryID] = true
			}
		}
	}
	options := make([]Option, 0, len(d.Countries))
	for _, country := range d.Countries {
		if !inScope[country.ID] {
			continue
		}
		options = append(options, Option{Value: country.ID, Label: OrID(country.ID, LocalizedName(country.Name, locale))})
	}
	return options
}

// RoleOptions lists the salary ladder roles with localized labels. A missing
// label falls back to the raw role so no visible option renders blank.
func (m RoleMatrix) RoleOptions(locale string) []Option {
	options := make([]Option, 0, len(m.Ladder))
	for _, rung := range m.Ladder {
		options = append(options, Option{Value: rung.Role, Label: OrID(rung.Role, LocalizedName(rung.Label, locale))})
	}
	return options
}

// CurrencyOptions lists known FX currencies in stable order.
func (d Dataset) CurrencyOptions() []Option {
	codes := make([]string, 0, len(d.Fx.RatesUSDPerUnit))
	for code := range d.Fx.RatesUSDPerUnit {
		codes = append(codes, code)
	}
	sort.Strings(codes)
	return ValueOptions(codes)
}

// ValueOptions lifts raw codec values into self-labeled options.
func ValueOptions(values []string) []Option {
	options := make([]Option, 0, len(values))
	for _, value := range values {
		options = append(options, Option{Value: value, Label: value})
	}
	return options
}

// LocalizedName resolves the visible dataset name for the locale,
// falling back across languages before the raw id.
func LocalizedName(name LocalizedString, locale string) string {
	if locale == "id" && name.ID != "" {
		return name.ID
	}
	if name.En != "" {
		return name.En
	}
	return name.ID
}

// OrID keeps the visible label non-blank by falling back to the raw value.
func OrID(value, label string) string {
	if label == "" {
		return value
	}
	return label
}
