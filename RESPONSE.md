# Part A: Product Thinking

Before building this, I would want to understand the problem behind the request. If we force users to respond to every suggestion, some will dismiss them all just to submit. That adds work without improving the content, and the audit trail would mean very little.

## 1. Questions I Would Ask

- What are you trying to fix: content quality, extra review rounds, or proof for an audit?
- Can you show me a recent case where a skipped suggestion caused a problem?
- What counts as actively responding? Is a dismissal enough, or do you need a reason?
- Do minor suggestions need a response too?
- Who uses the audit trail, and what do they need to see?
- Should anyone be able to submit urgent content without responding?
- What would need to improve for this to be a success?

## 2. How I Would Gather More Information

- Read content that reviewers sent back, and check whether the AI had already flagged the same issues.
- Compare review rounds for content with and without ignored suggestions. A link wouldn't prove the cause, since difficult content may naturally get more of both.
- Check whether users fix issues by hand without responding, since the data would show those suggestions as ignored.
- Ask reviewers which suggestions are accurate and useful, and which are noise.
- Ask support and customer success whether other customers have raised this.
- Test a simple reminder with a few users, to see if it solves the problem with less friction.

If skipped suggestions do cause avoidable reviews, I would build the ticket below. If a reminder works just as well, I would start there. If suggestions are often wrong, I would improve them first.

## 3. Developer Ready Ticket

**Title:** Require a response to all AI suggestions before submission

**User story:** As a workspace admin, I want every AI suggestion answered before content is submitted, so that issues are handled earlier and decisions are recorded.

**Acceptance criteria**

- Admins can turn this on per workspace. It is off by default, and submission then works as it does today.
- Users can accept or dismiss each suggestion. Accepting applies the suggested change; dismissing leaves the content as it is.
- Opening or viewing a suggestion does not count as a response.
- When the setting is on, users cannot submit while any suggestion is unanswered. They see how many remain.
- The server makes the same check as the interface.
- Each response records the suggestion ID, user, timestamp, decision and content version.

**Edge cases**

- If there are no suggestions, submission works normally.
- If content changes, existing responses stay with unchanged suggestions. New suggestions need a response.
- If an edit removes the issue, its suggestion no longer blocks submission.
- If a new suggestion appears during submission, the server rejects the submission and updates the count.
- If the AI check is still running, submission remains disabled until the check completes or fails.

**Assumptions**

- The existing platform supports automatically applying AI suggestions.
- Suggestions keep the same ID when content is checked again.
- If the AI service fails, users can still submit, and we record that the check did not finish.
- The first version has no emergency override and does not ask for a dismissal reason.

**Open questions**

- Should an AI failure allow or block submission?
- Who, if anyone, can override the rule in an emergency?
- Is a dismissal without a reason enough for the audit trail?
- How long should we keep these records?

**Dependencies**

- AI team: stable suggestion IDs and a status for finished or failed checks.
- Design: response controls and the blocked submission message.
- Compliance: audit and retention requirements.

**Success metrics**

- Fewer items sent back for issues the AI had already flagged.
- No significant increase in the time from draft to submission.
- No rise in rapid dismissals, which would suggest users are clicking through.

If the data shows that only some suggestions matter, a later version could filter by severity.
