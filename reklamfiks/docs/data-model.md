# ReklamFiks · Data model (v1)

The C# models are in `backend/ReklamFiks.Api/Models/`, the table setup in `backend/ReklamFiks.Api/Data/AppDbContext.cs`. The rule numbers are from [`rules.md`](rules.md).

```mermaid
erDiagram
    Clients ||--o{ Packs : "gets"
    Clients ||--o{ Payments : "pays"
    Packs ||--o{ PackFiles : "has"
    Packs |o--o{ Payments : "paid by"
    Clients {
        string Name
        string City
        string WhatsApp "digits with country code"
        json BriefJson "details for the next pack"
        int MonthlyPriceCents "while the shop pays monthly"
        datetime MonthlyPaidUntil "A9"
    }
    Packs {
        string Token "the private link"
        string Status "Draft, Sent, Interested, Paid, Lost"
        json DesignJson "texts, designs and colours"
        int OnceCents "copied, A8"
        int WeeklyCents "copied, A8"
        datetime SentAt "A4, A7"
        datetime LastOpenedAt "A14"
        int OpenCount "visits, A14"
        int FollowUps "at most 2, A4"
    }
    PackFiles {
        string Variant "Source, Preview, Final"
        string Name "ad-1-feed.jpg, reel.mp4"
    }
    Payments {
        string Plan "Once, Weekly"
        int AmountCents
        string Currency "CHF, EUR"
        datetime PaidAt
    }
    Settings {
        string SellerName
        string PaymentInfo
        string Imprint
        int OnceChfCents
        int MonthlyGoalCents
    }
```

| Table | What it is | Rules |
|---|---|---|
| **Clients** | One shop. Comes from the studio or from the landing page (`Source`). | A3, A9, A11 |
| **Packs** | 3 ads and 1 Reel behind one private link. | A4, A6, A7, A8, A14 |
| **PackFiles** | What is on disk for a pack. The files themselves are in `storage/files/{pack}/{variant}/{name}`. | A6 |
| **Payments** | Money that arrived, entered by hand. | A9, A12 |
| **Settings** | One row: your name, how to pay you, prices, goal, imprint. | A8 |

## Decisions

- **Times** are UTC and **money** is integer cents (A12). Enums are stored as text, so the file stays readable.
- **The design is one JSON field.** Only the front end draws ads, so the server doesn't need to know what is inside.
- **The details of the shop are copied into the pack.** A draft follows changes, a sent pack doesn't (A13).
- **Three kinds of files:** `Source` is the shop's own photo (only for the studio), `Preview` is small with a watermark, `Final` is clean and only comes out after payment (A6).
- **Same shop, same row:** a request from the landing page goes to the shop that already has this WhatsApp number, this Instagram name or this name in this city (upper and lower case don't matter). So one shop doesn't get two free samples by accident (A3).
- **Deleting a shop** deletes its packs, payments and files (A11).

## Change the tables

Change `Models/`, then:

```
npm run migration:add -- NameOfTheChange
```

The server updates the database on the next start.
