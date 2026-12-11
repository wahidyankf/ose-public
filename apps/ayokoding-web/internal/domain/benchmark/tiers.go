package benchmark

// The consensus tiers a model can land in, best first, and the tiers outside the ranking.
const (
	TierUltra        = "ultra"
	TierPlanning     = "planning"
	TierExecution    = "execution"
	TierFast         = "fast"
	TierNoConsensus  = "no-consensus"
	TierInsufficient = "insufficient"
	TierUnranked     = "unranked"
)

// AccessLimited marks a model that only some accounts can use.
const AccessLimited = "limited"
