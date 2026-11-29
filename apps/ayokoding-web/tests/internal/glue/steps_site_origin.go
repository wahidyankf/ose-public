package glue

// StepSiteURLIsSetTo names the origin the launcher is asked to serve. The refusal scenarios run it through the shared
// launch-and-refuse steps, so the origin is the only launcher variable the scenario sets.
func (w *World) StepSiteURLIsSetTo(origin string) error {
	w.env = map[string]string{"AYOKODING_WEB_SITE_URL": origin}
	w.args = nil
	return nil
}
