# Intent Capture Questions

## Sources

- [desc] Initial description: "Build Accountable Status, a status page for the Accountable suite of apps. Every minute it checks each service's address and records whether it responded and how fast. The page shows each service with a row of 90 daily bars colored by uptime, a chart of response times and a list of incidents, which open when a service stops responding and close when it comes back. Start with one service, Accountable, running locally from ../accountable, beside this repo. Read its code there; don't copy it or change it. Fill a new database with 90 days of sample history so the page looks complete on the first run. Make the page look polished, following the brand skill. Use the tech stack in docs/TECH_STACK.md, which includes how to start and stop Accountable."
- [scope] Workflow-selected scope: `poc`.

## Q1. [product] Who will look at the status page?

This decides how much detail the page shows.

A. Users of the Accountable apps, checking whether a service is working
B. The team that runs the apps, watching for problems
C. Both users and the team
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q2. [product] What makes this proof of concept a success?

This is what the final check is measured against.

A. It runs locally, shows 90 days of history, and opens and closes an incident when Accountable is stopped and started
B. A polished page with sample history is enough to show the idea
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [product] What should this first version leave out? (select all that apply)

A. Notifications (email or chat alerts when a service goes down)
B. Sign-in, or an admin screen for adding services
C. Deploying it anywhere other than your own machine
D. None
X. Other (please specify)

[Answer]: A, B, C

## Q4. [product] Who decides what goes into this, and does anyone need updates?

A. I decide, and nobody else needs updates
B. I decide, but others need to be kept informed (say who)
C. Someone else decides (say who)
D. Not identified
X. Other (please specify)

[Answer]: A
