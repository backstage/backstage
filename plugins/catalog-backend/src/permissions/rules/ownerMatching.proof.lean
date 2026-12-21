import «ownerMatching.def»

set_option velvet.semantics.termination "total"

prove_correct matchesOwner by
  velvet_vcgen [matchesOwner] with finish [Pure.matchesOwner, Pure.matchesOwnerQuery]

/-- The rule is true exactly when a relation of the requested type has a
claimed target ref. -/
theorem matchesOwner_semantic
    (relations : Array OwnerRelation) (claims : Array String)
    (ownedByType : String) :
    Pure.matchesOwner relations claims ownedByType = true ↔
      ∃ relation ∈ relations, ∃ claim ∈ claims,
        normalizeOwnerValue relation.type = normalizeOwnerValue ownedByType ∧
        normalizeOwnerValue claim = normalizeOwnerValue relation.targetRef := by
  simp [Pure.matchesOwner, Array.any_eq_true, Array.contains_eq_mem,
    Array.mem_iff_getElem, and_left_comm]