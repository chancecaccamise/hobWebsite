# Customer emails: plan

**Status (December 16, 2026): the approval and payment confirmation emails are built, in test mode.** The domain `houseofbutts.com` is verified in Resend. Emails still only reach the address on our Resend account until the settings for going live are in place. How it works and how to go live: [README → Customer emails](README.md#customer-emails). The designs to show Kiki: approval ([computer](mockups/approval-email-computer.png), [phone](mockups/approval-email-phone.png)) and confirmation ([computer](mockups/confirmation-email-computer.png), [phone](mockups/confirmation-email-phone.png)).

## The goal

Once a booking is approved, the customer automatically gets everything they need by email: their invoice, the house rules, and their contract and waiver. They also hear from us at each later step.

## Why we need it

- Stripe can email invoices and receipts, but not house rules, contracts or booking updates, and it never emails test invoices.

## The plan

Send every customer email from the website through [Resend](https://resend.com). Stripe still creates the invoice and takes the payment, but stops emailing invoices, so nobody gets two.

| When | What the customer gets |
|---|---|
| They send a request | "We got it", with their date and package |
| We approve it (**built**) | Invoice with a Pay button, the PDF, the deadline and the house rules |
| Payment is due soon | A reminder |
| They pay (**built**) | Thank you, what happens next and how to get ready |
| They don't pay in time | A note that the time was released |
| We decline or cancel | A short, polite notice |
| Once we have the documents | Contract and waiver, added to the approval email |

The dashboard should show whether each email was sent, as it does for the approval email.

## Needed from Kiki

- [ ] Her OK to send customer emails this way
- [ ] The address they come from (suggested: `bookings@houseofbutts.com`)
- [ ] The inbox that replies go to, which someone has to check
- [x] The contracts and waivers (arrived December 16, 2026; how to send and sign them isn't decided)

The confirmation email makes three promises to check with her:

- [ ] We send the address and arrival details before the day. Nothing does this yet, so someone has to.
- [ ] Their time includes setting up and packing up (from the rental agreement).
- [ ] The "Getting ready" rules, which come from the rental agreement and guest waiver.

## Once she approves

Follow [README → Customer emails](README.md#customer-emails) to go live.

## Remember when building

- The reminder needs something that runs more than once a day, as customers can have as little as 4 hours to pay. The cleanup in `vercel.json` only runs daily.
- The free plan allows 3,000 emails a month, 100 a day (checked December 16, 2026).
