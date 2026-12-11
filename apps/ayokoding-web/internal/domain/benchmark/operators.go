package benchmark

// OperatorName and OperatorShortName read an operator's display names by id,
// falling back to the id.
func (d *Dataset) OperatorName(id string) string {
	for _, operator := range d.Operators {
		if operator.ID == id {
			return operator.Name
		}
	}
	return id
}

func (d *Dataset) OperatorShortName(id string) string {
	for _, operator := range d.Operators {
		if operator.ID == id {
			return operator.ShortName
		}
	}
	return id
}
