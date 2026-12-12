# The pasture speaks

**Owner:** Afraaz
**Status:** raw (alpine set, most unusual)

## The 2026 problem
Hikers, dogs and grazing cattle share the same paths, and the only communication between them is a static sign at a gate. In 2014 a German hiker walking her dog was trampled to death by mother cows in the Pinnistal, near Innsbruck. The farmer was first ordered to pay about €490,000; on appeal in 2019 the Innsbruck court found the hiker partly at fault, but still held that the farmer should have fenced the critical 500 m of path. Tyrol's farmers warned that trails across pastures might have to close.

## The 2036 vision
The herd communicates for itself. Collars report the herd's state (calves present, agitation, where the herd is standing) and the pasture tells each approaching hiker, in their language and through their earbuds, what to do: "Mother cows with calves 200 m ahead, on the path. Leash your dog and take the lower trail." The farmer hears who is coming, with how many dogs, before they arrive.

Communication between animals, machines and people that today simply does not exist; the sign at the gate becomes a conversation.

## Proof of concept for today
- A map (Lovable) with a simulated herd whose collars stream state (calm, agitated, calves present).
- A simulated hiker walking towards it, flagged "with dog".
- When the hiker enters the zone, n8n triggers an ElevenLabs voice warning in the hiker's language, and a short message to the farmer.

## Already exists?
Virtual-fence collars for cattle exist (they keep cattle in). Nothing we found turns herd state into warnings for people walking towards it.

## Sources
- https://orf.at/stories/3112485/
- https://derstandard.at/2000098403687/Tiroler-Bauer-soll-nach-Kuh-Attacke490-000-Euro-zahlen
- https://www.salzburg24.at/news/oesterreich/gericht-sieht-mitschuld-des-opfers-art-218413
- https://www.tt.com/artikel/15360423/breite-front-in-tirol-gegen-kuh-urteil-bauern-alarmiert
