package web

import (
	"slices"
	"sort"
	"strconv"
	"strings"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/domain/coursepaths"
)

// catalogCategory is one course category of the taxonomy, in display order, with its English and Indonesian copy.
type catalogCategory struct {
	ID               string
	LabelEN, BlurbEN string
	LabelID, BlurbID string
}

// courseCategories is the taxonomy the catalog groups by. Its order is the display order; a course whose category is not
// listed here falls into the other-courses group, shown last.
func courseCategories() []catalogCategory {
	return []catalogCategory{
		{"tools-and-practices", "Tools and practices", "Editors, Git, testing, debugging, and everyday engineering habits.", "Alat dan praktik", "Editor, Git, pengujian, debugging, dan kebiasaan kerja sehari-hari."},
		{"programming-languages", "Programming languages", "Short primers that make you productive in one language.", "Bahasa pemrograman", "Primer singkat agar Anda produktif dalam satu bahasa."},
		{"computer-science", "Computer science", "Algorithms, paradigms, type systems, compilers, and concurrency models.", "Ilmu komputer", "Algoritma, paradigma, sistem tipe, kompiler, dan model konkurensi."},
		{"application-development", "Application development", "Build web, backend, mobile, and desktop applications.", "Pengembangan aplikasi", "Bangun aplikasi web, backend, mobile, dan desktop."},
		{"data-and-databases", "Data and databases", "Store, query, search, and move data reliably.", "Data dan basis data", "Simpan, cari, dan pindahkan data dengan andal."},
		{"systems-and-networking", "Systems and networking", "How hardware, operating systems, and networks run your code.", "Sistem dan jaringan", "Bagaimana perangkat keras, sistem operasi, dan jaringan menjalankan kode Anda."},
		{"architecture-and-distributed-systems", "Architecture and distributed systems", "Design systems that stay easy to change and survive failure.", "Arsitektur dan sistem terdistribusi", "Rancang sistem yang mudah diubah dan tahan terhadap kegagalan."},
		{"infrastructure-and-operations", "Infrastructure and operations", "Containers, cloud, delivery pipelines, and running services in production.", "Infrastruktur dan operasi", "Container, cloud, pipeline pengiriman, dan menjalankan layanan di produksi."},
		{"security", "Security", "Find, fix, detect, and govern security problems.", "Keamanan", "Temukan, perbaiki, deteksi, dan kelola masalah keamanan."},
		{"ai-engineering", "AI engineering", "Build, evaluate, and run software that uses AI models and agents.", "Rekayasa AI", "Bangun, evaluasi, dan jalankan perangkat lunak yang memakai model dan agen AI."},
		{"product-and-leadership", "Product and leadership", "Product thinking, project management, communication, and leading teams.", "Produk dan kepemimpinan", "Pemikiran produk, manajemen proyek, komunikasi, dan memimpin tim."},
		{"interview-preparation", "Interview preparation", "Prepare for coding, system design, and behavioral interviews.", "Persiapan wawancara", "Bersiap untuk wawancara coding, desain sistem, dan perilaku."},
		{"accounting", "Accounting", "Conventional and Sharia accounting for engineers who build financial systems.", "Akuntansi", "Akuntansi konvensional dan syariah untuk engineer yang membangun sistem keuangan."},
		{"erp-systems", "ERP systems", "Enterprise resource planning: how business systems record and connect operations.", "Sistem ERP", "Perencanaan sumber daya perusahaan: bagaimana sistem bisnis mencatat dan menghubungkan operasi."},
	}
}

// catalogFormats maps a course format to its label in each locale, as the old meta row does.
func catalogFormats() map[string][2]string {
	return map[string][2]string{
		"by-example":                {"Code by example", "Belajar lewat contoh kode"},
		"primer":                    {"Language primer", "Primer bahasa"},
		"annotated-concept":         {"Concept walkthrough", "Penjelasan konsep"},
		"annotated-concept-no-code": {"Concept walkthrough, no code", "Penjelasan konsep, tanpa kode"},
		"in-the-field":              {"In the field", "Di lapangan"},
		"capstone":                  {"Capstone project", "Proyek capstone"},
	}
}

// catalogGroup is one category section of the course catalog.
type catalogGroup struct {
	ID      string
	Label   string
	Blurb   string
	Courses []catalogCard
}

// catalogCard is one course on the catalog. Format is empty for an unknown format; Estimate is the hours estimate, or
// the course's stated effort when it has no hours estimate, and is empty when neither is set; Outline replaces the
// format badge with the outline label.
type catalogCard struct {
	ID          string
	Title       string
	Href        string
	Description string
	Format      string
	Outline     bool
	Estimate    string
	Paths       string
	OutlineText string
}

// catalogGroups groups every course by its authored category. The taxonomy's categories come first, in taxonomy order.
// An authored category outside the taxonomy gets its own group after them, in first-seen order, labelled from its slug.
// A course with no category falls into the other-courses group, shown last. Each group sorts its cards by title.
func (s *Server) catalogGroups(locale string) []catalogGroup {
	indonesian := locale == "id"
	byCategory, unknown := s.cardsByCategory(locale)
	var groups []catalogGroup
	for _, category := range courseCategories() {
		cards := byCategory[category.ID]
		if len(cards) == 0 {
			continue
		}
		label, blurb := category.LabelEN, category.BlurbEN
		if indonesian {
			label, blurb = category.LabelID, category.BlurbID
		}
		groups = append(groups, catalogGroup{ID: category.ID, Label: label, Blurb: blurb, Courses: sortedCards(cards)})
	}
	for _, category := range unknown {
		groups = append(groups, catalogGroup{ID: category, Label: humanizeSlug(category), Courses: sortedCards(byCategory[category])})
	}
	if cards := byCategory["other-courses"]; len(cards) > 0 {
		label := "Other courses"
		if indonesian {
			label = "Kursus lainnya"
		}
		groups = append(groups, catalogGroup{ID: "other-courses", Label: label, Courses: sortedCards(cards)})
	}
	return groups
}

// cardsByCategory builds every course's card, grouped by category, with a course without one under other-courses. It
// also lists the categories outside the taxonomy, in first-seen order.
func (s *Server) cardsByCategory(locale string) (map[string][]catalogCard, []string) {
	byCategory := map[string][]catalogCard{}
	var unknown []string
	here := s.publishedCourses(locale)
	fallback := map[string]bool{}
	if locale != fallbackLocale {
		fallback = s.publishedCourses(fallbackLocale)
	}
	for _, course := range s.deps.Paths.Courses() {
		category := course.Category
		if category == "" {
			category = "other-courses"
		} else if !knownCatalogCategory(category) {
			if _, seen := byCategory[category]; !seen {
				unknown = append(unknown, category)
			}
		}
		byCategory[category] = append(byCategory[category], s.catalogCardFor(locale, course, here, fallback))
	}
	return byCategory, unknown
}

// catalogCardFor builds one course's card: its link, description, format or outline badge, estimate, and path count.
// here and fallback are the courses published in the requested and fallback locales, computed once per render.
func (s *Server) catalogCardFor(locale string, course coursepaths.Course, here, fallback map[string]bool) catalogCard {
	indonesian := locale == "id"
	card := catalogCard{
		ID:          course.ID,
		Title:       course.Title,
		Href:        courseLandingHref(locale, here, fallback, course.ID),
		Description: course.Description,
		Outline:     course.Outline,
		Paths:       s.coursePathCountText(indonesian, course.ID),
	}
	card.Format = courseFormatLabel(indonesian, course.Format)
	card.Estimate = courseEstimate(indonesian, course)
	card.OutlineText = outlineBadge(indonesian)
	return card
}

// coursePathCountText states how many learning paths include the course.
func (s *Server) coursePathCountText(indonesian bool, courseID string) string {
	count := 0
	for _, path := range s.deps.Paths.Paths() {
		if pathHoldsCourse(path, courseID) {
			count++
		}
	}
	if indonesian {
		return "Di " + strconv.Itoa(count) + " jalur"
	}
	if count == 1 {
		return "In 1 path"
	}
	return "In " + strconv.Itoa(count) + " paths"
}

// pathHoldsCourse reports whether any phase of the path names the course.
func pathHoldsCourse(path coursepaths.LearningPath, courseID string) bool {
	for _, phase := range path.Phases {
		if slices.Contains(phase.Courses, courseID) {
			return true
		}
	}
	return false
}

// knownCatalogCategory reports whether the taxonomy lists the category.
func knownCatalogCategory(category string) bool {
	for _, known := range courseCategories() {
		if known.ID == category {
			return true
		}
	}
	return false
}

// sortedCards orders a group's cards by title, ignoring case, as the old catalog does.
func sortedCards(cards []catalogCard) []catalogCard {
	sort.SliceStable(cards, func(i, j int) bool {
		return strings.ToLower(cards[i].Title) < strings.ToLower(cards[j].Title)
	})
	return cards
}

// plural returns the singular noun for a count of one and the plural noun otherwise.
func plural(count int, singular, pluralForm string) string {
	if count == 1 {
		return singular
	}
	return pluralForm
}
