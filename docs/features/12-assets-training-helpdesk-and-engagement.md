# 12 · IT Assets, LMS Training, HR Helpdesk/Wiki & Employee Engagement

## 1. Scope & Ownership

- **Routes**: `/assets`, `/training`, `/helpdesk`, `/engagement`
- **Tenant Module Gate**: Core
- **RBAC Permissions**: `assets.manage`, `training.manage`, `helpdesk.manage`, `engagement.manage` (self-service staff view assigned hardware, courses, tickets, wiki, announcements, pulse polls, social feed, and peer kudos)
- **Backend Controllers**: `AssetsController` (`api/assets`), `TrainingController` (`api/training`), `HelpdeskController` (`api/helpdesk`), `EngagementController` (`api/engagement`)
- **Application Layer**:
  - [AssetFeatures.cs](../../api/src/Hrms.Application/Features/Assets/AssetFeatures.cs)
  - [TrainingFeatures.cs](../../api/src/Hrms.Application/Features/Training/TrainingFeatures.cs)
  - [HelpdeskFeatures.cs](../../api/src/Hrms.Application/Features/Helpdesk/HelpdeskFeatures.cs)
  - [EngagementFeatures.cs](../../api/src/Hrms.Application/Features/Engagement/EngagementFeatures.cs)
  - [IntranetAndWikiFeatures.cs](../../api/src/Hrms.Application/Features/Engagement/IntranetAndWikiFeatures.cs)
- **Domain Entities**: `CompanyAsset`, `TrainingCourse`, `TrainingEnrollment`, `HrTicket`, `CompanyAnnouncement`, `HrWikiArticle`, `PulseSurvey`, `PulseSurveyResponse`, `PeerKudo`, `SocialFeedReaction`
- **Frontend**: [AssetsWorkspace.tsx](../../ui/src/features/assets/AssetsWorkspace.tsx), [TrainingWorkspace.tsx](../../ui/src/features/training/TrainingWorkspace.tsx), [HelpdeskWorkspace.tsx](../../ui/src/features/helpdesk/HelpdeskWorkspace.tsx), [EngagementWorkspace.tsx](../../ui/src/features/engagement/EngagementWorkspace.tsx), `SocialAndWikiCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 IT Assets & Hardware Inventory (`/assets`)
- Catalogs `Laptop`, `Monitor`, `Access Badge`, `Phone`, and `Software License` inventory by unique per-tenant Asset Tag & Serial Number (`Available`, `Assigned`, `Maintenance`, `Retired`).
- Supports checkout to active employees (`POST /api/assets/{id}/assign`), return processing (`POST /api/assets/{id}/return`), and lifecycle status updates (`PUT /api/assets/{id}/status`).

### 2.2 Compliance Training & LMS (`/training` — `catalog` & `tracker` tabs)
- Manages mandatory and optional training courses (`Security`, `Compliance`, `Leadership`, `Technical`) with validity/due windows (`POST /api/training/courses`).
- Tracks staff enrollments (`POST /api/training/enrollments`) and records scores/completion certificates (`POST /api/training/enrollments/{id}/complete`).

### 2.3 HR Helpdesk, Policy Wiki & Announcements (`/helpdesk` — 3 Sub-Tabs)
1. **Support Tickets (`tickets`)**: Employee case ticketing (`GET/POST /api/helpdesk/tickets`, `PUT /api/helpdesk/tickets/{id}`) with priority & resolution states.
2. **HR Policy Wiki (`wiki`)**: Searchable internal knowledge base organized by `Leave & Time Off`, `Payroll & Tax`, `Travel & Expense`, `Benefits & Insurance`, and `General HR` (`POST /api/helpdesk/wiki`), with upvote counter (`POST /api/helpdesk/wiki/{id}/helpful`).
3. **Announcements (`announcements`)**: Organization-wide notices surfaced on self-service dashboards (`POST/DELETE /api/helpdesk/announcements`).

### 2.4 Engagement, Peer Kudos & Social Celebrations (`/engagement` — 3 Sub-Tabs)
1. **Social Feed & Celebrations (`social-feed`)**: Automated work anniversaries, new-hire welcomes, and celebrations with interactive emoji/badge reactions (`POST /api/engagement/social-feed/react`).
2. **Peer Kudos Wall (`kudos`)**: Peer-to-peer recognition tagged by company values (`Shipped Fast`, `Team Player`, `Mentor`, `Craftsmanship`, `Ownership` via `POST /api/engagement/kudos`).
3. **Pulse Surveys (`surveys`)**: 1–5 eNPS sentiment polls (`POST /api/engagement/surveys`, `POST /api/engagement/surveys/{id}/respond`) with aggregated anonymity-safe response scores.

---

## 3. Product Screenshots

### IT Asset & Hardware Inventory (`/assets`)
![IT Assets Inventory](../screenshots/12-operations-engagement/assets.png)

### Compliance Training & LMS (`/training`)
![Training & LMS](../screenshots/12-operations-engagement/training-lms.png)

### HR Helpdesk & Policy Wiki (`/helpdesk`)
![Helpdesk Tickets](../screenshots/12-operations-engagement/helpdesk-tickets.png)
![HR Policy Wiki](../screenshots/12-operations-engagement/helpdesk-wiki.png)

### Social Feed & Peer Kudos (`/engagement`)
![Social Feed](../screenshots/12-operations-engagement/engagement-feed.png)
![Peer Kudos Wall](../screenshots/12-operations-engagement/engagement-kudos.png)
