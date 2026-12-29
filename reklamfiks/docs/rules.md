# ReklamFiks · Rules and flows (v1)

This file is the rulebook. If the code and this file disagree, this file wins until we change it on purpose.

ReklamFiks is a **separate product** from TerminFiks. TerminFiks v1 stays without AI (see the root `docs/rules-and-flows.md`). Nothing in this folder touches the TerminFiks code or database.

---

## Who uses it

| Role | Who | Can |
|---|---|---|
| **Seller** | You. The only person with a login. | Add shops, make ads, send the sample link, mark as paid |
| **Shop owner** | The barber, café, garage… No account. | Open their private link, say "I want this" or "not interested", download after paying |
| **Visitor** | Anyone on the landing page | Type their shop name, see their own ads, ask for a free sample |

---

## The money flow

1. **Shop comes in.** You add it in the studio, or the owner asks for a free sample on the landing page.
2. **Make the pack.** 3 ads + 1 Reel. AI writes the text (or the built-in texts do, when there is no API key). You pick designs and fix words.
3. **Send the link.** The studio saves small, watermarked previews and opens WhatsApp with one personal message. You press send.
4. **The owner answers on the page:** once, every week, or not interested.
5. **They pay you** (bank transfer, TWINT, payment link, cash). You tap "Paid". That also works before the pack is sent, for example when somebody pays you in the shop.
6. **The same link unlocks** the clean files in every format, plus a short guide for posting them.
7. **The to-do list** on the start page says who needs a follow-up, a payment or a new pack today.

---

## Rules

| # | Rule |
|---|---|
| **A1** | **Only facts.** Every number in an ad (price, discount, time, year) has to be in the shop's own details, and every amount of money has to be one of the shop's own prices. The studio flags what is not, and words like "best", "No. 1" and "guaranteed". The AI gets the same rule, and it never writes the prices itself: the app takes them from the details. |
| **A2** | **No fake people.** No AI-generated people, no invented reviews, no fake customer quotes. Photos come from the owner or are used with their permission. Only the photo design needs one, the other seven work without. |
| **A3** | **One free sample per shop**, then it costs money. A second pack for a shop that never paid can only be sent after a payment. |
| **A4** | **At most 2 follow-ups**: 2 days after sending, then 5 days after the first follow-up. 7 days later the pack is closed. "Not interested" stops everything immediately. |
| **A5** | **No mass messages.** The studio prepares one message for one shop. You send it yourself. There is no bulk send and no Instagram bot. |
| **A6** | **Clean files only after payment.** Before that, the server only hands out small previews with a watermark. The check is on the server, not in the browser. |
| **A7** | An unpaid link **expires 30 days** after it was sent. |
| **A8** | **Prices are copied into the pack** when it is made. Changing your prices later doesn't change old offers. Only when a shop moves to the other currency (a wrong country, for example), everything it hasn't paid yet gets your price in that currency. |
| **A9** | **Monthly = one new pack every week** for as long as it is paid. New packs for a paying monthly shop are unlocked straight away. Three days before the paid month ends, the to-do list says so. A new pack avoids the designs and headlines of the earlier ones. The built-in texts run out after a few weeks and come back, so use the AI for monthly shops. |
| **A10** | **Ad budget is not our money.** The owner runs the ad from their own Instagram or Meta account and pays Meta directly. |
| **A11** | **Personal data:** we store the shop's name, phone and Instagram handle, nothing about the shop's customers. Deleting a shop deletes its packs and files too. A request from the landing page is only used to send that sample. |
| **A12** | Times are stored in UTC, money as integer cents with a currency (CHF or EUR). The country of the phone number decides the currency, also when a number is pasted with its country code, and the shop's own prices go along. |
| **A13** | **A draft follows the shop's details**, a sent pack doesn't. If a price changes after sending, open the pack, change the details there and tap "Update link". The link stays the same. |
| **A14** | **Visits, not page loads.** The studio shows how often the owner looked. Loading the page again within 30 minutes is the same visit, and your own visits don't count. |
| **A15** | **Phone numbers** are saved with their country code and checked against the length of numbers in that country, because a wrong number means a message to a stranger. |

---

## What the to-do list says (A4, A9)

Checked top to bottom; the first match wins.

| Situation | To do |
|---|---|
| Owner tapped "I want this" and hasn't paid | **Collect payment** |
| Asked for a sample on the landing page, nothing sent yet | **Make sample** |
| Monthly, paid period ends within 3 days or is over | **Collect next month** |
| Monthly, last pack is 7 or more days old | **New weekly pack** |
| Sample sent, no answer, 2+ days, no follow-up yet | **Follow up** |
| One follow-up sent, 5+ days ago | **Follow up (last one)** |
| Two follow-ups sent, 7+ days ago | **Close it** |
| Paid once, 14+ days ago, not asked yet | **Ask how it went** (and offer weekly). Not after a subscription that ended. |
| Pack started or already paid, but not sent | **Finish the pack** |

---

## What v1 will NOT do

- **No automatic posting or ad buying.** The owner posts the files. This keeps us out of Meta's API review and out of the ad budget.
- **No bulk messages, no DM bots, no scraping** of Instagram profiles.
- **No AI images or AI videos of people.**
- **No card payments inside the app.** You can paste a payment link (Stripe, PayPal, Revolut) in the settings.
- **No accounts for shop owners.**
- **No teams.** One seller, one login.
