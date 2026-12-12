# The hut knows you're coming

**Owner:** Afraaz
**Status:** raw (alpine set)

## The 2026 problem
About 500 Alpine Club huts take some 1.5 million bookings a year through the OHRS system, yet once you set off, the hut knows nothing about you. Guests who don't show up and don't cancel leave beds empty and food wasted, and the Austrian Alpine Club says double bookings are rising. Worse, hut wardens are responsible for their guests: when someone doesn't arrive, they sometimes go looking themselves or start a rescue, without knowing if the guest simply changed plans.

## The 2036 vision
Your plan travels with you. Your phone, the trail and the hut exchange "where and when" quietly, machine to machine, as you walk. If you turn back, the hut releases your bed to the waiting list at once. If you stop moving off the trail, the hut knows hours earlier that a guest is missing, and where they were last.

No phone call to a hut with patchy reception, no "did they just not come?" at 21:00.

## Proof of concept for today
- A hiker app that shares progress against the booked route (simulated GPS track).
- A hut dashboard: arriving guests, expected times, free beds.
- Two scenarios: the hiker turns back (bed released, next person on the waiting list notified via n8n), and the hiker stops off-trail (warden alerted with last position).

## Already exists?
Tour-sharing apps send your position to friends; booking systems handle cancellations by hand. Nothing we found links the hiker's progress to the hut's beds and its duty of care.

## Sources
- https://www.tageskarte.io/tourismus/detail/no-show-auf-huetten-kein-schlafplatz-trotz-leerer-betten.html
- https://www.alpenverein.de/artikel/onlinereservierungssystem-der-alpenvereinshuetten_c060cfdc-a751-43ae-adc2-0d3e3e640bda
