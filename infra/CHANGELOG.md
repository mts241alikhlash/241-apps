# infra

## 0.5.1

### Patch Changes

- 37e599c: Push a class-subject's scores sent to the homeroom teacher straight into the self-hosted RDM: teachers save their RDM account once and press the RDM push button on the final scores page; operators push a whole semester from a new RDM push page. The service logs in to RDM as the teacher, uploads the summative and final-exam templates, checks RDM's report scores against the app, and only then sends them. New permission `assessment-items.rdm-push-all`.

## 0.5.0

### Minor Changes

- 6cc54a0: Run correspondence-service and correspondence-web in production: compose services and migration, gateway routes for correspondence.mts241alikhlash.sch.id, the correspondence upstream, lock pins for 0.1.1, and the correspondence database in backups, provisioning and the pg_hba line.

## 0.4.1

### Patch Changes

- bf812ec: Add Persuratan (correspondence-service and correspondence-web): outgoing letters with numbering, templates, signers and A4 printing, incoming letters with scan archive and dispositions. Identity gains the correspondence permissions, roles and SSO app; hr and student expose directory lookups; the launcher lists the new app; the routing manifest schema accepts it.

## 0.4.0

### Minor Changes

- 313506d: Run finance-service and finance-web in production: compose services and migration, gateway routes for finance.mts241alikhlash.sch.id, the finance upstream, lock pins for 0.1.1, and the finance database in backups, provisioning and the pg_hba line.

## 0.3.0

### Minor Changes

- 24b54b9: Serve the portal on the main domain mts241alikhlash.sch.id. An app pin in the deployment lock may list redirect hosts, which the gateway and the host nginx answer with a permanent redirect to the app's host; the portal redirects portal.mts241alikhlash.sch.id and www.mts241alikhlash.sch.id.

## 0.2.2

### Patch Changes

- 2e4e6ea: Keep more exam-service logs: 5 files of 50 MB each instead of 3 of 10 MB.

## 0.2.1

### Patch Changes

- a36ffac: exam-service gets 768 MB of memory and a 576 MB heap.

## 0.2.0

### Minor Changes

- 8a2f799: Configure the Docker network subnet, the PostgreSQL listener and the firewall from provision.sh, so provisioning no longer needs hand-written pg_hba and ufw rules.

### Patch Changes

- e1d623a: Let the backup shell create each dump file, since pg_dump runs as postgres and the backup tree is root-only.

## 0.1.2

### Patch Changes

- 6f4b325: Connect bootstrap.sh to PostgreSQL over the loopback of the deploy host, since DATABASE_URL carries the address the containers use.

## 0.1.1

### Patch Changes

- 9f616e3: Install a daily database backup timer with provision.sh.
- e0202eb: Write the host nginx site for every app host from provision.sh.
- 08004d2: Add a rehearsal teardown that removes its own images.
- b09cfa9: Create the rehearsal network when it is missing before rendering the gateway config.
- a1c2adc: Add the script that removes the old polyrepo stack from the server.
- e8f3c44: Add a restore script for the old inventory data.
- 63ffb1e: Serve build files under /_app so app routes under /assets work.
