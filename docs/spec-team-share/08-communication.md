# #57 Communication & Contact Center - Specyfikacja szczegolowa

> **Status**: DRAFT - DDD v1.0 - 2026-02-23
> **Priorytet**: P1 - Wewnetrzne narzedzie komunikacji wielokanalowej
> **Zrodlo prawdy**: Ten plik + `master-spec.md` + `06-crm.md` (integracja) + analiza kodu `@meteotrack/ctx-communication`
> **Bounded Context**: `communication` (`packages/contexts/communication/`)
> **Platforma**: Web only (panel wewnetrzny) + webhooks (Vonage, Firestore triggers)
> **Uzytkownicy**: Pracownicy Meteotrack (@getmeteotrack.com) - narzedzie wewnetrzne
> **Powiazane aplikacje**: #56 Sales Calls Analyzer, #57 Contact Center, #59 Campaign Manager

---

## Spis tresci

1. [Zakres modulu](#1-zakres-modulu)
2. [Model domenowy](#2-model-domenowy)
3. [Use Cases](#3-use-cases)
4. [API Endpoints (Cloud Functions)](#4-api-endpoints-cloud-functions)
5. [Domain Events](#5-domain-events)
6. [Infrastructure — Anti-Corruption Layer (ACL)](#6-infrastructure--anti-corruption-layer-acl)
7. [Struktura danych Firestore](#7-struktura-danych-firestore)
8. [Integracja z innymi kontekstami](#8-integracja-z-innymi-kontekstami)
9. [Vonage Webhook Processing](#9-vonage-webhook-processing)
10. [Auto-Chain Post-Call Pipeline](#10-auto-chain-post-call-pipeline)
11. [Agronomist Cockpit (Panel Agenta)](#11-agronomist-cockpit-panel-agenta)
12. [Real-Time Voice Pipeline](#12-real-time-voice-pipeline)
13. [AI Coaching podczas rozmowy](#13-ai-coaching-podczas-rozmowy)
14. [Cold Outreach Flow](#14-cold-outreach-flow)
15. [Workflow Builder i Campaign Automation](#15-workflow-builder-i-campaign-automation)
16. [Context-Driven Communication](#16-context-driven-communication)
17. [AI Agronomist (DO OSOBNEJ DYSKUSJI)](#17-ai-agronomist-do-osobnej-dyskusji)
18. [Analiza kosztow operacyjnych (OpEx)](#18-analiza-kosztow-operacyjnych-opex)
19. [Status implementacji](#19-status-implementacji)
20. [Testy](#20-testy)
21. [Zaleznosci](#21-zaleznosci)
22. [TODO (Techniczne)](#22-todo-techniczne)

---

## 1. Zakres modulu

Communication Context to **wewnetrzny bounded context obslugujacy cala komunikacje wielokanalowa** (voice, SMS, WhatsApp, email) z wbudowanym przetwarzaniem glosu AI, analiza sentymentu i automatyzacja workflow. Jest to centralny hub komunikacyjny dla calej platformy Meteotrack.

Modul odpowiada za:

- Obsluge konwersacji wielokanalowych (WhatsApp, SMS, email)
- Wysylanie i odbieranie wiadomosci z routing do odpowiednich kanalow
- Zarzadzanie szablonami wiadomosci
- Obsluge rozmow telefonicznych (Vonage Voice API)
- Nagrywanie, transkrypcje i analize sentymentu rozmow (Deepgram + Claude AI)
- Zarzadzanie statusem agentow (dostepnosc, zajetosc)
- Automatyczny pipeline post-call (nagranie -> transkrypcja -> analiza AI)
- Webhookowe przetwarzanie eventow z Vonage
- (przyszle) Workflow builder i kampanie no-code
- (przyszle) WebRTC browser phone i real-time voice pipeline
- (przyszle) AI Voice Agent do cold outreach

### Granica odpowiedzialnosci

| Odpowiada Communication (#57) | Odpowiada inny kontekst |
|-------------------------------|------------------------|
| Konwersacje wielokanalowe (WhatsApp, SMS, email) | Kontakty i firmy (CRM #48) |
| Wysylanie/odbieranie wiadomosci | Pipeline sprzedazowy i deale (CRM #48) |
| Szablony wiadomosci | Oferty i cenniki (CRM #48) |
| Rozmowy telefoniczne (Vonage Voice) | Konta uzytkownikow (IAM #10) |
| Nagrywanie i transkrypcja | Dane glebowe (soil-intelligence) |
| Analiza sentymentu (Claude AI) | Dane satelitarne NDVI (precision-ag) |
| Status agentow (dostepnosc) | Dane pogodowe (farm-management) |
| Vonage webhook processing | Faktury i platnosci (billing) |
| Auto-chain pipeline (transcribe -> analyze) | Powiadomienia systemowe |
| Workflow builder i kampanie (przyszle) | CRM dostarcza dane kontaktow/leadow |

### Powiazane aplikacje z katalogu

| # | Aplikacja | Rola w Communication Context |
|---|-----------|------------------------------|
| 56 | Sales Calls Analyzer | Analityka rozmow sprzedazowych — korzysta z CallSession, sentymentu i transkrypcji |
| 57 | Contact Center | Glowna aplikacja — panel agenta, dialer, konwersacje |
| 59 | Campaign Manager | Kampanie cold outreach — workflow builder, segmentacja, automatyzacja |

---

## 2. Model domenowy

### 2.1 Aggregate Roots (5)

#### 2.1.1 Conversation (Konwersacja)

Reprezentuje konwersacje wielokanalowa z kontaktem — moze byc prowadzona przez WhatsApp, SMS lub email.

```typescript
interface ConversationProps {
  readonly contactId: ContactId;
  readonly contactName: string;
  readonly contactPhone: string;
  readonly channel: Channel;                // 'whatsapp' | 'sms' | 'email'
  readonly status: ConversationStatus;      // 'active' | 'archived' | 'closed'
  readonly lastMessageAt: Timestamp | null;
  readonly lastMessagePreview: string | null;
  readonly unreadCount: number;
  readonly assignedTo: UserId | null;
  readonly tags: string[];
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}
```

**Komendy**:
- `create()` — utworzenie nowej konwersacji (factory method)
- `reconstitute()` — odtworzenie z persystencji
- `recordOutboundMessage(preview)` — rejestracja wiadomosci wychodzacej (preview do 100 znakow)
- `recordInboundMessage(preview)` — rejestracja wiadomosci przychodzacej (incrementuje unreadCount)
- `markRead()` — oznaczenie jako przeczytana (unreadCount = 0)
- `assignTo(userId)` — przypisanie do agenta
- `close()` — zamkniecie konwersacji
- `archive()` — archiwizacja konwersacji
- `addTag(tag)` — dodanie tagu (idempotentne)

**Eventy**: `communication.conversation.created`, `communication.conversation.closed`, `communication.conversation.archived`

---

#### 2.1.2 Message (Wiadomosc)

Reprezentuje pojedyncza wiadomosc w konwersacji — moze byc wyslana przez staff, kontakt lub system.

```typescript
interface MessageProps {
  readonly conversationId: ConversationId;
  readonly direction: MessageDirection;     // 'inbound' | 'outbound'
  readonly channel: Channel;                // 'whatsapp' | 'sms' | 'email'
  readonly body: string;
  readonly mediaUrl: string | null;
  readonly status: MessageStatus;           // 'pending' | 'sent' | 'delivered' | 'read' | 'failed'
  readonly senderType: SenderType;          // 'staff' | 'contact' | 'system'
  readonly senderId: UserId | null;
  readonly externalMessageId: string | null;
  readonly sentAt: Timestamp | null;
  readonly deliveredAt: Timestamp | null;
  readonly readAt: Timestamp | null;
  readonly createdAt: Timestamp;
}
```

**Komendy**:
- `createOutbound()` — factory: nowa wiadomosc wychodząca (status: pending, senderType: staff)
- `createInbound()` — factory: nowa wiadomosc przychodząca (status: delivered, senderType: contact)
- `reconstitute()` — odtworzenie z persystencji
- `markSent(externalMessageId?)` — oznaczenie jako wyslana (po potwierdzeniu z gateway)
- `markDelivered()` — oznaczenie jako doreczona
- `markFailed()` — oznaczenie jako nieudana

**Eventy**: `communication.message.sent`, `communication.message.received`, `communication.message.delivered`, `communication.message.read`, `communication.message.failed`

---

#### 2.1.3 CallSession (Sesja rozmowy)

Reprezentuje sesje rozmowy telefonicznej — od inicjacji przez Vonage Voice API, przez nagranie, transkrypcje az po analize sentymentu AI.

```typescript
interface CallSessionProps {
  readonly contactId: ContactId;
  readonly contactName: string;
  readonly contactPhone: string;
  readonly direction: CallDirection;        // 'inbound' | 'outbound'
  readonly status: CallStatus;              // 'ringing' | 'in_progress' | 'completed' | 'failed' | 'missed'
  readonly durationSeconds: number | null;
  readonly recordingUrl: string | null;
  readonly transcriptText: string | null;
  readonly sentimentScore: number | null;   // 0-100
  readonly sentimentLabel: SentimentLabel | null;  // 'positive' | 'neutral' | 'negative'
  readonly aiCoachingNotes: string | null;
  readonly assignedTo: UserId;
  readonly vonageSessionId: string | null;
  readonly startedAt: Timestamp;
  readonly endedAt: Timestamp | null;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}
```

**Komendy**:
- `create()` — factory: nowa sesja rozmowy (status: ringing)
- `reconstitute()` — odtworzenie z persystencji
- `start()` — rozmowa odebrana (ringing -> in_progress)
- `complete(recordingUrl, durationSeconds)` — rozmowa zakonczona z nagraniem
- `fail()` — rozmowa nieudana (busy, cancelled, rejected)
- `miss()` — rozmowa nieodebrana (timeout, unanswered)
- `transcribe(text)` — zapisanie transkrypcji
- `analyzeSentiment(score, label, coachingNotes)` — zapisanie wyniku analizy AI
- `setVonageSessionId(id)` — ustawienie ID sesji Vonage (po utworzeniu polaczenia)

**Eventy**: `communication.call.initiated`, `communication.call.started`, `communication.call.completed`, `communication.call.failed`, `communication.call.missed`, `communication.call.transcribed`, `communication.call.sentiment_analyzed`

---

#### 2.1.4 AgentStatus (Status agenta)

Reprezentuje biezacy status dostepnosci agenta (pracownika Meteotrack) w contact center. Klucz: UserId.

```typescript
interface AgentStatusProps {
  readonly status: AgentAvailability;       // 'available' | 'busy' | 'away' | 'offline'
  readonly currentCallSessionId: CallSessionId | null;
  readonly dailyCallCount: number;
  readonly dailyTalkTimeSeconds: number;
  readonly lastActivityAt: Timestamp;
}
```

**Komendy**:
- `create(userId)` — factory: nowy agent (status: offline)
- `reconstitute()` — odtworzenie z persystencji
- `goAvailable()` — agent dostepny
- `goBusy(callSessionId)` — agent zajety rozmowa
- `goAway()` — agent chwilowo niedostepny
- `goOffline()` — agent offline
- `recordCallCompleted(durationSeconds)` — aktualizacja statystyk dziennych (callCount++, talkTime+=duration)

**Eventy**: `communication.agent.status_changed`

---

#### 2.1.5 Template (Szablon wiadomosci)

Reprezentuje szablon wiadomosci wielokrotnego uzytku — uzywan do szybkiego wysylania typowych wiadomosci przez agentow.

```typescript
interface TemplateProps {
  readonly name: string;
  readonly channel: Channel;                // 'whatsapp' | 'sms' | 'email'
  readonly body: string;
  readonly variables: string[];             // np. ['{firstName}', '{farmName}']
  readonly category: TemplateCategory;      // 'follow_up' | 'welcome' | 'appointment' | 'custom'
  readonly isActive: boolean;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}
```

**Komendy**:
- `create()` — factory: nowy szablon (isActive: true, category defaults to 'custom')
- `reconstitute()` — odtworzenie z persystencji
- `update(params)` — aktualizacja nazwy, body, zmiennych, kategorii
- `deactivate()` — dezaktywacja szablonu
- `activate()` — reaktywacja szablonu

---

### 2.2 Value Objects

| Value Object | Typ | Wartosci |
|-------------|-----|---------|
| `Channel` | string literal union | `'whatsapp'` \| `'sms'` \| `'email'` |
| `MessageDirection` | string literal union | `'inbound'` \| `'outbound'` |
| `SenderType` | string literal union | `'staff'` \| `'contact'` \| `'system'` |
| `ConversationStatus` | string literal union | `'active'` \| `'archived'` \| `'closed'` |
| `MessageStatus` | string literal union | `'pending'` \| `'sent'` \| `'delivered'` \| `'read'` \| `'failed'` |
| `TemplateCategory` | string literal union | `'follow_up'` \| `'welcome'` \| `'appointment'` \| `'custom'` |
| `CallDirection` | string literal union | `'inbound'` \| `'outbound'` |
| `CallStatus` | string literal union | `'ringing'` \| `'in_progress'` \| `'completed'` \| `'failed'` \| `'missed'` |
| `SentimentLabel` | string literal union | `'positive'` \| `'neutral'` \| `'negative'` |
| `AgentAvailability` | string literal union | `'available'` \| `'busy'` \| `'away'` \| `'offline'` |

Wszystkie value objects zdefiniowane w `src/domain/value-objects/index.ts`.

---

### 2.3 Domain Errors

| Error | Kod | Opis |
|-------|-----|------|
| `CommunicationError` | (base) | Bazowy blad domenowy kontekstu Communication |
| `ConversationNotFoundError` | `CONVERSATION_NOT_FOUND` | Konwersacja o podanym ID nie istnieje |
| `MessageNotFoundError` | `MESSAGE_NOT_FOUND` | Wiadomosc o podanym ID nie istnieje |
| `TemplateNotFoundError` | `TEMPLATE_NOT_FOUND` | Szablon o podanym ID nie istnieje |
| `ChannelUnavailableError` | `CHANNEL_UNAVAILABLE` | Kanal komunikacyjny niedostepny |
| `ConversationClosedError` | `CONVERSATION_CLOSED` | Konwersacja zamknieta — nie mozna wysylac wiadomosci |
| `CallSessionNotFoundError` | `CALL_SESSION_NOT_FOUND` | Sesja rozmowy o podanym ID nie istnieje |
| `CallAlreadyInProgressError` | `CALL_ALREADY_IN_PROGRESS` | Agent ma juz aktywna rozmowe |
| `AgentNotAvailableError` | `AGENT_NOT_AVAILABLE` | Agent niedostepny |
| `VoiceGatewayError` | `VOICE_GATEWAY_ERROR` | Blad komunikacji z Vonage Voice API |

Wszystkie errory dziedzicza po `DomainError` z `@meteotrack/shared-kernel`.

---

## 3. Use Cases

### 3.1 Commands (mutacje)

#### Phase 1 — Messaging

| # | Command | Aggregate | Input | Output | Opis |
|---|---------|-----------|-------|--------|------|
| C1 | CreateConversation | Conversation | `{contactId, contactName, contactPhone, channel, assignedTo?, tags?}` | `{conversationId}` | Utworzenie nowej konwersacji |
| C2 | SendMessage | Message + Conversation | `{conversationId, body, mediaUrl?, senderId}` | `{messageId}` | Wyslanie wiadomosci w konwersacji |
| C3 | CreateTemplate | Template | `{name, channel, body, variables?, category?}` | `{templateId}` | Utworzenie szablonu wiadomosci |
| C4 | ArchiveConversation | Conversation | `{conversationId}` | void | Archiwizacja konwersacji |

#### Phase 2 — Voice

| # | Command | Aggregate | Input | Output | Opis |
|---|---------|-----------|-------|--------|------|
| C5 | InitiateCall | CallSession + AgentStatus | `{contactId, contactName, contactPhone, callbackBaseUrl, agentId}` | `{callSessionId}` | Inicjacja rozmowy przez Vonage Voice |
| C6 | CompleteCall | CallSession | `{callSessionId, durationSeconds, recordingUrl?}` | void | Zakonczenie rozmowy |
| C7 | TranscribeCall | CallSession | `{callSessionId}` | void | Transkrypcja nagrania przez SttProvider |
| C8 | AnalyzeCallSentiment | CallSession | `{callSessionId}` | void | Analiza sentymentu przez SentimentAnalyzer |
| C9 | UpdateAgentStatus | AgentStatus | `{agentId, status: 'available' \| 'away' \| 'offline'}` | void | Zmiana statusu agenta |

### 3.2 Queries (odczyty)

| # | Query | Input | Output | Opis |
|---|-------|-------|--------|------|
| Q1 | ListConversations | `{assignedTo?, channel?, status?, search?, limit?, offset?}` | `{conversations[], total}` | Lista konwersacji z filtrowaniem |
| Q2 | GetConversation | `{conversationId, messageLimit?}` | `{conversation, messages[]}` | Szczegoly konwersacji z wiadomosciami |
| Q3 | ListTemplates | `{channel?, activeOnly?}` | `{templates[]}` | Lista szablonow |
| Q4 | ListCallSessions | `{contactId?, agentId?, limit?, offset?}` | `{sessions[], total}` | Lista sesji rozmow |
| Q5 | GetCallSession | `{callSessionId}` | CallSessionDto | Szczegoly sesji rozmowy |
| Q6 | ListAgentStatuses | `{}` | `{agents[]}` | Lista statusow agentow |

---

## 4. API Endpoints (Cloud Functions)

Wszystkie endpointy to **onCall** Cloud Functions (z wyjatkiem webhook — onRequest). Wszystkie wymagaja autentykacji staff-only (`@getmeteotrack.com`), z wyjatkiem `commVonageWebhook` (publiczny endpoint dla Vonage). Region: `europe-west1`.

### 4.1 Conversation (5 endpointow)

```
commCreateConversation      -> CreateConversation
commSendMessage             -> SendMessage
commListConversations       -> ListConversations
commGetConversation         -> GetConversation
commArchiveConversation     -> ArchiveConversation
```

### 4.2 Template (2 endpointy)

```
commCreateTemplate          -> CreateTemplate
commListTemplates           -> ListTemplates
```

### 4.3 Voice / Call (6 endpointow)

```
commInitiateCall            -> InitiateCall
commCompleteCall            -> CompleteCall
commTranscribeCall          -> TranscribeCall
commAnalyzeCallSentiment    -> AnalyzeCallSentiment
commListCallSessions        -> ListCallSessions
commGetCallSession          -> GetCallSession
```

### 4.4 Agent (2 endpointy)

```
commUpdateAgentStatus       -> UpdateAgentStatus
commListAgentStatuses       -> ListAgentStatuses
```

### 4.5 Webhook i Triggers (3 endpointy)

```
commVonageWebhook           -> onRequest HTTP (Vonage call events, odpowiada 200 natychmiast, przetwarza async)
commOnCallCompleted         -> onDocumentCreated (Firestore trigger na domain_events, auto-transcribe)
commOnCallTranscribed       -> onDocumentCreated (Firestore trigger na domain_events, auto-analyze sentiment)
```

**Lacznie**: 18 Cloud Functions

### 4.6 Secrets (wymagane w runtime)

| Secret | Uzycie | Status |
|--------|--------|--------|
| `VONAGE_API_KEY` | Voice + Messages API auth | Wymagany dla realnych adapterow |
| `VONAGE_API_SECRET` | Voice + Messages API auth | Wymagany dla realnych adapterow |
| `VONAGE_APPLICATION_ID` | Voice API (NCCO routing) | Wymagany dla voice |
| `VONAGE_FROM_NUMBER` | Numer nadawczy (voice + SMS) | **BRAK** — blokuje deploy |
| `ANTHROPIC_API_KEY` | Claude Haiku (sentiment analysis) | Opcjonalny (fallback: stub) |

**UWAGA**: Wszystkie 18 Cloud Functions sa aktualnie **wylaczone w api-gateway** ze wzgledu na brak sekretu `VONAGE_FROM_NUMBER`.

---

## 5. Domain Events

Wszystkie eventy publikowane do wspolnej kolekcji `domain_events` z `_context: 'communication'`.

| # | Event | Emitowany przez | Opis | Konsumenci |
|---|-------|----------------|------|------------|
| 1 | `communication.conversation.created` | Conversation | Nowa konwersacja | CRM (Activity log) |
| 2 | `communication.conversation.closed` | Conversation | Konwersacja zamknieta | CRM (Activity log) |
| 3 | `communication.conversation.archived` | Conversation | Konwersacja zarchiwizowana | Analytics |
| 4 | `communication.message.sent` | Message | Wiadomosc wyslana | CRM (Activity log) |
| 5 | `communication.message.received` | Message | Wiadomosc odebrana | CRM (tworzenie Activity) |
| 6 | `communication.message.delivered` | Message | Wiadomosc doreczona | Status tracking |
| 7 | `communication.message.read` | Message | Wiadomosc przeczytana | Status tracking |
| 8 | `communication.message.failed` | Message | Wyslanie nieudane | Alert, retry logic |
| 9 | `communication.call.initiated` | CallSession | Rozmowa zainicjowana | AgentStatus (goBusy) |
| 10 | `communication.call.started` | CallSession | Rozmowa odebrana | UI update |
| 11 | `communication.call.completed` | CallSession | Rozmowa zakonczona | **commOnCallCompleted** (auto-transcribe), CRM bridge |
| 12 | `communication.call.failed` | CallSession | Rozmowa nieudana | AgentStatus (goAvailable), CRM bridge |
| 13 | `communication.call.missed` | CallSession | Rozmowa nieodebrana | Retry queue, CRM bridge |
| 14 | `communication.call.transcribed` | CallSession | Transkrypcja gotowa | **commOnCallTranscribed** (auto-sentiment), CRM bridge |
| 15 | `communication.call.sentiment_analyzed` | CallSession | Analiza sentymentu gotowa | CRM bridge (update Activity) |
| 16 | `communication.agent.status_changed` | AgentStatus | Zmiana statusu agenta | UI update, routing |

**Lacznie**: 16 unikalnych typow eventow.

### Format eventu w Firestore

```typescript
interface DomainEvent {
  eventId: string;           // crypto.randomUUID()
  eventType: string;         // np. 'communication.call.completed'
  aggregateId: string;       // ID agregatu zrodlowego
  aggregateType: string;     // np. 'CallSession'
  occurredOn: string;        // ISO 8601 string
  occurredAt: Timestamp;     // Firestore Timestamp
  version: number;           // 1
  _context: 'communication'; // identyfikator bounded context
  _publishedAt: string;      // ISO string — ustawiony przez EventPublisher
  // ... dodatkowe pola specyficzne dla typu eventu
}
```

---

## 6. Infrastructure — Anti-Corruption Layer (ACL)

### 6.1 Porty (driven interfaces)

#### Repozytoria

| Port | Metody |
|------|--------|
| `ConversationRepository` | `save()`, `findById()`, `search(filters, limit, offset)`, `findByContactAndChannel()` |
| `MessageRepository` | `save()`, `findById(conversationId, messageId)`, `listByConversation(conversationId, limit, offset)` |
| `TemplateRepository` | `save()`, `findById()`, `listByChannel(channel, activeOnly)` |
| `CallSessionRepository` | `save()`, `findById()`, `findByVonageSessionId()`, `listByContact()`, `listByAgent()`, `listRecent()` |
| `AgentStatusRepository` | `save()`, `findByUserId()`, `listOnline()` |

#### Gateways

```typescript
interface MessagingGateway {
  send(request: {
    to: string;
    channel: Channel;
    body: string;
    mediaUrl?: string | null;
  }): Promise<{ externalMessageId: string; success: boolean }>;
}

interface VoiceGateway {
  initiateCall(to: string, from: string, callbackUrl: string): Promise<{
    vonageSessionId: string;
    success: boolean;
  }>;
  endCall(sessionId: string): Promise<void>;
  getRecordingUrl(sessionId: string): Promise<string | null>;
}

interface SttProvider {
  transcribe(audioUrl: string, language: string): Promise<string>;
}

interface TtsProvider {
  synthesize(text: string, voiceId: string): Promise<Buffer>;
}

interface SentimentAnalyzer {
  analyze(transcript: string, context?: {
    contactName?: string;
    direction?: string;
  }): Promise<{
    score: number;           // 0-100
    label: SentimentLabel;   // 'positive' | 'neutral' | 'negative'
    coachingNotes: string;
    summary: string;
  }>;
}
```

### 6.2 Adaptery (produkcyjne + stub)

| Port | Production Adapter | Stub Adapter | Uwagi |
|------|-------------------|--------------|-------|
| `MessagingGateway` | `VonageMessagesAdapter` | `StubMessagingGateway` | api.nexmo.com/v1/messages, WhatsApp + SMS |
| `VoiceGateway` | `VonageVoiceAdapter` | `StubVoiceGateway` | api.nexmo.com/v1/calls, NCCO z record + connect |
| `SttProvider` | `DeepgramSttAdapter` | `StubSttProvider` | api.deepgram.com, nova-2, language=pl, diarize=true |
| `TtsProvider` | `ElevenLabsTtsAdapter` | `StubTtsProvider` | api.elevenlabs.io, eleven_turbo_v2_5, pcm_16000 |
| `SentimentAnalyzer` | `ClaudeSentimentAdapter` | `StubSentimentAnalyzer` | claude-haiku-4-5-20251001, polski prompt agro-sales |

### 6.3 ClaudeSentimentAdapter — szczegoly

Adapter uzywa modelu `claude-haiku-4-5-20251001` z dedykowanym system promptem po polsku, zorientowanym na rozmowy sprzedazowe w branzy agro-tech:

```
Jestes ekspertem analizy rozmow sprzedazowych w branzy rolniczej
(agro-tech, precision agriculture).
Analizujesz transkrypcje rozmow telefonicznych miedzy opiekunami
klienta a rolnikami.
```

Ocenia na podstawie: zadowolenie klienta, sygnaly zakupowe, jakosc obslugi, szanse upsellingu, obiekcje i ich obsluge, ton i emocje. Odpowiedz: JSON z `score`, `label`, `coachingNotes`, `summary`.

### 6.4 Container DI (tsyringe)

```typescript
function createRequestContainer(db: Firestore) {
  // Child container per request
  // Repozytoria: zawsze Firestore
  // Vonage Voice: real jesli VONAGE_API_KEY + SECRET + APP_ID + FROM_NUMBER, else Stub
  // Vonage Messages: real jesli VONAGE_API_KEY + SECRET, else Stub
  // SentimentAnalyzer: real (Claude) jesli ANTHROPIC_API_KEY, else Stub
  // SttProvider: zawsze Stub (TODO: conditional na DEEPGRAM_API_KEY)
  // TtsProvider: zawsze Stub (TODO: conditional na ELEVENLABS_API_KEY)
  // EventPublisher: zawsze FirestoreEventPublisher
}
```

Tokeny DI zdefiniowane w `src/composition/tokens.ts`:

```typescript
const TOKENS = {
  ConversationRepository: Symbol.for('ConversationRepository'),
  MessageRepository: Symbol.for('MessageRepository'),
  TemplateRepository: Symbol.for('TemplateRepository'),
  CallSessionRepository: Symbol.for('CallSessionRepository'),
  AgentStatusRepository: Symbol.for('AgentStatusRepository'),
  MessagingGateway: Symbol.for('MessagingGateway'),
  VoiceGateway: Symbol.for('VoiceGateway'),
  SttProvider: Symbol.for('SttProvider'),
  TtsProvider: Symbol.for('TtsProvider'),
  SentimentAnalyzer: Symbol.for('SentimentAnalyzer'),
  EventPublisher: Symbol.for('EventPublisher'),
  Database: Symbol.for('Database'),
};
```

---

## 7. Struktura danych Firestore

```
communication/
  data/
    conversations/{conversationId}
      - contactId, contactName, contactPhone
      - channel: 'whatsapp' | 'sms' | 'email'
      - status: 'active' | 'archived' | 'closed'
      - lastMessageAt, lastMessagePreview, unreadCount
      - assignedTo, tags[]
      - createdAt, updatedAt

      messages/{messageId}                  (subcollection)
        - conversationId, direction, channel, body, mediaUrl
        - status: 'pending' | 'sent' | 'delivered' | 'read' | 'failed'
        - senderType, senderId, externalMessageId
        - sentAt, deliveredAt, readAt, createdAt

    templates/{templateId}
      - name, channel, body, variables[], category
      - isActive, createdAt, updatedAt

    call_sessions/{callSessionId}
      - contactId, contactName, contactPhone
      - direction, status, durationSeconds
      - recordingUrl, transcriptText
      - sentimentScore, sentimentLabel, aiCoachingNotes
      - assignedTo, vonageSessionId
      - startedAt, endedAt, createdAt, updatedAt

    agent_statuses/{userId}
      - status: 'available' | 'busy' | 'away' | 'offline'
      - currentCallSessionId
      - dailyCallCount, dailyTalkTimeSeconds
      - lastActivityAt

domain_events/{eventId}                     (shared cross-context)
  - eventId, eventType, aggregateId, aggregateType
  - occurredOn, occurredAt, version
  - _context: 'communication'
  - _publishedAt: ISO string
  - ...dodatkowe pola per event type
```

### Indeksy Firestore (wymagane)

```json
{
  "indexes": [
    {
      "collectionGroup": "conversations",
      "fields": [
        { "fieldPath": "assignedTo", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "updatedAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "conversations",
      "fields": [
        { "fieldPath": "channel", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "lastMessageAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "call_sessions",
      "fields": [
        { "fieldPath": "contactId", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "call_sessions",
      "fields": [
        { "fieldPath": "assignedTo", "order": "ASCENDING" },
        { "fieldPath": "createdAt", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "call_sessions",
      "fields": [
        { "fieldPath": "vonageSessionId", "order": "ASCENDING" }
      ]
    },
    {
      "collectionGroup": "domain_events",
      "fields": [
        { "fieldPath": "_context", "order": "ASCENDING" },
        { "fieldPath": "eventType", "order": "ASCENDING" },
        { "fieldPath": "occurredAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

---

## 8. Integracja z innymi kontekstami

### 8.1 Communication -> CRM (outbound events)

CRM subskrybuje eventy Communication przez Firestore trigger `crmOnCommunicationEvent` (plik: `packages/contexts/crm/src/infrastructure/http/onCommunicationEvent.ts`).

| Event | Reakcja w CRM | Handler | Status |
|-------|---------------|---------|--------|
| `communication.call.completed` | Tworzy Activity (type: `voice_call`) z recordingUrl, duration, direction | `RecordCallActivityHandler` | DONE (Phase 3) |
| `communication.call.transcribed` | Aktualizuje Activity: transcriptText | `UpdateActivityTranscriptHandler` | DONE (Phase 3) |
| `communication.call.sentiment_analyzed` | Aktualizuje Activity: sentimentScore, sentimentLabel, aiCoachingNotes. Aktualizuje Contact: averageSentimentScore | `UpdateActivitySentimentHandler` | DONE (Phase 3) |
| `communication.message.received` | Tworzy Activity (type: `whatsapp` / `sms_conversation`) | (stub — loguje info) | STUB |
| (planowane) `communication.campaign.contact_reached` | Aktualizuje Lead/Contact: lastInteractionAt | — | NOT STARTED |

### 8.2 CRM -> Communication (inbound events — planowane)

Communication powinien subskrybowac eventy CRM (planowane):

| Event z CRM | Reakcja w Communication | Status |
|-------------|------------------------|--------|
| `crm.quote.sent` | Wyslij email z oferta via SendGrid | NOT STARTED |
| `crm.deal.stage_moved` do "Oferta" | Auto-WhatsApp follow-up (Vonage Messages) | NOT STARTED |
| `crm.quote.sent` | Zaplanuj follow-up call za 3 dni | NOT STARTED |
| `crm.lead.created` (z kampanii) | Dodaj do kolejki outreach | NOT STARTED |
| `crm.contact.communication_prefs_updated` | Aktualizuj routing rules | NOT STARTED |

### 8.3 Click-to-Call (synchroniczne)

CRM frontend wywoluje Cloud Functions z Communication context bezposrednio:

| Trigger w CRM UI | Cloud Function | Opis | Status |
|-------------------|---------------|------|--------|
| Agent klika "Zadzwon" na kontakcie | `commInitiateCall` | Vonage inicjuje polaczenie | DONE (Phase 3 - UI) |
| Agent klika "WhatsApp" na kontakcie | `commCreateConversation` (channel: whatsapp) | Otwiera konwersacje WhatsApp | DONE (Phase 3 - UI) |
| Agent klika "Zadzwon" na mapie dzialki | `commInitiateCall` (z plotId -> lookup kontaktu) | Vonage dzwoni do wlasciciela | NOT STARTED |

### 8.4 Communication -> Inne konteksty (planowane)

| Kontekst docelowy | Mechanizm | Opis | Status |
|-------------------|-----------|------|--------|
| farm-management | Event subscription | Alerty pogodowe trigger auto-WhatsApp | NOT STARTED |
| soil-intelligence | Event subscription | Wyniki badan trigger powiadomienie | NOT STARTED |
| precision-ag | Event subscription | Alert NDVI trigger powiadomienie | NOT STARTED |

---

## 9. Vonage Webhook Processing

### Wzorzec fire-and-forget

```
Vonage POST  ─────────>  commVonageWebhook (onRequest)
                              │
                              ├── Respond 200 natychmiast
                              │
                              └── processVonageEvent() (async, fire-and-forget)
                                    │
                                    ├── Lookup CallSession by vonageSessionId
                                    │
                                    ├── Map Vonage status -> aggregate command:
                                    │     answered     -> session.start()
                                    │     completed    -> session.complete(recordingUrl, duration)
                                    │     failed       -> session.fail()
                                    │     busy         -> session.fail()
                                    │     cancelled    -> session.fail()
                                    │     rejected     -> session.fail()
                                    │     timeout      -> session.miss()
                                    │     unanswered   -> session.miss()
                                    │
                                    ├── callSessionRepo.save(session)
                                    │
                                    └── eventPublisher.publishMany(session.clearDomainEvents())
```

### Format Vonage Event

```typescript
interface VonageEvent {
  uuid?: string;          // Vonage session ID
  status?: string;        // 'answered' | 'completed' | 'failed' | 'busy' | 'timeout' | ...
  direction?: string;     // 'inbound' | 'outbound'
  duration?: string;      // czas trwania w sekundach (string)
  recording_url?: string; // URL nagrania (tylko jesli recording wlaczony)
  type?: string;
  timestamp?: string;
}
```

### Kluczowe decyzje architektoniczne

1. **Respond 200 natychmiast** — Vonage wymaga szybkiej odpowiedzi, timeout = 5s
2. **Fire-and-forget** — przetwarzanie async, bledy logowane ale nie powtarzane
3. **Lookup by vonageSessionId** — CallSession musi miec indeks na `vonageSessionId`
4. **Secrets wymagane** — webhook endpoint wymaga secrets Vonage w runtime

---

## 10. Auto-Chain Post-Call Pipeline

Automatyczny lancuch przetwarzania po zakonczeniu rozmowy — bez interwencji uzytkownika:

```
                    commVonageWebhook
                    (completed + recordingUrl)
                           │
                           ▼
                    CallSession.complete()
                    publishes: call.completed
                           │
                           ▼
               ┌───────────────────────┐
               │  commOnCallCompleted  │   Firestore trigger na domain_events
               │  (onDocumentCreated)  │   Filtruje: _context='communication'
               └───────────┬───────────┘   eventType='communication.call.completed'
                           │               Sprawdza: recordingUrl present
                           ▼
                TranscribeCallHandler
                (Deepgram STT / Stub)
                           │
                           ▼
                CallSession.transcribe(text)
                publishes: call.transcribed
                           │
                           ▼
              ┌────────────────────────┐
              │  commOnCallTranscribed │   Firestore trigger na domain_events
              │  (onDocumentCreated)   │   Filtruje: _context='communication'
              └────────────┬───────────┘   eventType='communication.call.transcribed'
                           │
                           ▼
            AnalyzeCallSentimentHandler
            (Claude Haiku / Stub)
                           │
                           ▼
            CallSession.analyzeSentiment(score, label, notes)
            publishes: call.sentiment_analyzed
                           │
                           ▼
              ┌────────────────────────┐
              │ crmOnCommunicationEvent│   CRM Firestore trigger
              │  (CRM bridge)         │   Tworzy/aktualizuje Activity
              └────────────────────────┘
```

**Wazne**: Jesli `recordingUrl` jest null (rozmowa bez nagrywania), `commOnCallCompleted` pomija transkrypcje i lancuch sie nie wykonuje.

---

## 11. Agronomist Cockpit (Panel Agenta)

> Przeniesione z CRM spec sekcja 14.1

Zintegrowany interfejs w widoku Opiekun, gdzie **mapa jest tak samo wazna jak dialer**.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  AGRONOMIST COCKPIT                                          Jan Kowalski  │
├──────────────────────────────┬──────────────────────────────────────────────┤
│                              │                                              │
│   CONTEXT CARD (prawa)       │   DIALER + TIMELINE (lewa)                  │
│                              │                                              │
│   ┌──────────────────────┐   │   ┌──────────────────────────────────────┐  │
│   │  Mapa pol klienta    │   │   │  Smart Dialer (Vonage WebRTC)       │  │
│   │ NDVI: spadek na #4   │   │   │ [Zadzwon] [WhatsApp] [SMS]          │  │
│   │ pH: 4.5 (alert!)    │   │   └──────────────────────────────────────┘  │
│   │ Ostatni deszcz: 5d  │   │                                              │
│   └──────────────────────┘   │   ┌──────────────────────────────────────┐  │
│                              │   │  Unified Timeline                    │  │
│   ┌──────────────────────┐   │   │ * 14:30 Raport badania gleby (PDF)  │  │
│   │  AI Coaching         │   │   │ * 12:00 Nagranie rozmowy (5min)     │  │
│   │ "Klient ma pH 4.5    │   │   │ * 10:15 WhatsApp: foto chorego     │  │
│   │  pod rzepak - zalec  │   │   │         liscia                      │  │
│   │  3t wapna weglano-   │   │   │ * 09:00 Alert: NDVI spadek na #4   │  │
│   │  wego, dzielona      │   │   │ * wczoraj Deal moved: Oferta       │  │
│   │  dawka (gleba lekka)"│   │   └──────────────────────────────────────┘  │
│   └──────────────────────┘   │                                              │
│                              │   ┌──────────────────────────────────────┐  │
│                              │   │  Sentiment trend: ████▓░░ 0.6      │  │
│                              │   └──────────────────────────────────────┘  │
└──────────────────────────────┴──────────────────────────────────────────────┘
```

### Funkcje Cockpitu

- **Smart Dialer**: Klikniecie na dzialke na mapie -> "Zadzwon do wlasciciela". WebRTC w przegladarce (Vonage Client SDK). Integracja z `commInitiateCall`.
- **Context Cards**: Dane CRM + mapa pol + wyniki badan gleby + alerty pogodowe + indeks NDVI. Ladowane cross-context z farm-management, soil-intelligence, precision-ag.
- **Unified Timeline**: Chronologiczny widok wszystkich interakcji — raporty, nagrania, WhatsApp, alerty satelitarne, zmiany stage'ow dealow. Zrodla: CRM Activity + Communication Message/CallSession + farm-management alerts.
- **AI Coaching Overlay**: Real-time podpowiedzi z AI Service Layer wyswietlane podczas rozmowy. Patrz sekcja 13.

### Status: NOT STARTED

Wymaga implementacji UI w widoku Opiekun + cross-context data fetching.

---

## 12. Real-Time Voice Pipeline

> Przeniesione z CRM spec sekcja 14.2

Architektura przetwarzania glosu w czasie rzeczywistym (latencja end-to-end <1000ms):

```
┌─────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ Rolnik  │───>│  Vonage  │───>│ Deepgram │───>│  Claude  │───>│ElevenLabs│
│  mowi   │    │  Media   │    │  Nova-2  │    │   API    │    │ Turbo    │
│         │    │ Streams  │    │  (STT)   │    │  (LLM)   │    │  v2.5    │
│         │    │(WebSocket│    │  <300ms  │    │ <500ms   │    │  (TTS)   │
│         │    │ 16kHz)   │    │          │    │ streaming│    │  <400ms  │
└─────────┘    └──────────┘    └──────────┘    └──────────┘    └──────────┘
                                    │               │               │
                                    ▼               ▼               ▼
                              ┌──────────┐   ┌──────────┐   ┌──────────┐
                              │Transkrypt│   │Sentiment │   │  Audio   │
                              │ na zywo  │   │+ Coaching│   │  stream  │
                              │(UI agenta│   │  tips    │   │→ Vonage  │
                              │ overlay) │   │(UI agent)│   │→ Rolnik  │
                              └──────────┘   └──────────┘   └──────────┘
```

### Przeplyw danych

1. **Vonage** otwiera WebSocket z audio stream (16kHz, mulaw/pcm) po odebraniu polaczenia
2. **Deepgram Nova-2** transkrybuje w real-time (interim + final z flaga `is_final=true`)
3. **Claude API** analizuje transkrypt: generuje odpowiedz (voice agent) lub coaching tips (human agent)
4. **ElevenLabs Turbo v2.5** streamuje audio z tekstu (format: `pcm_16000`, zero transkodowania)
5. **Vonage** odtwarza audio z powrotem do sluchawki rolnika

### Konfiguracja ElevenLabs

- Model: `eleven_turbo_v2_5` (priorytet: latency)
- Voice Settings: `stability: 0.5` (wieksza ekspresja dla cold calli), `similarity: 0.8`
- Output format: `pcm_16000` (kompatybilny z Vonage bez transkodowania)
- Cache: stale frazy ("Dzien dobry, tu Meteotrack") pre-generowane jako pliki WAV

### Status: NOT STARTED

Wymaga Vonage Media Streams (WebSocket), streaming Deepgram/ElevenLabs, WebRTC browser phone.

---

## 13. AI Coaching podczas rozmowy

> Przeniesione z CRM spec sekcja 14.3

System "slucha" rozmowy agenta z rolnikiem i pomaga w tle.

| Funkcja | Mechanizm | Przyklad |
|---------|-----------|---------|
| **Analiza sentymentu** | Real-time scoring 0-100 | UI podswietla sie na czerwono przy frustracji rolnika |
| **Compliance Guard** | Sprawdzenie czy agent wspomnial wymagane informacje | "Nie zapomnij wspomnieo o dyrektywie azotanowej" |
| **Live Knowledge Base (RAG)** | Przeszukanie bazy wiedzy agronomicznej + danych pola | "pH 4.5 pod rzepak: zalecana dawka 3t wapna weglanowego" |
| **Upselling suggestions** | Analiza danych klienta + kontekst rozmowy | "Klient ma niski Mg - zaproponuj wapno magnezowe" |
| **Objection handling** | Wykrycie obiekcji + sugestia odpowiedzi | Rolnik: "Za drogo" -> "Proponuj darmowy raport satelitarny na probe" |

### Post-call analysis (po zakonczeniu rozmowy)

Realizowane przez `AnalyzeCallSentimentHandler` + `ClaudeSentimentAdapter`:

- Pelne podsumowanie AI (zapisane jako `CallSession.aiCoachingNotes` + CRM `Activity.aiCoachingNotes`)
- Scoring rozmowy: `sentimentScore` (0-100), `sentimentLabel` (positive/neutral/negative)
- `coachingNotes`: konkretne wskazowki dla opiekuna (max 3 zdania po polsku)
- `summary`: 2-3 zdania podsumowania rozmowy

### Whisper UI — przyklad podpowiedzi na ekranie agenta

```
┌─────────────────────────────────────────────────────────┐
│  AI COACHING                                             │
│                                                         │
│ Klient: Jan Kowalski (500ha, kukurydza + rzepak)       │
│ Sentyment: Neutralny (0.2)                              │
│                                                         │
│ ! pH 4.5 na polu "Rzepak za lasem"                     │
│   Zalecenie: 3t wapna weglanowego/ha                    │
│   Uwaga: gleba lekka -> dzielenie dawki                 │
│   Koszt: ~350 PLN/ha (przy cenach biezacych)            │
│                                                         │
│ > Upsell: Klient nie ma stacji pogodowej                │
│   Zaproponuj: Meteotrack Weather Station + montaz       │
│                                                         │
│ [v] Compliance: Wspomnij o limicie N (dyrektywa)        │
└─────────────────────────────────────────────────────────┘
```

### Status: NOT STARTED (real-time), DONE (post-call via Claude)

Post-call analysis dziala (Phase 4). Real-time coaching wymaga streaming pipeline (sekcja 12).

---

## 14. Cold Outreach Flow

> Przeniesione z CRM spec sekcja 14.4

Proces pozyskiwania nowych klientow z ograniczonymi danymi (lokalizacja + szacowane ha).

```
1. LEAD ENRICHMENT
   System sprawdza ogolna sytuacje w regionie leada:
   - Pogoda: "W Grojcu od 2 tygodni nie padalo" (ice breaker)
   - Sezon: "Okres przed wiosennym nawozeniem" (relevance)

2. AI VOICE AGENT (ElevenLabs - glos profesjonalnego lektora)
   Bot: "Dzien dobry. Dzwonie z Meteotrack. Widzimy na mapach
         satelitarnych duze przesuszenie gleby w Pana powiecie.
         Czy planuje Pan nawadnianie w tym tygodniu?"

3. REAL-TIME OBJECTION HANDLING
   Rolnik: "Nie mam czasu, drogo macie."
   AI (wykrywa obiekcje "Cena"):
   Bot: "Rozumiem. A gdybym przeslal Panu darmowy raport
         satelitarny dla jednego pola na probe?"

4. WYNIK
   Jesli zgoda  -> SMS z linkiem (Vonage) -> Lead status: 'interested'
   Jesli odmowa -> Lead status: 'rejected', reason: "Cena"
   Jesli brak odpowiedzi 24h -> WhatsApp follow-up (Vonage Messages)
```

### Reguly Cold Outreach

| Regula | Opis | Zrodlo |
|--------|------|--------|
| **doNotCall check** | Sprawdzenie flagi przed kazdym polaczeniem | RODO/GDPR |
| **AI disclosure** | "Tu inteligentny asystent Meteotrack" na poczatku | EU AI Act |
| **Quiet hours** | Nie dzwonimy 22:00-07:00 ani w zniwa po 20:00 | Regulamin wewnetrzny |
| **Frequency cap** | Max 1 proba kontaktu na 7 dni per lead | Anti-spam |
| **Human handover** | "Chce rozmawiac z czlowiekiem" -> natychmiastowe polaczenie | Obowiazek prawny |

### Status: NOT STARTED

Wymaga AI Voice Agent, streaming pipeline, Lead aggregate w CRM.

---

## 15. Workflow Builder i Campaign Automation

> Przeniesione z CRM spec sekcja 14.6

Silnik logiczny pozwalajacy managerom tworzyc procedury komunikacyjne bez programistow.

### Przyklad: Kampania "Badanie Gleby"

```json
{
  "campaign_name": "Badanie Gleby - Przypomnienie",
  "trigger": {
    "type": "data_condition",
    "condition": "company.last_soil_test_date < NOW() - INTERVAL '4 years'"
  },
  "target_segment": {
    "location": "Wielkopolska",
    "min_size_ha": 30
  },
  "steps": [
    {
      "step": 1,
      "action": "SEND_WHATSAPP",
      "template": "Panie {contact.firstName}, konczy sie waznosc badan gleby na dzialkach w gminie {company.address.gmina}. Czy umowic probkobiorce?",
      "wait_for_response": "24h"
    },
    {
      "step": 2,
      "condition": "no_response",
      "action": "VOICE_CALL_AI",
      "voice_id": "eleven_labs_marek_agronom",
      "script_prompt": "Dzien dobry, tu asystent Meteotrack. Przypominam o badaniach gleby..."
    },
    {
      "step": 3,
      "condition": "confirmed",
      "action": "CREATE_DEAL",
      "deal_template": "Badanie gleby - {company.name}",
      "pipeline_stage": "Umowione"
    }
  ]
}
```

### Typy triggerow

| Typ | Opis | Przyklad |
|-----|------|---------|
| `data_condition` | Warunek na danych z CRM/innych kontekstow | `company.last_soil_test_date < 4 lata temu` |
| `schedule` | Harmonogram (cron) | `co poniedzialek o 9:00` |
| `event` | Reakcja na event domenowy | `crm.lead.created`, `farm.alert.triggered` |

### Typy akcji

| Akcja | Opis | Kanal |
|-------|------|-------|
| `SEND_WHATSAPP` | Wyslij wiadomosc WhatsApp z szablonu | Vonage Messages |
| `VOICE_CALL_AI` | Polaczenie AI Voice Agent | Vonage Voice + ElevenLabs |
| `SEND_SMS` | Wyslij SMS | Vonage Messages |
| `SEND_EMAIL` | Wyslij email | SendGrid (planowane) |
| `CREATE_DEAL` | Utworz deal w CRM | CRM API (cross-context) |

### Segment filters

Filtrowanie kontaktow/leadow do kampanii wedlug:
- Lokalizacja (wojewodztwo, powiat, gmina)
- Wielkosc gospodarstwa (min/max ha)
- Typy upraw
- Ostatni kontakt (dawniej niz X dni)
- Status leada/kontaktu
- Tagi

### Silnik workflow — n8n (Self-Hosted)

> **Decyzja**: n8n jako silnik orchestracji kampanii i workflow. Self-hosted na GCP. No-code journey builder = n8n UI.

#### Architektura

```
┌─────────────────────────────────────────────────────────────────────┐
│                    n8n (Self-Hosted on GCP)                          │
│                                                                     │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │  WORKFLOW EDITOR (n8n UI)                                    │   │
│   │  - Journey builder drag & drop                               │   │
│   │  - Trigger → Condition → Action pipeline                     │   │
│   │  - A/B testing branches                                      │   │
│   │  - Scheduling (cron, delays, wait-for-response)              │   │
│   └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│   INTEGRATIONS (n8n nodes):                                         │
│   ├─ Vonage Voice       → initiateCall, cold outreach              │
│   ├─ Vonage Messages    → WhatsApp, SMS (kampanie, follow-upy)     │
│   ├─ SendGrid           → Email transakcyjny i marketing           │
│   ├─ Firestore          → CRM events (trigger), Lead/Contact data  │
│   ├─ Firebase Functions  → commInitiateCall, commSendMessage       │
│   ├─ Claude API         → AI script generation, personalizacja     │
│   ├─ ElevenLabs         → Voice clone dla AI voice agentow         │
│   ├─ Google Chat        → Wewnetrzne alerty dla zespolu            │
│   └─ Custom HTTP        → Webhook do dowolnego API Meteotrack      │
│                                                                     │
│   DATA:                                                             │
│   ├─ PostgreSQL (n8n internal state, executions, credentials)       │
│   └─ Firestore (CRM data via REST, domain_events via trigger)      │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

#### Deployment na GCP

| Komponent | Technologia | Uwagi |
|-----------|-------------|-------|
| **n8n Runtime** | Cloud Run (min 1 instance) | Auto-scaling, always-on dla webhookow |
| **n8n Database** | Cloud SQL (PostgreSQL 15) | Workflow definitions, execution logs, credentials |
| **n8n Queue** | Cloud Run + Redis (Memorystore) | Opcjonalne — dla worker mode przy duzym wolumenie |
| **Secrets** | GCP Secret Manager | Vonage, SendGrid, Claude API keys (wspolne z Firebase) |
| **Monitoring** | Cloud Logging + n8n built-in | Execution history, error tracking |
| **Auth** | IAP (Identity-Aware Proxy) | Dostep tylko dla @getmeteotrack.com |

#### Integracja z Meteotrack

**1. Firestore → n8n (triggery eventowe)**

n8n nasłuchuje na `domain_events` collection via Firestore trigger node:
- `crm.lead.created` → uruchom workflow cold outreach
- `crm.deal.stage_moved` do "Oferta" → wyslij WhatsApp follow-up
- `crm.quote.sent` → zaplanuj follow-up call za 3 dni
- `farm.alert.triggered` → proaktywny kontakt z rolnikiem

**2. n8n → Communication Context (akcje)**

n8n wywoluje Cloud Functions przez HTTP:
- `commInitiateCall` — polaczenie voice (Vonage)
- `commSendMessage` — WhatsApp/SMS (Vonage Messages)
- `commCreateConversation` — otworz nowa konwersacje

**3. n8n → CRM (aktualizacja danych)**

n8n aktualizuje stan w CRM po zakonczeniu kroku:
- Update Lead status: `contacted`, `interested`, `rejected`
- Create Activity: typ `campaign_call`, `campaign_whatsapp`
- Create Deal: po pozytywnej odpowiedzi

**4. n8n → Alerty wewnetrzne**

n8n wysyla powiadomienia do zespolu:
- Google Chat webhook: "Lead Jan Kowalski odpowiedzial na kampanie"
- Email (SendGrid): "Podsumowanie kampanii tygodniowej"

#### Przyklady workflow n8n

**Cold Outreach Sequence:**
```
[Firestore Trigger: crm.lead.created]
  → [IF: lead.source === 'campaign']
    → [Wait: 1h (quiet hours check)]
      → [HTTP: commSendMessage (WhatsApp)]
        → [Wait: 24h]
          → [IF: no response]
            → [HTTP: commInitiateCall (AI Voice)]
              → [Wait: 48h]
                → [IF: still no response]
                  → [HTTP: commSendMessage (SMS - last attempt)]
          → [ELSE: response received]
            → [HTTP: crmUpdateLead (status: interested)]
            → [Google Chat: notify agent]
```

**Quote Follow-Up:**
```
[Firestore Trigger: crm.quote.sent]
  → [Wait: 3 days]
    → [Firestore Read: check quote status]
      → [IF: status === 'sent' (not viewed)]
        → [HTTP: commSendMessage (WhatsApp reminder)]
      → [IF: status === 'viewed' (not accepted)]
        → [HTTP: commInitiateCall (agent call)]
        → [Google Chat: "Klient przejrzal oferte - zadzwonic!"]
```

**Proactive Weather Alert:**
```
[Schedule: every day at 7:00]
  → [HTTP: farm-management/getWeatherAlerts]
    → [FOR EACH: alert with severity >= 'high']
      → [Firestore Read: get farm owner contact]
        → [HTTP: commSendMessage (WhatsApp with map)]
        → [IF: alert.type === 'frost' AND contact.has_orchard]
          → [HTTP: commInitiateCall (AI Voice: frost warning)]
```

#### Korzysci n8n vs Custom Engine

| Aspekt | n8n | Custom Engine |
|--------|-----|---------------|
| **Time to market** | Dni (konfiguracja) | Tygodnie/miesiace (development) |
| **UI** | Gotowy visual builder | Trzeba budowac od zera |
| **Integracje** | 400+ gotowych nodow | Trzeba pisac adaptery |
| **Scheduling** | Built-in (cron, delays, waits) | Trzeba implementowac (Cloud Tasks?) |
| **Error handling** | Retry, fallback, error workflow | Trzeba implementowac |
| **Monitoring** | Built-in execution history | Trzeba budowac dashboard |
| **Koszt** | ~$50-100/mies (Cloud Run + Cloud SQL) | $0 infra, ale $$$$ dev time |
| **Flexibility** | Custom code nodes (JS/Python) | Pelna kontrola |
| **Maintenance** | n8n updates, community | Wlasny kod |

**Workflow Builder zyje w Communication Context** — CRM dostarcza dane (kontakty, firmy, leady), n8n orchestruje komunikacje wielokanalowa.

### Status: NOT STARTED

---

## 16. Context-Driven Communication

> Przeniesione z CRM spec sekcja 14.5

**Zasada**: Kazda rozmowa jest wzbogacona kontekstem agronomicznym. AI coaching ma dostep do:

| Zrodlo danych | Bounded Context | Dane | Przyklad uzycia |
|--------------|-----------------|------|-----------------|
| Badania gleby | soil-intelligence | pH, P, K, Mg, CEC | "Zalecana dawka wapna: 3t/ha" |
| Indeks NDVI | precision-ag | NDVI score, trend | "NDVI spada na dzialce #4 - mozliwy stres" |
| Pogoda | farm-management | Temperatura, opady, prognozy | "Jutro przymrozki -4C" |
| Historia upraw | farm-management | Typ uprawy, plodozmian | "Kukurydza 3 rok z rzedu - zalec rotacje" |
| Historia rozmow | CRM (Activity) | Transkrypty, sentyment | "Klient ostatnio niezadowolony z terminow" |
| Produkty | CRM (CrmProduct) | Ceny, dostepnosc | "Wapniak Jurajski: 350 PLN/t, magazyn Poznan" |

### Mechanizm

1. Przed rozmowa agent widzi **Context Card** z danymi z wielu kontekstow (sekcja 11)
2. Podczas rozmowy **AI Coaching** korzysta z tych samych danych jako kontekst dla Claude API
3. Po rozmowie **Post-call analysis** uwzglednia kontekst agronomiczny w coachingu

### Status: NOT STARTED

Wymaga cross-context data fetching i Agronomist Cockpit UI.

---

## 17. AI Agronomist (DO OSOBNEJ DYSKUSJI)

> Przeniesione z CRM spec sekcja 15

Integracja AI agronomist z contact center wymaga osobnego spotkania. Ponizej potencjalne kierunki do dyskusji.

### Potencjalne warianty

1. **AI Agronomist jako Real-Time Call Assistant**
   - Asystuje handlowcowi PODCZAS rozmowy z rolnikiem
   - RAG z baza wiedzy agronomicznej + danymi glebowymi konkretnego pola
   - Podpowiada dawki, produkty, regulacje na ekranie (Whisper UI)

2. **AI Agronomist jako Voice Bot**
   - Odpowiada BEZPOSREDNIO na pytania rolnika przez telefon
   - Glos eksperta (ElevenLabs voice cloning za zgoda)
   - Scenariusz: Rolnik pyta "Mam pH 4.5 pod rzepak, ile dac wapna?"
   - Bot odpowiada z danymi z Soil Intelligence Engine

3. **AI Agronomist jako WhatsApp Bot**
   - Interpretuje pytania o dane: "Pokaz mi NDVI dla pola za lasem"
   - Generuje mini-raport i wysyla obrazek w chacie
   - Dostepny 24/7, eskalacja do czlowieka na zadanie

4. **Integracja z Soil Intelligence Engine (sekcja 17 master-spec)**
   - RAG knowledge base z danymi glebowymi, pogodowymi, agronomicznymi
   - Proprietary algorithms: optymalna jonowa rownowaga (Ca, Mg, K, Na)
   - Multi-objective optimization (yield vs cost vs resilience)

### Status: OCZEKUJE NA DYSKUSJE

Decyzja architektoniczna: czy AI Agronomist zyje w:
- `@meteotrack/ctx-advisory` (istniejacy skeleton) — jako osobny bounded context
- AI Service Layer — jako wyspecjalizowany namespace w RAG Engine
- Copilot (#14) — jako dedykowany mode/persona

---

## 18. Analiza kosztow operacyjnych (OpEx)

> Przeniesione z CRM spec sekcja 16

### Koszty komunikacji (Vonage)

| Usluga | Koszt | Uwagi |
|--------|-------|-------|
| Voice (outbound PL) | ~0.01-0.02 EUR/min | Bez oplat licencyjnych per uzytkownik |
| Voice (inbound) | ~0.005-0.01 EUR/min | Nizszy koszt |
| SMS (PL) | ~0.04-0.06 EUR/SMS | Fallback kanal |
| WhatsApp Business | ~0.04-0.08 EUR/msg | Conversation-based pricing |
| WebRTC (browser phone) | Wliczone w Voice | Brak dodatkowych oplat |

### Koszty AI (per minuta rozmowy z pelna analiza)

| Komponent | Koszt/min | Uwagi |
|-----------|-----------|-------|
| Deepgram STT | ~$0.0043 | Streaming real-time |
| Claude LLM | ~$0.01-0.03 | Zalezne od dlugosci kontekstu |
| ElevenLabs TTS | ~$0.01-0.02 | Tylko dynamiczne frazy (cache stalych) |
| **Total AI per minute** | **~$0.02-0.06** | Optymalizacja: AI on-demand, nie always-on |

### Strategia optymalizacji kosztow

1. **Hybrid Voice**: Stale frazy pre-generowane (WAV), dynamiczne przez ElevenLabs
2. **AI on-demand**: Przycisk "AI Assist" zamiast always-on dla kazdej rozmowy
3. **Tiered AI**: Pelna analiza dla kluczowych klientow, basic dla reszty
4. **Cache transkrypcji**: Nie transkrybuj cisza/szum (VAD — Voice Activity Detection)

### ROI (Business Case)

| Korzysci | Mechanizm | Szacowany wplyw |
|----------|-----------|----------------|
| **Upselling** | AI sugeruje produkty na podstawie danych gleby | +15-25% wartosci deala |
| **Oszczednosc logistyki** | Voiceboty potwierdzaja wizyty probkobiorcow | -40% telefonow manualnych |
| **Retencja klienta** | Proaktywny kontakt przed problemem (dane satelitarne) | +20% retencji |
| **Konwersja cold outreach** | AI voice agent z kontekstem regionalnym | 2-3x vs tradycyjny IVR |
| **Czas onboardingu** | AI coaching skraca czas szkolenia nowych agentow | -50% czasu szkolenia |

---

## 19. Status implementacji

### 19.1 Podsumowanie

| Warstwa | Status | Uwagi |
|---------|--------|-------|
| **Phase 1 — Messaging** | | |
| Conversation aggregate | DONE | Pelny lifecycle: create, message, close, archive |
| Message aggregate | DONE | Status transitions: pending -> sent -> delivered -> read / failed |
| Template aggregate | DONE | CRUD + activate/deactivate |
| Vonage Messages (WhatsApp, SMS) | DONE | Adapter gotowy, stub w dev (brak secrets) |
| Cloud Functions (messaging) | DONE | 7 endpointow (5 conversation + 2 template) |
| **Phase 2 — Voice** | | |
| CallSession aggregate | DONE | Pelny lifecycle: ringing -> in_progress -> completed/failed/missed + transcribe + sentiment |
| AgentStatus aggregate | DONE | Available/busy/away/offline + daily stats |
| Vonage Voice (initiate, NCCO) | DONE | Adapter gotowy, stub w dev |
| Cloud Functions (voice + agent) | DONE | 8 endpointow (6 call + 2 agent) |
| **Phase 3 — CRM Integration** | | |
| CRM bridge (Firestore trigger) | DONE | `crmOnCommunicationEvent` — call.completed, call.transcribed, call.sentiment_analyzed |
| Click-to-Call from CRM UI | DONE | UI gotowe, wywoluje commInitiateCall |
| **Phase 4 — AI + Auto-chain** | | |
| Claude Sentiment adapter | DONE | claude-haiku-4-5-20251001, polski prompt agro-sales |
| Vonage Webhook (real processing) | DONE | Fire-and-forget, status mapping, event publishing |
| Auto-chain triggers | DONE | onCallCompleted -> transcribe, onCallTranscribed -> analyze |
| Cloud Functions (webhook + triggers) | DONE | 3 endpointy |
| **Infrastructure** | | |
| DI Container (tsyringe) | DONE | Per-request child container, conditional adapters |
| Firestore repositories (5) | DONE | Conversation, Message, Template, CallSession, AgentStatus |
| Event Publisher | DONE | FirestoreEventPublisher do shared domain_events |
| Deepgram STT adapter | DONE | Kod gotowy, stub w DI (brak env var) |
| ElevenLabs TTS adapter | DONE | Kod gotowy, stub w DI (brak env var) |
| **Cloud Functions lacznie** | DONE | 18 total, ale **DISABLED** w api-gateway |
| **Testy** | DONE | 51 testow, 7 plikow (patrz sekcja 20) |
| **NOT STARTED** | | |
| Agronomist Cockpit UI | NOT STARTED | Panel agenta z Context Cards, Dialer, Timeline |
| Workflow Builder (n8n) | NOT STARTED | Self-hosted n8n na GCP (Cloud Run + Cloud SQL) |
| Campaign Manager (n8n workflows) | NOT STARTED | Cold outreach + segmentacja via n8n |
| AI Voice Agent (cold outreach) | NOT STARTED | ElevenLabs + streaming pipeline |
| Real-time voice pipeline (Media Streams) | NOT STARTED | WebSocket audio, streaming STT/TTS |
| Email via SendGrid | NOT STARTED | Transactional + marketing email |
| Push via FCM | NOT STARTED | Mobile + web push notifications |
| WebRTC browser phone | NOT STARTED | Vonage Client SDK w przegladarce |

### 19.2 Metryki kodu

- **79 plikow .ts** — sredni kontekst w codebase
- **Pakiet**: `@meteotrack/ctx-communication`
- **Framework testowy**: vitest
- **DI**: tsyringe

---

## 20. Testy

7 plikow testowych, 51 testow (vitest):

| # | Plik | Kontekst | Opis |
|---|------|----------|------|
| 1 | `conversation.test.ts` | Communication | Aggregate lifecycle: create, message recording, close, archive, tags |
| 2 | `message.test.ts` | Communication | Status transitions: outbound pending->sent->delivered, inbound delivered, failed |
| 3 | `call-session.test.ts` | Communication | Call lifecycle: ringing->in_progress->completed/failed/missed + transcription + sentiment |
| 4 | `agent-status.test.ts` | Communication | Availability transitions: offline->available->busy->away, daily stats |
| 5 | `sentiment.test.ts` | Communication | StubSentimentAnalyzer (keyword-based) + AnalyzeCallSentimentHandler (mock repo + analyzer) |
| 6 | `vonage-webhook.test.ts` | Communication | CallSession status transitions simulating Vonage webhook scenarios |
| 7 | `communication-bridge.test.ts` | CRM | CRM bridge event handling: call.completed->Activity, call.transcribed, call.sentiment_analyzed |

### Pokrycie

- Testy jednostkowe agregatow: TAK (wszystkie 5 agregatow)
- Testy command handlerrow z mockami: TAK (AnalyzeCallSentimentHandler)
- Testy integracyjne z Firestore: NIE (emulator)
- Testy E2E: NIE
- Testy adapterow zewnetrznych (Vonage real, Deepgram real): NIE

---

## 21. Zaleznosci

### 21.1 Wewnetrzne (monorepo)

| Pakiet | Uzycie |
|--------|--------|
| `@meteotrack/shared-kernel` | Branded IDs (ConversationId, MessageId, TemplateId, CallSessionId, ContactId, UserId), AggregateRoot, DomainError, Timestamp, createTimestamp |
| `@meteotrack/shared` | Wspolne narzedzia |

### 21.2 Zewnetrzne (zainstalowane)

| Pakiet | Uzycie |
|--------|--------|
| `firebase-admin` | Firestore |
| `firebase-functions` | Cloud Functions (v2 — onCall, onRequest, onDocumentCreated) |
| `@anthropic-ai/sdk` | Claude API (SentimentAnalyzer) |
| `tsyringe` | Dependency Injection |
| `reflect-metadata` | Wymagane przez tsyringe |
| `vitest` (dev) | Testy jednostkowe |

### 21.3 Zewnetrzne (planowane — brak w dependencies)

| Technologia | Paczka | Uzycie | Status |
|-------------|--------|--------|--------|
| Vonage Server SDK | `@vonage/server-sdk` | Voice + Messages (obecnie: raw HTTP fetch) | TODO — migrate from raw HTTP |
| Deepgram SDK | `@deepgram/sdk` | Streaming STT (obecnie: raw HTTP w adapterze) | TODO — add to dependencies |
| ElevenLabs | `elevenlabs` (npm) | Streaming TTS (obecnie: raw HTTP w adapterze) | TODO — add to dependencies |
| SendGrid | `@sendgrid/mail` | Transactional email | NOT STARTED |
| FCM | `firebase-admin/messaging` | Push notifications (juz w firebase-admin) | NOT STARTED |

---

## 22. TODO (Techniczne)

### Phase 5 — Real-Time Voice Pipeline

- [ ] Vonage Media Streams (WebSocket audio)
- [ ] Deepgram streaming STT (WebSocket, real-time interim+final)
- [ ] ElevenLabs streaming TTS (WebSocket)
- [ ] WebRTC browser phone (Vonage Client SDK)
- [ ] Wire Deepgram/ElevenLabs w DI container (conditional na env vars `DEEPGRAM_API_KEY`, `ELEVENLABS_API_KEY`)

### Phase 6 — Campaign i Workflow (n8n)

- [ ] Deploy n8n self-hosted na GCP (Cloud Run + Cloud SQL PostgreSQL 15)
- [ ] Skonfigurowac IAP (Identity-Aware Proxy) — dostep tylko @getmeteotrack.com
- [ ] Podlaczyc n8n do GCP Secret Manager (wspolne sekrety z Firebase)
- [ ] Utworzyc Firestore trigger node — nasluchiwanie na `domain_events`
- [ ] Skonfigurowac n8n nodes: Vonage Voice, Vonage Messages, SendGrid, Google Chat
- [ ] Zbudowac workflow: Cold Outreach Sequence (WhatsApp → Voice AI → SMS fallback)
- [ ] Zbudowac workflow: Quote Follow-Up (3-day reminder)
- [ ] Zbudowac workflow: Proactive Weather Alert (farm alerts → contact owner)
- [ ] A/B testing (warianty wiadomosci, glosu, timing)
- [ ] Segment management (filtry per kampania)
- [ ] Integracja z CRM Leads (auto-enqueue z kampanii)

### Phase 7 — Email i Push

- [ ] SendGrid integration (transactional + marketing email)
- [ ] FCM integration (mobile + web push)
- [ ] Notification preferences z profilu uzytkownika
- [ ] Email tracking (open, click, bounce)
- [ ] Unsubscribe management (RODO)

### Phase 8 — Agronomist Cockpit

- [ ] Cockpit UI w widoku Opiekun
- [ ] Context Cards (cross-context data: CRM + farm-mgmt + soil + precision-ag)
- [ ] Smart Dialer (klik na mapie -> zadzwon)
- [ ] Unified Timeline (wszystkie interakcje chronologicznie)
- [ ] AI Coaching overlay (Whisper UI z real-time tips)

### Ongoing

- [ ] Odkomentowac communication exports w api-gateway (gdy VONAGE_FROM_NUMBER ready)
- [ ] Ustawic Firebase secret: `ANTHROPIC_API_KEY`
- [ ] Ustawic Firebase secret: `VONAGE_FROM_NUMBER`
- [ ] Rate limiting na webhook endpoint (`commVonageWebhook`)
- [ ] Audit logging dla operacji komunikacyjnych
- [ ] Migrate Vonage z raw HTTP na `@vonage/server-sdk`
- [ ] Dodac `@deepgram/sdk` i `elevenlabs` do dependencies
- [ ] Firestore Security Rules dla `communication/data/**`
- [ ] Retry logic dla failed messages (exponential backoff)
- [ ] Daily reset statystyk agenta (dailyCallCount, dailyTalkTimeSeconds)
