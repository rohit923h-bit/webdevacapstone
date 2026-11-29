# HireHub – Database Schema & ER Diagram

HireHub uses MongoDB with Mongoose ODM across **4 primary collections**: `User`, `Job`, `Application`, and `Notification`.

## Entity-Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ JOB : "posts (recruiter)"
    USER ||--o{ APPLICATION : "submits (candidate)"
    USER ||--o{ APPLICATION : "reviews (recruiter)"
    JOB ||--o{ APPLICATION : "receives"
    USER ||--o{ NOTIFICATION : "receives (recipient)"
    USER ||--o{ NOTIFICATION : "triggers (actor)"
    JOB ||--o{ NOTIFICATION : "references"
    APPLICATION ||--o{ NOTIFICATION : "references"

    USER {
        ObjectId _id PK
        String name
        String email UK "unique index"
        String password "bcrypt hash, select: false"
        String role "candidate | recruiter | admin"
        String company
        Boolean isActive
        Object candidateProfile "headline, bio, skills[], experienceYears, location, phone, resumeText, resumeLink, portfolioUrl"
        StringArray refreshTokens "sha256 hashes, select: false"
        Date createdAt
        Date updatedAt
    }

    JOB {
        ObjectId _id PK
        String title
        String company
        String location
        String type "full-time | part-time | contract | internship | remote"
        String description
        StringArray requirements
        StringArray skills
        Number salaryMin
        Number salaryMax
        String currency "USD | INR | EUR | GBP"
        String experienceLevel "entry | mid | senior | lead"
        String status "open | closed"
        ObjectId recruiter FK "ref User"
        Date createdAt
        Date updatedAt
    }

    APPLICATION {
        ObjectId _id PK
        ObjectId job FK "ref Job (unique with candidate)"
        ObjectId candidate FK "ref User (unique with job)"
        ObjectId recruiter FK "ref User"
        String status "applied | shortlisted | rejected | hired"
        String coverNote
        String resumeText
        String resumeLink
        String recruiterNotes
        Array statusHistory "status, changedAt, changedBy, note"
        Date createdAt
        Date updatedAt
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId recipient FK "ref User"
        ObjectId actor FK "ref User"
        String type "status_change | new_application | system"
        String title
        String message
        ObjectId job FK "ref Job"
        ObjectId application FK "ref Application"
        String status "applied | shortlisted | rejected | hired | null"
        Boolean isRead
        Date createdAt
        Date updatedAt
    }
```

## Indexes & Constraints

| Collection | Index / Constraint | Purpose |
| :--- | :--- | :--- |
| `users` | `{ email: 1 }` (`unique: true`) | Fast login lookup & prevents duplicate accounts |
| `users` | `{ role: 1, createdAt: -1 }` | Admin filtering by user role |
| `jobs` | `{ recruiter: 1, createdAt: -1 }` | Fast recruiter job listing & dashboard lookup |
| `jobs` | `{ status: 1, type: 1, location: 1, createdAt: -1 }` | Compound query filter & sorting |
| `jobs` | `{ title: "text", company: "text", location: "text", description: "text" }` | Text search support |
| `applications` | `{ job: 1, candidate: 1 }` (`unique: true`) | **Enforces one application per candidate per job** |
| `applications` | `{ candidate: 1, createdAt: -1 }` | Candidate application history |
| `applications` | `{ recruiter: 1, status: 1, createdAt: -1 }` | Recruiter status filtering & aggregation |
| `notifications` | `{ recipient: 1, isRead: 1, createdAt: -1 }` | Unread count & notification feed |

## Aggregation Pipelines

1. **Recruiter Status Counts** (`GET /api/applications/recruiter/dashboard`):
   - `$match` applications by `recruiter: req.user._id`
   - `$group` by `$status` (`applied`, `shortlisted`, `rejected`, `hired`) using `$sum: 1`
2. **Applications Per Job** (`GET /api/applications/recruiter/dashboard`):
   - `$match` jobs by `recruiter: req.user._id`
   - `$lookup` matching records from `applications`
   - `$project` `totalApplications` and per-status counts (`$size` + `$filter`)
3. **Admin Platform Analytics** (`GET /api/admin/analytics`):
   - Parallel `$group` aggregations across `User`, `Job`, `Application`, plus `$lookup` for top jobs by applicant count.
