# Release verification

Version 1.1.0 uses the original signed XPI in releases/. The submitted unsigned ZIP had SHA-256 `2f3ae6ff877f10431ecd863a83b060fbbebd1880cd38c0de6b68f02893ac79fe`.

From the repository root with Node.js 20+ and Python 3.11+, run

```sh
node --test tests/*.mjs
(cd releases && sha256sum -c SHA256SUMS)
python3 scripts/check_package.py releases/BetterTabAndSiteWideVolumeControl-1.1.0.xpi
```

The checker compares the payload against src/ and allows the observed manifest formatting and known Mozilla signature file names. Firefox verifies the actual signature. See [Testing](TESTING.md) for the installation and restart checks.

For future releases, update the version before submitting the ZIP to Mozilla. Keep the payload unchanged during review. Repeat the checks with the returned XPI, then attach the original file and checksum to a new versioned GitHub release. Never repackage the signed file or overwrite an existing version.
