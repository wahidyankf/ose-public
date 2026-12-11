package web_test

import (
	"net/http"
	"regexp"
	"testing"

	"github.com/wahidyankf/ose-public/apps/ayokoding-web/internal/adapters/in/web"
)

// TestCalculatorGeographyControlsSendOwnTrigger checks the markup that makes htmx report the geography control that
// changed. htmx sends HX-Trigger-Name from the element that issues the request, and the form has no name, so the
// country and region selects must issue their own requests; the form must leave their changes out of its own trigger.
// Otherwise a browser country change never reaches the trigger-aware decode (the region advisory and the region clear).
func TestCalculatorGeographyControlsSendOwnTrigger(t *testing.T) {
	t.Parallel()
	handler := web.NewServer(web.Config{Port: 3102}, fixtureDeps()).Handler()
	recorder := request(t, handler, http.MethodGet, "/en/tools/cost-of-living-calculator")
	if recorder.Code != http.StatusOK {
		t.Fatalf("calculator status = %d, want 200", recorder.Code)
	}
	body := recorder.Body.String()
	for _, name := range []string{"country", "region"} {
		pattern := regexp.MustCompile(`<select\s[^>]*name="` + name + `"[^>]*hx-get="`)
		if !pattern.MatchString(body) {
			t.Errorf("select %q has no hx-get of its own, so htmx would not report it as the trigger", name)
		}
	}
	if !regexp.MustCompile(`hx-trigger="change\[target\.name!='country'&&target\.name!='region'\], input\[target\.name=='gross'\] delay:300ms, submit"`).MatchString(body) {
		t.Errorf("form trigger does not exclude the country and region changes, or lacks the paused gross salary input")
	}
}
