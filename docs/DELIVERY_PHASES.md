# DropPing Delivery Phases

DropPing will be delivered in three phases. A phase is complete only when the implementation exists, the project validates, the Android build succeeds, and the relevant behavior is exercised on real devices. A screen or local boolean does not count as completion for a native feature.

## Phase 1 — Reliable secure transfer core

Phase 1 makes the central promise of DropPing real: a nearby Android device can securely transfer files with recoverable state.

It includes the versioned session protocol, authenticated pairing, secure key storage, encrypted framed socket transport over the Wi-Fi Direct connection, fixed-size chunks, checksums, resume offsets, pause/resume, native byte-level progress, cancellation, retry/reconnect, persistent transfer queue, session restoration, storage checks, destination staging, filename conflict policy, simultaneous-transfer locking, foreground-service execution, locked-screen receiving, and actionable transfer notifications.

Phase 1 completion gate: the native Android build passes; two physical Android phones can discover each other, pair, send and receive small and large files, pause/resume, survive screen locking, recover from a temporary disconnect, reject an invalid session, show genuine byte progress, and recover the queue after the app is restarted.

The existing discovery and basic batch UI are reused where safe, but opaque `sendFile`/`receiveFile` calls are not accepted as the production transport.

## Phase 2 — Nearby exchange and Android integrations

Phase 2 adds the nearby workflows around the reliable core: QR scanning and expiring one-time pairing, NFC/touch contact exchange with Wi-Fi Direct fallback, Android share-sheet intake for single and multiple content URIs, multi-recipient sending, per-recipient state, free-user limit of three recipients, unrestricted verified Pro recipient selection, trusted-device cryptographic identity and revocation, Android installed-app inventory, APK extraction, APK validation, APK quarantine, install-now/install-later, and rejection of APK targets on iOS.

Phase 2 completion gate: each workflow is tested on two physical Android devices, including cold-start share-sheet intake, QR expiration, NFC fallback, contact field selection, APK signature/package checks, install permission handling, and independent recipient success/failure.

## Phase 3 — Launch readiness and future-platform preparation

Phase 3 completes localization, country-default language, immediate switching, pluralization, Arabic RTL, localized notifications, startup Pro revalidation, revoked/refunded purchase handling, privacy and data-safety documents, permission disclosures, background-service disclosures, APK security disclosures, store metadata, production EAS profiles, crash reporting, adaptive icons, privacy/terms screens, and the cross-platform protocol boundary needed for a later iOS transport.

Phase 3 completion gate: production Android EAS build, Play internal testing, privacy/store review materials, supported-device test matrix, recovery checklist, and no UI claim that is not backed by a tested implementation.

## Current status

The project currently has the existing basic Wi-Fi Direct and batch/contact foundation plus the initial versioned protocol contract. Phase 1 is not complete yet because the native encrypted resumable transport, foreground service, queue integration, and two-device evidence are still outstanding. The sandbox currently lacks `javac`, Android SDK, and `adb`; those are build/test gates, not reasons to invent a completion claim.
