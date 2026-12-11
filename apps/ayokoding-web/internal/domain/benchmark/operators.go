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

// OperatorShortName is the short name of the operator with the given ID, or the ID itself when no operator has it.
func (d *Dataset) OperatorShortName(id string) string {
	for _, operator := range d.Operators {
		if operator.ID == id {
			return operator.ShortName
		}
	}
	return id
}
