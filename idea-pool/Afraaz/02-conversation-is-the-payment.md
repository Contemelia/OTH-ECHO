# The conversation is the payment

**Owner:** Afraaz
**Status:** shortlisted

## The 2026 problem
Money talk and money movement live in different places. We text IBANs back and forth, send payment requests through a separate app, and fraudsters swap the IBAN in an email. Since 9 October 2025 EU banks must check the payee's name against the IBAN (Verification of Payee): a patch on top of copying numbers around.

## The 2036 vision
Money moves as part of what you say. "I'll cover dinner, you each owe me 23" settles itself between verified identities over instant payments. Nobody types a number or opens another app.

It fits both sides of WorldDirect: communication, and card processing, open banking and instant payments (their banner in `context/wd.pdf`). Few teams at a communication hackathon will think of payments.

## Proof of concept for today
- Two people talk; an ElevenLabs agent picks up the money intent.
- An n8n workflow shows a **mock** instant payment with the payee check passing.
- Never use real bank details in the demo.

## Already exists?
Payment requests in chat apps exist, but you still trigger them by hand. Ours starts from the conversation itself.

## Sources
- https://www.ecb.europa.eu/paym/retail/instant_payments/html/instant_payments_regulation.en.html
