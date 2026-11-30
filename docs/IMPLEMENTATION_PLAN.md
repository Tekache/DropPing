# DropPing Completion Plan

## Product boundary

DropPing is an Android-first, local-only nearby-sharing application. Wi-Fi Direct is the Android transport for the first production release. Mobile data, cloud relay, account login, Wi-Fi-password sharing, links, text sharing, and map sharing are out of scope for this release. The protocol must keep a transport-neutral session model so an iOS transport can be added later.

## Architecture

### Session and protocol core

`src/protocol/` owns versioned control messages, transfer-session IDs, recipient IDs, capability negotiation, pairing state, chunk metadata, checksums, pause/resume offsets, retry policy, and conflict rules. Control messages must be authenticated and rejected when they are malformed, expired, replayed, or associated with another session.

### Secure pairing

Pairing creates a short-lived authenticated session key. QR and NFC are bootstrap mechanisms, not independent trust systems. A trusted device stores the verified peer identity and key material in secure native storage. Contact cards and APK metadata must not be sent before pairing succeeds.

### Android native transport

The native layer owns Wi-Fi Direct group lifecycle, a local socket data channel, chunk I/O, checksum verification, byte-progress callbacks, reconnection, foreground-service execution, locked-screen behavior, and actionable notifications. The existing `react-native-wifi-p2p` wrapper remains a discovery/connection fallback only; opaque `sendFile`/`receiveFile` calls cannot satisfy resumable encrypted transfer requirements.

### Application coordinator

A single app-level coordinator owns incoming offers, transfer sessions, queue persistence, background intents, notification actions, and navigation handoff. Screens render coordinator state and issue commands; screens must not be the only owners of incoming transfers.

### File and APK pipeline

Files are classified, validated, staged in an app-private temporary directory, atomically finalized into the configured destination, and cleaned up after completion or failure. Android APKs use a separate capability-gated pipeline for installed-app inventory, extraction, signature/package validation, receive quarantine, install-now, install-later, and cleanup. APK targets are rejected for iOS peers.

## Delivery order

1. Protocol/session model and persistent queue.
2. Authenticated pairing and secure key storage.
3. Native encrypted chunk transport with pause/resume and byte progress.
4. Android foreground service, locked-screen transfer, notification actions, retry, and conflict handling.
5. Destination management and filename conflict resolution.
6. Android share-sheet intake.
7. APK inventory, extraction, quarantine, validation, and installation.
8. NFC contact exchange and QR scanning/pairing.
9. Multi-recipient sending and free/Pro recipient enforcement.
10. Localization, startup Pro revalidation, privacy/store-readiness, and device-matrix release testing.

## Non-negotiable evidence

A feature is complete only when its native implementation exists, its JS API is integrated, TypeScript and Expo export pass, the Android native build passes in EAS or an Android SDK environment, and the behavior is exercised on at least two physical Android devices. UI-only state, a manifest entry without an intake path, or a local boolean is not completion evidence.

## Current environment constraint

This sandbox has no `javac` and no Android SDK, so native compilation and two-device validation cannot be honestly claimed here. Repository-native code can be implemented and statically validated in this environment; EAS/device validation remains a required release gate.
