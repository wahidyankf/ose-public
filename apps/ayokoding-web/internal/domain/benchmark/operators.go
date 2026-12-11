package benchmark

// OperatorName and OperatorShortName read an operator's display names by id,
// falling back to the id.
func (d *Dataset) OperatorName(operatorID string) string {
	for _, operator := range d.Operators {
		if operator.ID == operatorID {
			return operator.Name
		}
	}
	return operatorID
}

// OperatorShortName is the short name of the operator with the given ID, or the ID itself when no operator has it.
func (d *Dataset) OperatorShortName(operatorID string) string {
	for _, operator := range d.Operators {
		if operator.ID == operatorID {
			return operator.ShortName
		}
	}
	return operatorID
}
