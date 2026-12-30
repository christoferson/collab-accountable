# Intent Statement: Accountable Status

## Problem Statement

The Accountable suite needs a status page that checks each service's address every minute, records whether it responded and how fast, and tracks incidents that open when a service stops responding and close when it comes back. [desc]

## Target Customer

The team that runs the Accountable apps, watching for problems. [Q1]

## Success Metrics

- The page runs locally and shows 90 days of history. [Q2]
- Stopping Accountable opens an incident, and starting it again closes that incident. [Q2]

## Initiative Trigger

The request states no trigger for the work beyond asking for the status page to be built. [desc]

## Initial Scope Signal

- Workflow-selected scope: `poc` (workflow-selected). [scope]
- In: one service to start, Accountable, running locally from `../accountable`; per service, 90 daily uptime bars, a response-time chart and an incident list; 90 days of sample history in a new database; a polished page following the brand skill; the stack in `docs/TECH_STACK.md`. [desc]
- Constraint: Accountable's code is read, not copied or changed. [desc]
- Out of this first version: notifications, sign-in or an admin screen, and deployment beyond the local machine. [Q3]

## Assumptions & Open Questions

None.
