package glue

// StepResponseIsRetryPage checks the 500 reply shows the old error boundary's heading, text, and Try again control
// inside the shell (P6P-04, D28).
func (w *World) StepResponseIsRetryPage() error {
	for _, fragment := range []string{
		"<h1>Something went wrong</h1>",
		"An error occurred while rendering this content.",
		`<a href="">Try again</a>`,
		`data-shell="header"`,
	} {
		if err := w.mustContain(fragment); err != nil {
			return err
		}
	}
	return w.mustStatus(500)
}
