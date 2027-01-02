# Catalog ownership, processing, and publication

The catalog processes **candidates** and publishes **entity references**. A
source can update its own candidate without knowing who else supplies the same
reference or which candidate is visible. Only stitching chooses a winner.

For an overview of the processing stages, see [Life of an Entity](https://backstage.io/docs/features/software-catalog/life-of-an-entity/).
This guide explains the trade-offs to preserve when changing the backend.

## Why processing follows a tree, not the published catalog

Suppose discovery and a registered location both lead to the same file:

```text
Discovery provider  -> Location L₁ -> Component C₁
Registered location -> Location L₂ -> Component C₂
```

L₁ and L₂ have the same entity reference. So do C₁ and C₂. There are four
candidates and at most two published entities. **L₁ and C₂ can win at the same
time.** Winning a reference does not confer ownership of the other candidate's
children, and losing does not stop a candidate from emitting children.

This deliberately spends extra processing work where paths overlap. Sharing C
would require tracking all paths that still support it before removing it.
Processing only the winning L would make a change in publication trigger work
throughout its subtree. Instead, each processing run reconciles just its own
output. If L₁ disappears, an already processed L₂ can take over without waiting
for a new import or a walk of its descendants.

A candidate belongs to the exact, case-sensitive provider name or to the
specific parent candidate that emitted it. Neither the parent's reference nor
`locationKey` identifies the source. Even identical input from two sources
creates separate candidates. Only the original source can reassert the same
candidate. A legacy candidate with an unknown source cannot be claimed by a
new source.

The source, canonical entity reference, and ancestry of a candidate don't
change. A processor that changes the reference fails the run rather than
publishing a body under another identity. Each candidate carries its ancestor
references so the writer can reject a repeated reference or a path exceeding
32 ancestors locally. It skips the offending child, not its valid siblings.
Catalog relations are not ownership links and don't participate in this check.

## What disappears when a source changes?

| Operation                                                                           | Effect                                                                                                                          |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Provider omits a candidate from a full mutation or explicitly removes it in a delta | Delete that candidate and its still-attached subtree, regardless of `catalog.orphanStrategy`.                                   |
| Successful processing stops emitting a child                                        | Mark that exact child orphaned. Its descendants stay attached to it.                                                            |
| Processing fails                                                                    | Record errors, retaining the last accepted output and child assertions.                                                         |
| Delete by UID                                                                       | Delete only that candidate, orphan its attached direct children, and schedule its emitting parent to re-emit if still attached. |

A full provider mutation is an authoritative inventory. A provider must not
submit a partial enumeration as a full replacement. In contrast, a successful
processor omission can be temporary. Orphaning preserves the source identity
for reassertion but detaches the child from cascading deletion. By default the
cleanup job deletes orphans and their still-attached descendants.
`catalog.orphanStrategy: keep` disables this cleanup.

For example, unregistering the second location above removes its attached C₂.
If L₂ instead reads an updated file successfully and no longer emits C₂, the
catalog marks C₂ as an orphan. Removing L₂ later does not delete the detached C₂.
Neither operation removes C₁.

## Why an orphan can still win

Stitching considers candidates with accepted output, including those whose
latest attempt failed. A non-empty location key outranks an empty or absent
key. Within the highest eligible tier, keep the published winner if possible.
Otherwise pick the earliest ready candidate, breaking ties by candidate ID.
Legacy processed candidates without a readiness timestamp sort first.

Orphaning changes cleanup eligibility, **not precedence**. If C₂ is the keyed
winner and C₁ is also keyed, a temporary omission of C₂ doesn't transfer the
incumbency to C₁. With retention enabled, C₂ can therefore win indefinitely.
Once C₂ is deleted, C₁ can win on the next stitch. This is why deleting by UID
can leave the same reference visible with a different UID.

Only the winner contributes its body and relation assertions to publication.
A relation's originator need not be either endpoint. When the winner changes,
references affected by the old and new assertions need stitching too.

## Three identities, three lifetimes

- The **entity reference** is the logical address used to look up the entity.
- The **candidate UID** identifies one source's instance. It becomes the
  winner's `metadata.uid`. A delete submitted for C₂ after C₁ has taken over
  must not delete C₁.
- The **publication slot** is internal storage for a reference. It survives
  winner changes, deletion, and re-creation. Its ID can equal a candidate UID
  but must not be used to identify the current winner.

Processing and stitching have separate concurrency checks. A processing
revision protects a candidate's input from stale results. A stitch claim
protects publication of a reference from newer requests. Neither grants
ownership of the other's work. See [publication and queue invariants](operations/stitcher/README.md)
for the transaction and lock ordering rules.
