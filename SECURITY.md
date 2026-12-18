# Security and privacy

LeanMath is designed for a trusted local machine and a single operator. The web service has no user authentication. Keep it bound to loopback. The worker has no network and receives a dedicated records mount. Do not mount the Docker socket or the whole home directory into either container.

Treat the Studio process, worker image, Lean toolchain, Mathlib revisions and local filesystem as trusted inputs. Local SHA-256 fingerprints detect mismatched inputs and builds. They cannot establish authorship or protect records against a malicious local writer. Independently check important results using the exported Lean file and the same dependency manifest.

Project JSON and proof records can include sensitive research details and numeric parameters. The proof generator excludes project names and notes. Browser exports follow browser download settings. Desktop synchronization software can replicate the private workspace even when Git ignores it. Deleting a project from the UI does not erase historical records or backups.

Report a suspected vulnerability privately to the repository owner with a minimal synthetic example, affected commit and reproduction steps. Avoid sharing credentials, real research data or unredacted logs. Do not post sensitive details in a public issue.
