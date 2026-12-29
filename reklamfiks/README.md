<p align="center">
  <img src="docs/brand/reklamfiks-logo-light.svg" width="420" alt="ReklamFiks">
</p>

# ReklamFiks

**An ad studio for one person. You type in a shop, it makes three ads and a Reel. The shop looks at them on a private link and pays before it gets the clean files.**

![Four ads made with ReklamFiks: a barber, a café, a garage and a beauty studio](docs/images/ads.jpg)

The idea in one line: don't sell "AI", sell finished ads. Why, for how much and to whom is in [`docs/business.md`](docs/business.md).

## How it works

1. You add a shop: name, offer, price, colour. Or the owner types the name in on your landing page and asks for a free sample.
2. The studio makes 3 ads and 1 Reel in Albanian, German or English. With the AI also in French, Italian, Macedonian, Turkish and Serbian. You change what you don't like.
3. WhatsApp opens with a personal message and the link. You press send.
4. The owner sees the ads with a watermark and picks "once" or "every week".
5. The money arrives (bank transfer, TWINT, cash), you tap "Paid", and the same link hands out the clean files.

![The studio on the phone: this month's money and to-do list, the editor, and the page the shop sees](docs/images/studio.jpg)

The shops in the pictures are made up.

## Start it

Needs Node 22.12 or newer and the .NET 10 SDK.

```
cd reklamfiks
npm install
npm run dev
```

- Landing page: http://localhost:5174
- Studio: http://localhost:5174/studio (on your own computer it opens without a password)

Do this first in the studio settings: your name, your WhatsApp number and how people pay you.

### Turn the AI on

Without a key the studio uses its built-in texts. That is enough for the first samples. For the AI:

1. Copy `.env.example` to `.env`.
2. Get a key at https://platform.claude.com, put it in as `ANTHROPIC_API_KEY` and set a monthly limit there.
3. Start again. The editor now has a button for AI texts.

`.env` never goes to GitHub.

## Put it online

The links only work for other people when the studio is online. Everything runs in one container, so any host works that can run a container, keep a folder and speak https.

```
docker build -t reklamfiks .
docker run --env-file .env -p 8080:8080 -v reklamfiks:/data reklamfiks
```

- Set `Studio__Password` in `.env` (at least 10 characters). Without it the server doesn't start.
- Keep `/data` on a volume. Shops, payments and files are in there. **Copy that folder for a backup.**
- Use https. Without it browsers refuse to make the Reel.

## Test it

```
npm test
npm run lint
```

## State of things

Works and tested: the whole way from the name of a shop to the paid files, on phone and desktop, in Albanian and German.

Not tested yet:

- **The AI with a real key.** So far only against a small stand-in server.
- **Saving files on real phones.** Only in an emulated phone.
- **The Albanian texts.** They need a native speaker who reads them once. They are in `frontend/src/ads/copybank.ts` and in the `*.copy.ts` files.

## Docs

| File | What's inside |
|---|---|
| [`docs/business.md`](docs/business.md) | Can you earn with it, prices, first 10 shops, risks, sources |
| [`docs/rules.md`](docs/rules.md) | Roles, the money flow, rules A1–A15, the to-do list, what v1 will NOT do |
| [`docs/stack.md`](docs/stack.md) | Parts, ports, settings, the AI, security |
| [`docs/data-model.md`](docs/data-model.md) | Tables and decisions |
