---
'assessment-service': patch
---

The RDM push leaves the manual final score item out of the RDM templates (it made the final-exam template see two final items) and sends a student's manual final score as the report score, after checking RDM's computed score against the app's computed score; it then reads RDM back and fails if the manual score was not kept.
