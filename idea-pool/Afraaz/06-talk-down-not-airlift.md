# Talk-down, not airlift

**Owner:** Afraaz
**Status:** raw (alpine set)

## The 2026 problem
A hiker who is stuck but unhurt ("blockiert": cannot go forward or back) has only one way to communicate: call the emergency number and start a full rescue. Austria's mountain rescue ran 10,912 missions in 2025; 2,233 of the people rescued were unhurt. Reported rescues of stuck, unhurt people in Tyrol roughly doubled, from 62 to 126. Rescuers say many missions are unnecessary.

## The 2036 vision
Between "fine" and "send the helicopter" there is a new middle step: a remote mountain guide sees what you see through your phone's camera, marks your route on the live image, and talks you down step by step. The helicopter only flies if the talk-down fails or someone is hurt.

It replaces a binary emergency call with a conversation, and leaves helicopters for the people who need them.

## Proof of concept for today
- A video call where the "stuck hiker" streams a photo or video of the terrain.
- The guide's screen lets them draw the way down on the live image; the hiker sees the overlay.
- An ElevenLabs agent can take the first minute (calming, asking where they are and whether anyone is hurt) before handing over to the human guide.

## Already exists?
Rescue services already ask callers to send their location. We found no service that guides unhurt people down by live video instead of dispatching a rescue. Not the parked "emergency-call co-pilot" (04): that one interprets languages for dispatchers; this one avoids the rescue.

## Sources
- https://www.vienna.at/mehr-einsaetze-fuer-oesterreichische-bergrettung/9977993
- https://www.indenbergen.de/weblog/bergrettung-tirol-immer-mehr-blockierte-bergsportler/
- https://www.falter.at/zeitung/20250930/bergretter-im-stress-viele-einsaetze-sind-unnoetig
