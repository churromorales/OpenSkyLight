# Up for Grabs Chores

Status: implementation authorized by the user.

## Intent

Let a family member complete a shared chore even when it is not assigned to
them. A parent can mark a chore **Up for Grabs**. From the chores screen, anyone
can tap it, choose who completed it from a family-member avatar picker, and
award the chore's stars to that person.

## Behavior

- The chore editor has an **Up for Grabs** choice alongside assigned chores.
- An unfinished grab chore appears in a shared **Up for Grabs** column on the
  chores screen and as a shared section in the phone companion.
- Tapping it opens a dialog titled **Who completed it?** with one touch target
  per active family member: avatar above, name below.
- Selecting a person completes that chore for the date and awards its stars to
  the selected person.
- Each up-for-grabs chore can be completed once per date. A completed chore
  appears under the person who received the stars. Tapping it again uncompletes
  it and reverses those stars, matching existing chore behavior.
- Normal single- and multi-assignee chores retain their current behavior.
- Future-dated chores remain non-completable.

## Data and compatibility

Add a `up_for_grabs` flag to chores and a `shared_claim` marker to completions.
Use an atomic database migration and a partial unique index to enforce one
shared claim per chore/date, including simultaneous taps. Existing rows default
to ordinary assigned chores. Existing star history is unchanged.

## Approaches

- **Separate shared claim mode (selected).** Add an explicit flag and one
  completion per date. This keeps current multi-assignee semantics intact and
  lets the database prevent two family members claiming the same occurrence.
- **Assign every chore to every family member.** Rejected because current
  behavior lets each assignee complete independently and earn stars, so it
  does not represent one shared claim.
- **Store a temporary reservation before completion.** Rejected because the
  requested flow immediately asks who completed the chore; a separate reserve
  step would add work without helping that flow.

## Validation

Typecheck and build the desktop and companion apps. The user asked to defer
tests, so do not run them.
