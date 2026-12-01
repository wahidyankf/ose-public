package calculator

// Page copy of the cost-of-living calculator, keyed by the old app's
// calculator translation keys (apps/ayokoding-www/src/features/i18n/core/translations.ts).

var pageCopy = map[string]map[string]string{
	"en": {
		"calcTitle":            "Cost of Living Calculator",
		"calcSubtitle":         "Compare cost of living and salary savings across cities",
		"ariaTabsNav":          "Calculator tabs",
		"tabCostOfLiving":      "Cost of living",
		"tabCostDesc":          "Compare monthly living costs across cities",
		"tabSavings":           "Savings",
		"tabSavingsDesc":       "See how much you'd save",
		"tabMinRole":           "Minimum role",
		"tabMinRoleDesc":       "Find the min role you need",
		"dataLastUpdated":      "Data last updated",
		"estimatesOnly":        "Estimates only",
		"disclaimerPension":    "Savings are before voluntary pension / retirement contributions.",
		"disclaimerClothing":   "Clothing and personal care are folded into lifestyle expenses.",
		"disclaimerFx":         "A positive USD savings figure does not mean equal purchasing power — USD uses a nominal FX snapshot, not PPP.",
		"disclaimerSnapshot":   "Data is a snapshot — verify current figures before making relocation decisions.",
		"disclaimerTax":        "Tax is a simplified effective rate (federal + sub-national for US/CA/CH only) — not a full bracket calculation; excludes filing status, deductions, benefits-in-kind, and contribution caps.",
		"disclaimerHealthcare": "Healthcare models out-of-pocket costs only; the funding scheme is shown per country.",
		"disclaimerRelocation": "Relocation sunk costs are a one-time estimate kept out of monthly savings math; the cash cushion is a reserve you keep, not a sunk cost.",
		"disclaimerRoleSalary": "Role salary is modeled at the national (country) level — cities inherit their country's p25/median/p75 distribution.",
		"disclaimerNonSalary":  "Non-salary comp (RSU/equity + bonus) is informational total-comp context only, not part of the savings math.",
	},
	"id": {
		"calcTitle":            "Kalkulator Biaya Hidup",
		"calcSubtitle":         "Bandingkan biaya hidup dan tabungan gaji di berbagai kota",
		"ariaTabsNav":          "Tab kalkulator",
		"tabCostOfLiving":      "Biaya hidup",
		"tabCostDesc":          "Bandingkan biaya hidup bulanan di berbagai kota",
		"tabSavings":           "Tabungan",
		"tabSavingsDesc":       "Lihat seberapa banyak yang bisa Anda hemat",
		"tabMinRole":           "Jabatan minimum",
		"tabMinRoleDesc":       "Temukan jabatan minimum yang Anda butuhkan",
		"dataLastUpdated":      "Data terakhir diperbarui",
		"estimatesOnly":        "Hanya perkiraan",
		"disclaimerPension":    "Tabungan sebelum kontribusi pensiun / dana hari tua sukarela.",
		"disclaimerClothing":   "Pakaian dan perawatan pribadi termasuk dalam pengeluaran gaya hidup.",
		"disclaimerFx":         "Angka tabungan USD positif tidak berarti daya beli yang sama — USD menggunakan snapshot FX nominal, bukan PPP.",
		"disclaimerSnapshot":   "Data adalah snapshot — verifikasi angka terkini sebelum membuat keputusan relokasi.",
		"disclaimerTax":        "Pajak menggunakan tarif efektif yang disederhanakan (federal + sub-nasional untuk AS/CA/CH saja) — bukan perhitungan bracket penuh; tidak termasuk status pengisian, potongan, tunjangan natura, dan batas kontribusi.",
		"disclaimerHealthcare": "Kesehatan memodelkan biaya out-of-pocket saja; skema pendanaan ditampilkan per negara.",
		"disclaimerRelocation": "Biaya sunk relokasi adalah perkiraan sekali dan tidak termasuk dalam perhitungan tabungan bulanan; cadangan tunai adalah dana yang Anda simpan, bukan biaya.",
		"disclaimerRoleSalary": "Gaji jabatan dimodelkan di tingkat nasional (negara) — kota mewarisi distribusi p25/median/p75 negaranya.",
		"disclaimerNonSalary":  "Kompensasi non-gaji (RSU/ekuitas + bonus) hanya sebagai konteks informasi total kompensasi, bukan bagian dari perhitungan tabungan.",
	},
}

// calcCopy returns the page copy for key in locale, falling back to English.
func calcCopy(locale, key string) string {
	if text, ok := pageCopy[locale][key]; ok {
		return text
	}
	return pageCopy["en"][key]
}

// disclaimerKeys lists the disclaimer copy keys in the old block's order.
var disclaimerKeys = []string{
	"disclaimerPension", "disclaimerClothing", "disclaimerFx", "disclaimerSnapshot", "disclaimerTax",
	"disclaimerHealthcare", "disclaimerRelocation", "disclaimerRoleSalary", "disclaimerNonSalary",
}
