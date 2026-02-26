# Meteotrack Platform - Claude Code Instructions

## Specyfikacje (docs/spec-team-share/)

- Na koncu kazdej sesji, ktora modyfikuje pliki w `docs/spec-team-share/` lub `docs/`, ZAWSZE commituj zmiany z prefixem `docs:` i pushuj do remote
- Dotyczy wszystkich plikow specyfikacji: master-spec, CRM, IAM, precision-ag, soil-intelligence, farm-management, DDD, kalkulatory itp.
- Commit message w formacie: `docs: <co sie zmienilo>`
- Pliki binarne (docx, xlsx) trzymaj w `docs/kalkulatory/`, markdowny w `docs/spec-team-share/`

## Tech Stack

- **Backend**: GCP + Firebase (Cloud Functions, Firestore, Storage)
- **Web**: React.js + Node.js (TypeScript)
- **Mobile iOS**: Swift (natywny) - NIE React Native
- **Mobile Android**: Kotlin (natywny)
- **Auth**: WorkOS (Magic Link, SSO)
- **AI/Copilot**: Claude API (Anthropic)
- **Payments**: Stripe
- **Communication**: Vonage (voice, WebRTC, WhatsApp, SMS) + SendGrid (email) + FCM (push)
- **AI Voice**: Deepgram Nova-2 (STT) + ElevenLabs Turbo v2.5 (TTS)
- **Notifications**: Google Chat webhooks (NIE Slack!)

## Setup po klonowaniu repo

```bash
# Wlacz git hooks (auto-stage specyfikacji przy commicie)
git config core.hooksPath .githooks
```

## Konwencje

- Conventional commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`
- DDD bounded contexts w `packages/contexts/`
- Testy: vitest
- DI: tsyringe
