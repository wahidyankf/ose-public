package wiring_test

// noLauncher reports every launcher variable as unset.
func noLauncher(string) (string, bool) { return "", false }
