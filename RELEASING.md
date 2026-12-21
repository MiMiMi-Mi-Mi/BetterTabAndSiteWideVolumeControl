# Release plan for v1.1.0

The unsigned package handed off for Mozilla review has SHA-256
`2f3ae6ff877f10431ecd863a83b060fbbebd1880cd38c0de6b68f02893ac79fe`.
Archive timestamps may change a rebuilt ZIP hash. Compare the individual files against src/.

## Before receiving the signed build

1. Keep src/ unchanged while signing is pending. Keep the repository private until visibility and licensing have been decided.
2. Use the description “Per-tab volume, persistent site rules and optional 300% boost for Firefox. Local storage, no telemetry.”
3. Suggested topics are firefox, webextension, volume-control, audio and privacy.
4. Run the tests and read the privacy and compatibility notes. No release tag or installer is published by the checks workflow.

## When the XPI arrives

1. Run the following from the repository root with Python 3.11+ and Node.js 20+. Supply the actual XPI path.

```sh
node --test tests/*.mjs
python3 scripts/check_package.py /path/to/signed.xpi
```

2. Investigate any mismatch before proceeding. The script compares the exact source payload including the Firefox ID and version. It allows known signing records without authenticating them. Never repackage the signed file.
3. Install the original XPI in a regular Firefox test profile with normal signature enforcement. Check the version and run TESTING.md, including a restart and an actual private window if access is enabled.
4. Update README installation instructions and testing notes to reflect the verified result. Keep the extension payload unchanged. If code changes are required, increment the version and request a new signature.
5. After approval, create a draft release against the reviewed commit, using tag v1.1.0 and releases/v1.1.0.md. Attach the unchanged XPI and its SHA-256 checksum. Confirm the repository visibility, asset names and installation instructions before publishing.
