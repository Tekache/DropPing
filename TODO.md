# DropPing Completion Backlog

## Transfer and security

- [ ] Replace opaque native file transfer with an authenticated local socket transport over Wi-Fi Direct.
  - Use versioned session IDs and capability negotiation.
  - Encrypt control and data frames with an authenticated cipher.
  - Reject malformed, expired, replayed, or cross-session frames.
- [ ] Implement fixed-size chunks with sequence numbers, per-chunk checksums, final-file checksum, atomic assembly, missing-chunk recovery, duplicate handling, and resume offsets.
- [ ] Emit genuine byte-level progress from native code and persist progress across backgrounding and process recreation.
- [ ] Implement pause, resume, retry, reconnect, cancellation, and cleanup for partial files.
- [ ] Implement a persistent queue with ordering, per-peer conflict handling, simultaneous-transfer rules, and session restoration.

## Android lifecycle and notifications

- [ ] Add an Android foreground transfer service with locked-screen operation, battery-conscious lifecycle, service restart handling, and safe stop behavior.
- [ ] Move incoming-offer ownership from `HomeScreen` to an app-level transfer coordinator.
- [ ] Add actionable notifications for accept, reject, view, pause, resume, and retry, with live progress and completion/failure cleanup.

## Pairing and nearby exchange

- [ ] Replace display-only QR with camera scanning, strict payload validation, expiration, one-time tokens, peer confirmation, and secure key bootstrap.
- [ ] Add Android NFC reader/writer handoff for contact exchange, secure pairing, foreground dispatch, and Wi-Fi Direct fallback.
- [ ] Store verified peer identity and keys in secure native storage; make trust revocation and reinstall reset explicit.

## Sharing and files

- [ ] Implement Android `ACTION_SEND` and `ACTION_SEND_MULTIPLE` intake, including cold-start routing and content-URI staging.
- [ ] Add destination routing for photos, videos, audio, documents, downloads, and APK quarantine.
- [ ] Add filename conflict choices: replace, keep both, or rename.
- [ ] Add Android installed-app inventory with name, icon, version, package, and installed APK extraction.
- [ ] Validate APK package/signature metadata, block APKs to iOS, quarantine received APKs, support install-now/install-later, and clean temporary files.

## Recipients and product rules

- [ ] Add multi-recipient selection and independent per-recipient states.
- [ ] Enforce a maximum of 3 recipients for free users and no product-imposed recipient limit for verified Pro users.
- [ ] Add startup Pro entitlement revalidation and revoked/refunded purchase handling.
- [ ] Keep donations separate from Pro entitlement and payment verification.

## Localization and release

- [ ] Replace hardcoded strings with translation dictionaries and immediate runtime switching.
- [ ] Add country-based default language, pluralization, localized dates/file sizes, and RTL support for Arabic.
- [ ] Complete Privacy Policy, Terms, data-safety disclosures, permission rationale, background-service disclosure, and APK security disclosure.
- [ ] Complete adaptive icon, store metadata, EAS production profiles, crash reporting, and release checklist.
- [ ] Validate native builds in EAS and test at least two physical Android devices across supported Android versions and manufacturers.

## Existing completed foundation

- [x] Wi-Fi Direct discovery and basic local transfer foundation.
- [x] Batch selection and batch offer/decision flow.
- [x] Contact-card exchange and Android contacts save.
- [x] Storage check before accepting a batch.
- [x] Quick Settings visibility foundation: Everyone, Contacts, Off.
- [x] Lifetime Pro purchase and server-verification contract foundation.
- [x] Notification preference UI and basic foreground scheduling.
- [x] Device nickname limits and trusted-device management foundation.
